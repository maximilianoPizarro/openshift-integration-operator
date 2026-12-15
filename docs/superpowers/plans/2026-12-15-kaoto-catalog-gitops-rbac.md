# Kaoto Catalog + GitOps Settings RBAC Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Kaoto bridge catalog add/replace work (embed + new tab with flow YAML), gate GitOps Settings behind a dedicated Role + SAR, then verify with a clean `operator-sdk` install **after** CI publishes Quay images.

**Architecture:** Local `InteractiveRouteVisualization` mirrors `@kaoto/kaoto` `RouteVisualization` but inserts `CatalogTilesProvider` / `CatalogModalProvider` / `ActionConfirmationModalContextProvider`. Console embed fixes live echo and handoffs design via `sessionStorage`. Git settings API mirrors `FlowAccessService` TokenReview+SAR; console uses SAR flag to hide nav.

**Tech Stack:** React 19 + Vite (`kaoto-bridge`), OpenShift Console dynamic plugin, Quarkus JAX-RS, Fabric8 Kubernetes client, Helm/OLM RBAC YAML, Operator SDK.

**Spec:** `docs/superpowers/specs/2026-12-15-kaoto-catalog-gitops-rbac-design.md`

## Global Constraints

- Kaoto option A only — keep lightweight bridge; do not embed full Kaoto shell.
- Deep-import catalog providers from `@kaoto/kaoto/lib/...` (not on public API of 2.14.0).
- GitOps Role is namespaced on `integration-platform-git` + `integration-git-basic-auth`; **no** binding to `system:authenticated`.
- Quay-only for clean install; run `operator-sdk cleanup` / `run bundle` **only after** CI green.
- Do not commit unless the user asks (or the executing session explicitly includes commit steps the user approved).

## File map

| File | Responsibility |
|------|----------------|
| `kaoto-bridge/src/InteractiveRouteVisualization.tsx` | RouteVisualization clone + catalog providers |
| `kaoto-bridge/src/designHandoff.ts` | sessionStorage / `?design=` read helpers |
| `kaoto-bridge/src/App.tsx` | Use interactive viz + handoff on mount |
| `console-plugin/src/components/KaotoCanvasEmbed.tsx` | lastApplied on live update; open-tab handoff |
| `console-plugin/src/utils/accessReview.ts` | `canManageGitOpsSettings()` |
| `console-plugin/src/flags/useGitOpsAdminFlag.ts` | Console feature flag hook |
| `console-plugin/console-extensions.json` | flag + nav `flags.required` |
| `console-plugin/package.json` | expose flag module |
| `console-plugin/src/components/GitOpsSettingsPage.tsx` | AccessDenied gate |
| `console-plugin/src/components/PlatformStatusPage.tsx` | Hide GitOps link when denied |
| `src/main/java/.../FlowAccessService.java` | `requireGitSettingsAccess` |
| `src/main/java/.../GitSettingsResource.java` | Enforce Bearer + SAR |
| `config/rbac/gitops-admin-role.yaml` | Role definition |
| `helm/.../templates/gitops-admin-role.yaml` | Helm Role |
| Bundle/CSV/docs as needed for OLM + ops note |

---

### Task 1: InteractiveRouteVisualization (Kaoto catalog providers)

**Files:**
- Create: `kaoto-bridge/src/InteractiveRouteVisualization.tsx`
- Modify: `kaoto-bridge/src/App.tsx`
- Test: manual smoke after `npm run build` in `kaoto-bridge`

**Interfaces:**
- Consumes: same props as `RouteVisualization` (`catalogUrl`, `runtimeCatalogName`, `testingCatalogName`, `code`, `codeChange`, `className`)
- Produces: exported `InteractiveRouteVisualization` component used by `App`

- [ ] **Step 1: Create InteractiveRouteVisualization**

Create `kaoto-bridge/src/InteractiveRouteVisualization.tsx` modeled on `node_modules/@kaoto/kaoto/lib/external/RouteVisualization/RouteVisualization.js`, inserting catalog providers after `CatalogLoaderProvider`:

```tsx
import { useContext, useEffect, useLayoutEffect, useMemo } from 'react';
import { VisualizationProvider } from '@patternfly/react-topology';
import { DesignerVisualization } from '@kaoto/kaoto/lib/components/Visualization';
import { ControllerService } from '@kaoto/kaoto/lib/components/Visualization/Canvas/controller.service';
import { CatalogLoaderProvider } from '@kaoto/kaoto/lib/dynamic-catalog/catalog.provider';
import { CatalogTilesProvider } from '@kaoto/kaoto/lib/dynamic-catalog/catalog-tiles.provider';
import { CatalogModalProvider } from '@kaoto/kaoto/lib/dynamic-catalog/catalog-modal.provider';
import { ActionConfirmationModalContextProvider } from '@kaoto/kaoto/lib/providers/action-confirmation-modal.provider';
import {
  EntitiesContext,
  EntitiesProvider,
  KaotoResourceProvider,
  ReloadProvider,
  RuntimeProvider,
  SchemasLoaderProvider,
  VisibleFlowsContext,
  VisibleFlowsProvider,
} from '@kaoto/kaoto/lib/providers';
import { EventNotifier } from '@kaoto/kaoto/lib/utils';

// VisibleFlowsVisualization + Viz tree as in RouteVisualization.js, but Viz children:
// CatalogLoaderProvider → CatalogTilesProvider → EntitiesProvider → VisualizationProvider
//   → VisibleFlowsProvider → CatalogModalProvider → ActionConfirmationModalContextProvider
//   → VisibleFlowsVisualization

export type InteractiveRouteVisualizationProps = {
  catalogUrl: string;
  runtimeCatalogName: string;
  testingCatalogName?: string;
  code: string;
  codeChange: (code: string) => void;
  className?: string;
};

export function InteractiveRouteVisualization(props: InteractiveRouteVisualizationProps) {
  // same entities:updated / code:updated EventNotifier wiring as RouteVisualization
  // return <Viz ... />
}
```

If deep import paths fail TypeScript resolution, add `// @ts-expect-error` or ambient module declarations only for those paths — do not vendor Kaoto sources.

- [ ] **Step 2: Switch App to InteractiveRouteVisualization**

In `kaoto-bridge/src/App.tsx`, replace `RouteVisualization` import/usage with `InteractiveRouteVisualization`. Keep `SuggestionRegistryProvider` wrapping it.

- [ ] **Step 3: Build bridge**

Run: `cd kaoto-bridge && npm run build`  
Expected: exit 0; `dist/` contains assets; no missing-export errors for catalog providers.

- [ ] **Step 4: Commit** (only if user requested commits in this session)

```bash
git add kaoto-bridge/src/InteractiveRouteVisualization.tsx kaoto-bridge/src/App.tsx
git commit -m "$(cat <<'EOF'
fix(kaoto-bridge): wrap canvas with CatalogModal providers for add/replace steps

EOF
)"
```

---

### Task 2: Design handoff (sessionStorage) + live echo fix

**Files:**
- Create: `kaoto-bridge/src/designHandoff.ts`
- Modify: `kaoto-bridge/src/App.tsx`
- Modify: `console-plugin/src/components/KaotoCanvasEmbed.tsx`
- Test: `kaoto-bridge` build; manual open-tab check

**Interfaces:**
- Consumes: current `design` string from embed; bridge URL same origin as Kaoto Route
- Produces:
  - `STORAGE_KEY = 'kaoto-bridge-design'`
  - `readInitialDesign(): string` — sessionStorage then `?design=`, clearing storage after read
  - Embed `openInNewTab()` writes storage then `window.open`

- [ ] **Step 1: Add designHandoff helper**

```ts
// kaoto-bridge/src/designHandoff.ts
export const KAOTO_BRIDGE_DESIGN_KEY = 'kaoto-bridge-design';

export function readInitialDesign(search: string = window.location.search): string {
  try {
    const fromStore = sessionStorage.getItem(KAOTO_BRIDGE_DESIGN_KEY);
    if (fromStore != null) {
      sessionStorage.removeItem(KAOTO_BRIDGE_DESIGN_KEY);
      if (fromStore.length > 0) return fromStore;
    }
  } catch {
    /* private mode */
  }
  const params = new URLSearchParams(search);
  const q = params.get('design');
  if (q) {
    try {
      return decodeURIComponent(q);
    } catch {
      return q;
    }
  }
  return '';
}

export function writeDesignForNewTab(design: string): void {
  sessionStorage.setItem(KAOTO_BRIDGE_DESIGN_KEY, design || '');
}
```

- [ ] **Step 2: App uses readInitialDesign**

Replace `params.get('design')` initial state with `readInitialDesign()`.

- [ ] **Step 3: Fix KaotoCanvasEmbed live echo**

In the `MSG_UPDATE` handler, when `data.live` is true (and also for non-live), call `setLastApplied(data.design)` after `onDesignChange` so the 400ms effect does not re-post `kaoto-load-design`.

- [ ] **Step 4: Open in new tab button**

Replace bare `<a href={kaotoUrl}>` with a button that:

```ts
const openInNewTab = () => {
  try {
    sessionStorage.setItem('kaoto-bridge-design', designRef.current || '');
  } catch { /* ignore */ }
  window.open(iframeSrc || kaotoUrl, '_blank', 'noopener,noreferrer');
};
```

Use the same origin URL as the iframe (`iframeSrc`) so sessionStorage is shared.

- [ ] **Step 5: Build console-plugin (typecheck)**

Run: `cd console-plugin && npm run build`  
Expected: webpack production build succeeds.

- [ ] **Step 6: Commit** (if user requested)

```bash
git add kaoto-bridge/src/designHandoff.ts kaoto-bridge/src/App.tsx \
  console-plugin/src/components/KaotoCanvasEmbed.tsx
git commit -m "$(cat <<'EOF'
fix(kaoto): hand off design via sessionStorage and stop live reload echo

EOF
)"
```

---

### Task 3: Backend GitOps Settings SAR

**Files:**
- Modify: `src/main/java/io/platform/lifecycle/FlowAccessService.java`
- Modify: `src/main/java/io/platform/lifecycle/GitSettingsResource.java`
- Test: `mvn -q -DskipTests compile` (add unit test if mocking is already easy; otherwise compile + manual SAR)

**Interfaces:**
- Consumes: `Authorization` Bearer header from console plugin proxy
- Produces:
  - `void requireGitSettingsAccess(String token, String namespace, String verb)` — SAR on core `configmaps` name `integration-platform-git`
  - `void requireGitSecretAccess(String token, String namespace, String verb)` — SAR on `secrets` name `integration-git-basic-auth`
  - Constants already on `GitSettingsResource`: `GIT_CONFIGMAP`, `GIT_SECRET`

- [ ] **Step 1: Extend FlowAccessService**

Add methods (same TokenReview client pattern as `canAccessFlow`):

```java
public void requireGitSettingsAccess(String token, String namespace, String verb) {
    if (!canAccessNamedResource(token, namespace, "", "configmaps",
            GitSettingsResource.GIT_CONFIGMAP, verb)) {
        throw new WebApplicationException("Forbidden", 403);
    }
}

public void requireGitSecretAccess(String token, String namespace, String verb) {
    if (!canAccessNamedResource(token, namespace, "", "secrets",
            GitSettingsResource.GIT_SECRET, verb)) {
        throw new WebApplicationException("Forbidden", 403);
    }
}

private boolean canAccessNamedResource(
        String token, String namespace, String group, String resource,
        String name, String verb) {
    try (KubernetesClient userClient = clientForToken(token)) {
        SelfSubjectAccessReview review = new SelfSubjectAccessReviewBuilder()
                .withNewSpec()
                .withResourceAttributes(new ResourceAttributesBuilder()
                        .withGroup(group)
                        .withResource(resource)
                        .withName(name)
                        .withNamespace(namespace)
                        .withVerb(verb)
                        .build())
                .endSpec()
                .build();
        SelfSubjectAccessReview result = userClient.authorization()
                .v1().selfSubjectAccessReview().create(review);
        return result.getStatus() != null && Boolean.TRUE.equals(result.getStatus().getAllowed());
    }
}
```

Avoid circular dependency: either move `GIT_CONFIGMAP` / `GIT_SECRET` string constants to a small `GitSettingsNames` class, or duplicate the literal strings in `FlowAccessService` to match `integration-platform-git` / `integration-git-basic-auth`.

- [ ] **Step 2: Gate GitSettingsResource**

On `get`, `put`, and `testConnection`:

```java
@HeaderParam("Authorization") String authHeader
// ...
String token = flowAccessService.requireToken(authHeader);
flowAccessService.requireGitSettingsAccess(token, platformNamespace, "get"); // GET + test
// PUT:
flowAccessService.requireGitSettingsAccess(token, platformNamespace, "update");
if (password or username present) {
  flowAccessService.requireGitSecretAccess(token, platformNamespace, "update");
}
```

Inject `FlowAccessService`.

- [ ] **Step 3: Compile**

Run: `mvn -q -DskipTests compile`  
Expected: BUILD SUCCESS.

- [ ] **Step 4: Commit** (if user requested)

```bash
git add src/main/java/io/platform/lifecycle/FlowAccessService.java \
  src/main/java/io/platform/lifecycle/GitSettingsResource.java
git commit -m "$(cat <<'EOF'
fix(security): require SAR for GitOps settings API

EOF
)"
```

---

### Task 4: GitOps admin Role (config + Helm)

**Files:**
- Create: `config/rbac/gitops-admin-role.yaml`
- Create: `helm/openshift-integration-operator/templates/gitops-admin-role.yaml`
- Modify: `docs/operations.html` (short section: bind Role to platform admins; cluster-admin already allowed)
- Bundle: ensure Role is included if OLM ships extra manifests (copy into `bundle/manifests/` or document Helm/CSV path used by this repo)

**Interfaces:**
- Produces Role name `openshift-integration-gitops-admin` in release namespace

- [ ] **Step 1: Write Role YAML**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: openshift-integration-gitops-admin
  labels:
    app.kubernetes.io/name: openshift-integration-operator
    app.kubernetes.io/component: gitops-admin-rbac
rules:
  - apiGroups: [""]
    resources: ["configmaps"]
    resourceNames: ["integration-platform-git"]
    verbs: ["get", "update", "patch"]
  - apiGroups: [""]
    resources: ["secrets"]
    resourceNames: ["integration-git-basic-auth"]
    verbs: ["get", "update", "patch"]
  - apiGroups: [""]
    resources: ["configmaps", "secrets"]
    verbs: ["create"]
```

Helm template: same content under `{{- if .Values.rbac.gitopsAdminRole.enabled | default true }}` with `namespace: {{ .Release.Namespace }}`.

Do **not** create a RoleBinding to `system:authenticated`.

- [ ] **Step 2: Document binding**

In `docs/operations.html`, add: bind `openshift-integration-gitops-admin` to groups/users who may configure Git; `cluster-admin` passes SAR without this Role.

- [ ] **Step 3: Commit** (if user requested)

---

### Task 5: Console flag + page/nav gate

**Files:**
- Modify: `console-plugin/src/utils/accessReview.ts`
- Create: `console-plugin/src/flags/useGitOpsAdminFlag.ts`
- Modify: `console-plugin/package.json` (`exposedModules.flags`)
- Modify: `console-plugin/console-extensions.json`
- Modify: `console-plugin/src/components/GitOpsSettingsPage.tsx`
- Modify: `console-plugin/src/components/PlatformStatusPage.tsx`
- Test: `cd console-plugin && npm run build`

**Interfaces:**
- Consumes: SAR via `canManageGitOpsSettings()`
- Produces: feature flag name `INTEGRATION_GITOPS_ADMIN`

- [ ] **Step 1: accessReview helper**

```ts
import { PLATFORM_NAMESPACE } from '../constants';

export async function canManageGitOpsSettings(): Promise<boolean> {
  return selfSubjectAccessReview({
    group: '',
    resource: 'configmaps',
    name: 'integration-platform-git',
    namespace: PLATFORM_NAMESPACE,
    verb: 'update',
  });
}
```

(Empty `group` may need omitting the key — match what OpenShift SAR expects for core resources; if `group: ''` fails, omit `group` from the attributes object.)

- [ ] **Step 2: Flag hook**

```ts
// console-plugin/src/flags/useGitOpsAdminFlag.ts
import { useEffect } from 'react';
import type { SetFeatureFlag } from '@openshift-console/dynamic-plugin-sdk';
import { canManageGitOpsSettings } from '../utils/accessReview';

export const useGitOpsAdminFlag = (setFeatureFlag: SetFeatureFlag) => {
  useEffect(() => {
    let cancelled = false;
    canManageGitOpsSettings().then((allowed) => {
      if (!cancelled) setFeatureFlag('INTEGRATION_GITOPS_ADMIN', allowed);
    });
    return () => { cancelled = true; };
  }, [setFeatureFlag]);
};

export default useGitOpsAdminFlag;
```

Expose in `package.json`: `"flags": "./src/flags/useGitOpsAdminFlag"`.

- [ ] **Step 3: Extensions**

Add:

```json
{
  "type": "console.flag/hookProvider",
  "properties": {
    "handler": { "$codeRef": "flags.useGitOpsAdminFlag" }
  }
}
```

On gitops-settings nav href (and optionally the page route), add:

```json
"flags": { "required": ["INTEGRATION_GITOPS_ADMIN"] }
```

- [ ] **Step 4: Page + Status link**

`GitOpsSettingsPage`: on mount, `canManageGitOpsSettings()`; if false, render AccessDenied EmptyState and skip API.  
`PlatformStatusPage`: only show Configure GitOps link when allowed (same helper).

- [ ] **Step 5: Build**

Run: `cd console-plugin && npm run build`  
Expected: success; `plugin-manifest.json` includes flag extension.

- [ ] **Step 6: Commit** (if user requested)

---

### Task 6: Push / CI / clean install (after images)

**Files:** none required beyond version/CSV bumps if this repo’s release process needs them for the tag.

- [ ] **Step 1: Ensure changes committed and pushed to the branch that triggers `.github/workflows/build-push-quay.yml`**

- [ ] **Step 2: Wait for CI green** — operator, console-plugin, kaoto-bridge, bundle on Quay.

- [ ] **Step 3: Clean install**

```bash
operator-sdk cleanup openshift-integration-operator -n openshift-integration
operator-sdk run bundle quay.io/maximilianopizarro/openshift-integration-operator-bundle:<tag> \
  --namespace openshift-integration \
  --install-mode AllNamespaces \
  --timeout 10m
```

- [ ] **Step 4: Smoke**

1. Kaoto tab: catalog icon; add step; Apply from Kaoto.  
2. Open in new tab: same YAML; catalog works.  
3. Non-admin user: no GitOps Settings nav; API 403.  
4. cluster-admin: GitOps Settings works.

---

## Spec coverage checklist

| Spec item | Task |
|-----------|------|
| Catalog providers in bridge | Task 1 |
| sessionStorage / open tab | Task 2 |
| Live echo fix | Task 2 |
| API TokenReview + SAR | Task 3 |
| Role YAML Helm/config | Task 4 |
| Console flag + page/nav | Task 5 |
| Clean install after CI | Task 6 |

## Placeholder scan

None intentionally left; deep-import paths are concrete for `@kaoto/kaoto@2.14.0`.
