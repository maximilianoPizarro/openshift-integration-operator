import '../theme/tokens.css';
import * as React from 'react';
import {
  Alert,
  Button,
  EmptyState,
  EmptyStateBody,
  Form,
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  PageSection,
  Spinner,
  TextInput,
  Title,
} from '@patternfly/react-core';

import { PLATFORM_NAMESPACE } from '../constants';
import { canManageGitOpsSettings } from '../utils/accessReview';
import { proxyFetch } from '../utils/proxyFetch';

interface GitSettings {
  provider: string;
  url: string;
  org: string;
  username: string;
  usernameConfigured: boolean;
  passwordConfigured: boolean;
  note?: string;
}

const PROVIDERS = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'gitea', label: 'Gitea' },
  { value: 'github', label: 'GitHub' },
  { value: 'gitlab', label: 'GitLab' },
];

const GitOpsSettingsPage: React.FC = () => {
  const [access, setAccess] = React.useState<'pending' | 'allowed' | 'denied'>('pending');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [passwordConfigured, setPasswordConfigured] = React.useState(false);

  const [provider, setProvider] = React.useState('auto');
  const [url, setUrl] = React.useState('');
  const [org, setOrg] = React.useState('');
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await proxyFetch('/api/platform/git-settings');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = (await resp.json()) as GitSettings;
      setProvider(data.provider || 'auto');
      setUrl(data.url || '');
      setOrg(data.org || '');
      setUsername(data.username || '');
      setPasswordConfigured(!!data.passwordConfigured);
      setPassword('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    canManageGitOpsSettings().then((ok) => {
      if (cancelled) return;
      if (!ok) {
        setAccess('denied');
        setLoading(false);
        return;
      }
      setAccess('allowed');
      load();
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const body: Record<string, string> = { provider, url, org, username };
      if (password.trim()) {
        body.password = password;
      }
      const resp = await proxyFetch('/api/platform/git-settings', {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as GitSettings;
      setPasswordConfigured(!!data.passwordConfigured);
      setPassword('');
      setSuccess(
        data.note ||
          'Saved. The operator Deployment is rolled out so GIT_* env reloads from ConfigMap/Secret.',
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setError(null);
    setSuccess(null);
    try {
      const resp = await proxyFetch('/api/platform/git-settings/test', {
        method: 'POST',
        body: JSON.stringify({ url }),
      });
      const data = await resp.json();
      if (data.ok) {
        setSuccess(`Connection OK (HTTP ${data.statusCode}) to ${data.url}`);
      } else {
        setError(data.error || `Unreachable (HTTP ${data.statusCode || '?'})`);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setTesting(false);
    }
  };

  if (access === 'denied') {
    return (
      <PageSection>
        <EmptyState
          variant="lg"
          status="danger"
          titleText="Access denied"
          headingLevel="h1"
        >
          <EmptyStateBody>
            You do not have permission to update ConfigMap integration-platform-git in namespace{' '}
            {PLATFORM_NAMESPACE}.
          </EmptyStateBody>
        </EmptyState>
      </PageSection>
    );
  }

  return (
    <PageSection>
      <Title headingLevel="h1" size="xl" style={{ marginBottom: '8px' }}>
        GitOps Settings
      </Title>
      <p style={{ marginBottom: '24px', color: 'var(--integration-text-subtle)', maxWidth: 640 }}>
        Configure the Git provider used for Promote to GitOps and scaffolding. Passwords are
        write-only and never returned by the API.
      </p>

      {loading ? (
        <Spinner size="lg" aria-label="Loading GitOps settings" />
      ) : (
        <>
          {error && (
            <Alert variant="danger" isInline title="Error" style={{ marginBottom: 16 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert variant="success" isInline title="Success" style={{ marginBottom: 16 }}>
              {success}
            </Alert>
          )}

          <Form style={{ maxWidth: 480 }}>
            <FormGroup label="Provider" fieldId="git-provider" isRequired>
              <select
                id="git-provider"
                className="pf-v6-c-form-control"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                style={{ width: '100%', padding: '6px 8px' }}
              >
                {PROVIDERS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </FormGroup>

            <FormGroup label="Base URL" fieldId="git-url">
              <TextInput
                id="git-url"
                value={url}
                onChange={(_e, v) => setUrl(v)}
                placeholder="https://gitea.example.com"
              />
              <FormHelperText>
                <HelperText>
                  <HelperTextItem>
                    API or web base URL (Gitea host, GitHub API, or GitLab instance).
                  </HelperTextItem>
                </HelperText>
              </FormHelperText>
            </FormGroup>

            <FormGroup label="Organization / owner" fieldId="git-org">
              <TextInput
                id="git-org"
                value={org}
                onChange={(_e, v) => setOrg(v)}
                placeholder="my-org"
              />
            </FormGroup>

            <FormGroup label="Username" fieldId="git-username">
              <TextInput
                id="git-username"
                value={username}
                onChange={(_e, v) => setUsername(v)}
                autoComplete="off"
              />
            </FormGroup>

            <FormGroup
              label="Password / token"
              fieldId="git-password"
            >
              <TextInput
                id="git-password"
                type="password"
                value={password}
                onChange={(_e, v) => setPassword(v)}
                placeholder={passwordConfigured ? '•••••••• (leave blank to keep)' : 'Enter password or token'}
                autoComplete="new-password"
              />
              <FormHelperText>
                <HelperText>
                  <HelperTextItem>
                    {passwordConfigured
                      ? 'A credential is already configured. Enter a new value only to rotate it.'
                      : 'Stored in Secret integration-git-basic-auth — never shown again after save.'}
                  </HelperTextItem>
                </HelperText>
              </FormHelperText>
            </FormGroup>

            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <Button variant="primary" onClick={handleSave} isDisabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </Button>
              <Button variant="secondary" onClick={handleTest} isDisabled={testing || !url.trim()}>
                {testing ? 'Testing…' : 'Test connection'}
              </Button>
              <Button variant="link" onClick={load} isDisabled={loading || saving}>
                Reload
              </Button>
            </div>
          </Form>
        </>
      )}
    </PageSection>
  );
};

export default GitOpsSettingsPage;
export { GitOpsSettingsPage };
