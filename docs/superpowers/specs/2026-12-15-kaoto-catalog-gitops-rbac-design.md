# Kaoto Catalog Fix + GitOps Settings RBAC — Design Spec

**Date**: 2026-12-15  
**Status**: Approved  
**Decisions**: Kaoto option A (fix lightweight bridge); GitOps RBAC option B (Role on platform Git CM/Secret); clean OLM install **after** CI publishes Quay images.

## Problem

1. **Kaoto Designer** (iframe + “Open in new tab”) cannot open the Camel catalog or add/replace steps. Root cause: `RouteVisualization` mounts `CatalogLoaderProvider` but **not** `CatalogTilesProvider` / `CatalogModalProvider` / `ActionConfirmationModalContextProvider` (present on Kaoto `DesignPage`). Add/replace hooks call `catalogModalContext?.getNewComponent(...)` and no-op when undefined.
2. **Open in new tab** uses bare `kaotoUrl` — no YAML handoff — so the new tab shows the fallback timer route and the same missing catalog stack.
3. Live `kaoto-design-update` updates parent `design` without updating `lastApplied`, so the embed re-pushes `kaoto-load-design` after ~400ms and can interrupt editing.
4. **GitOps Settings** nav is always visible; `/api/platform/git-settings` has no user TokenReview/SAR. Any console user can mutate platform Git credentials via the operator ServiceAccount.
5. Verification should be a **clean** `operator-sdk` bundle install against **Quay** images from CI (not ImageStream hotfixes).

## Goals / Non-goals

**Goals**

- Catalog toolbar + Add/Replace steps work in the embed and in a new tab on `kaoto-bridge`.
- New tab opens with the current flow YAML loaded.
- Embed does not echo-reload mid-edit.
- Only users bound to a dedicated GitOps admin Role see GitOps Settings and can call the API.
- After merge + green CI, clean OLM reinstall validates the release.

**Non-goals**

- Embedding full Kaoto shell / router (`kaoto-app`).
- Upstream-only fix without a local bridge workaround (upstream PR optional later).
- Binding GitOps admin to `system:authenticated`.
- Clean install before Quay tags from CI exist.

## Architecture

### A. Kaoto bridge — interactive catalog

Replace bare `RouteVisualization` usage with a local **`InteractiveRouteVisualization`** (same code↔canvas sync as upstream `RouteVisualization.js`) that inserts catalog UI providers **inside** `CatalogLoaderProvider`, mirroring `DesignPage`:

```text
ReloadProvider
  KaotoResourceProvider
    RuntimeProvider
      SchemasLoaderProvider
        CatalogLoaderProvider
          CatalogTilesProvider          # NEW
            EntitiesProvider
              VisualizationProvider
                VisibleFlowsProvider
                  CatalogModalProvider                    # NEW
                    ActionConfirmationModalContextProvider  # NEW
                      VisibleFlowsVisualization → DesignerVisualization
```

Keep App-level `SuggestionRegistryProvider` (CanvasForm).

**Files**: `kaoto-bridge/src/InteractiveRouteVisualization.tsx` (new), `kaoto-bridge/src/App.tsx` (use it).

**Verify**: catalog icon visible; Add step opens modal; tile selection updates YAML; live `kaoto-design-update` reaches the console plugin.

### B. Open in new tab — design handoff

Same-origin Kaoto Route as the bridge host:

1. `KaotoCanvasEmbed`: button (not bare `<a>`) writes `sessionStorage.setItem('kaoto-bridge-design', design)` then `window.open(kaotoUrlWithFlowQuery)`.
2. Bridge `App` on mount: prefer `sessionStorage` key (read + remove); else existing `?design=`; else empty → fallback route.
3. Optional small-YAML `?design=` fallback if storage empty (document size limits).

**Files**: `console-plugin/.../KaotoCanvasEmbed.tsx`, `kaoto-bridge/src/App.tsx`.

### C. Live echo fix

On live `kaoto-design-update`, also `setLastApplied(data.design)` so parent auto-push does not re-fire. Only push `kaoto-load-design` when design changed from YAML tab / template / external reload.

**File**: `console-plugin/.../KaotoCanvasEmbed.tsx`.

### D. GitOps Settings RBAC

#### D1. Role (namespaced)

Ship Role `openshift-integration-gitops-admin` in operator namespace (`openshift-integration`):

| Resource | resourceNames | verbs |
|----------|---------------|-------|
| configmaps | `integration-platform-git` | get, update, patch, create |
| secrets | `integration-git-basic-auth` | get, update, patch, create |

No default RoleBinding to everyone. Document binding e.g. `cluster-admin` users/groups or a custom `integration-platform-admins` group.  
Package in `config/rbac/`, Helm templates, and OLM bundle/CSV as needed.

`cluster-admin` already passes SAR without an extra binding; explicit RoleBinding is for least-privilege platform admins.

#### D2. Backend

Extend access helper (mirror `FlowAccessService`):

- `requireToken(Authorization)`
- SAR `get` (GET/test) / `update` (PUT) on ConfigMap `integration-platform-git` in `platform.namespace`
- PUT that sets password also SAR `update` on Secret `integration-git-basic-auth`
- 401/403 before any operator-client mutate

**Files**: `FlowAccessService.java` (or `GitSettingsAccessService.java`), `GitSettingsResource.java`.

#### D3. Console

- `canManageGitOpsSettings()` — SAR update on that ConfigMap in `PLATFORM_NAMESPACE`.
- `console.flag/hookProvider` → flag `INTEGRATION_GITOPS_ADMIN`; nav href `flags.required: ["INTEGRATION_GITOPS_ADMIN"]`.
- `GitOpsSettingsPage`: if denied → AccessDenied; no API calls.
- Hide Platform Status “Configure GitOps Settings” link when denied.

**Files**: `accessReview.ts`, new flag hook, `console-extensions.json`, `GitOpsSettingsPage.tsx`, `PlatformStatusPage.tsx`.

### E. Release / clean install sequence

1. Implement A–D; bump image tags / CSV relatedImages as usual for this repo.
2. Push → CI `build-push-quay.yml` publishes operator, console-plugin, kaoto-bridge, bundle.
3. **Only after CI green**:

```bash
operator-sdk cleanup openshift-integration-operator -n openshift-integration
operator-sdk run bundle quay.io/maximilianopizarro/openshift-integration-operator-bundle:<tag> \
  --namespace openshift-integration --install-mode AllNamespaces --timeout 10m
```

4. Smoke: Kaoto catalog + new tab with flow; GitOps Settings hidden for unbound user / visible for admin; ephemeral demo optional.

Quay-only policy: no ImageStream binary-build for the verification install.

## Error handling

| Case | Behavior |
|------|----------|
| Catalog providers missing (regression) | Add step no-ops — covered by manual smoke + optional unit on provider tree |
| sessionStorage blocked / cross-origin | New tab falls back to empty + status hint; embed still works via postMessage |
| Git-settings without Bearer | 401 |
| Git-settings without SAR | 403; nav hidden |
| CI images missing | Do not run cleanup/install |

## Testing

- Local/bridge: open catalog, add/replace step, Apply from Kaoto persists to CR editor state.
- New tab: same design as iframe; catalog usable.
- Unprivileged user: no GitOps nav; direct URL shows AccessDenied; API 403.
- Privileged user (cluster-admin or RoleBinding): full GitOps Settings.
- Post-CI: clean `operator-sdk run bundle` on ROSA/dev cluster.

## Out of scope follow-ups

- Upstream PR to `@kaoto/kaoto` `RouteVisualization`.
- Tightening default `system:authenticated` IntegrationFlow ClusterRole (separate security work).
