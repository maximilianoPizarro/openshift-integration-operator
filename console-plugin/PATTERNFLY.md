# PatternFly Compliance Audit

Audit date: 2026-12-15. Target: OpenShift Console dynamic plugin (`console-plugin/`).

This document records what was **measured**, not what was intended. Rows marked
*Partial* or *Fail* are tracked as follow-up work at the bottom of the page.

## Version matrix

| OpenShift | Console SDK | PatternFly | Notes |
|-----------|-------------|------------|-------|
| 4.19–4.21 | 4.19–4.21 | 6.x (+ 5.x host) | Previous plugin target (v0.8.x) |
| 4.22 / 5.0 | **4.22** | **6.4.x only** | Current plugin target (v0.9.1) — React 18 + react-router 7 |

### Token namespaces

| Generation | Prefix | Present in Console 4.22? |
|------------|--------|--------------------------|
| PatternFly 4 | `--pf-global--*` | **No** — removed |
| PatternFly 5 | `--pf-v5-global--*`, `.pf-v5-c-*` | **No** — removed |
| PatternFly 6 | `--pf-t--global--*`, `.pf-v6-c-*` | **Yes** |

Measured against the stylesheet the cluster actually serves
(`/static/app-bundle.main.*.css`, 2.2 MB, OpenShift 5.0.4 / Console 4.22):
every `--pf-global--*` token the plugin referenced had **0 definitions**, while
each `--pf-t--global--*` replacement resolves. A `var()` with no definition
silently falls back to its hardcoded literal, so the affected text rendered at a
fixed light-theme colour and stopped following the console theme.

## Compliance checklist

| Rule | Status | Evidence |
|------|--------|----------|
| Use `@patternfly/react-core` / `@patternfly/react-table` / `@patternfly/react-icons` | Pass | All UI components import from PatternFly packages |
| No Bootstrap / Tailwind / Material UI | Pass | No third-party CSS frameworks in `package.json` or `src/` |
| CSS prefixed with `integration-plugin__` / `integration-*` | Pass | Scoped styles in `src/theme/` |
| OpenShift Console SDK for navigation & extensions | Pass | `console-extensions.json`, SDK hooks |
| Accessible modals and alerts | Pass | `Modal`, `Alert`, `Button` variants from PF |
| Tables use PF Table, not raw HTML tables | Pass | `IntegrationFlowPage`, `PlatformStatusPage` |
| Forms use PF Form components | Pass | `FlowDesignerPage`, ephemeral modals |
| Align shared modules with Console 4.22 | Pass | React 18, `react-router` 7, PF ~6.4, SDK 4.22 |
| Only live PatternFly token namespaces are referenced | Pass | 0 `--pf-global--*` / `--pf-v5-global--*` references remain |
| Colour comes from tokens, not hex literals | **Partial** | 104 hex literals remain, concentrated in the categorical status/type palettes |
| Type scale comes from tokens, not hardcoded px | **Partial** | 93 hardcoded `fontSize` values remain (69 × `12px`, 13 × `13px`, rest display sizes) |
| Avoid inline styles except for Kaoto canvas overlays | **Fail** | 340 `style={{ … }}` occurrences across 11 components |
| `npm run lint` is runnable in CI | **Fail** | `eslint` is not in `devDependencies`; the script exits 1 |

## Components reviewed

- `IntegrationFlowPage.tsx` — PF Table, Toolbar, SearchInput
- `FlowDesignerPage.tsx` — PF Card, Tabs, Form; `useParams` from `react-router`
- `FlowOverviewPage.tsx` — PF Grid, Card, Chart wrappers
- `PlatformStatusPage.tsx` — PF Table, Badge, Spinner
- `FlowLogsTab.tsx` — PF CodeBlock, Toolbar
- `TemplateCatalogModal.tsx` — PF Modal, `LabelGroup` / `Label`
- `KaotoCanvasEmbed.tsx`, `TelemetryOverlay.tsx`, `FlowVisualizer.tsx` — canvas host and overlays
- `ephemeral/*` — PF Alert, Label, Switch, Modal

## Token contract

`src/theme/tokens.css` is the single mapping layer. Components reference the
`--integration-*` aliases; only that file names a PatternFly token, so a future
PatternFly bump is a one-file change.

| Alias | Backed by |
|-------|-----------|
| `--integration-text-primary` | `--pf-t--global--text--color--regular` |
| `--integration-text-subtle` | `--pf-t--global--text--color--subtle` |
| `--integration-text-disabled` | `--pf-t--global--text--color--disabled` |
| `--integration-link` | `--pf-t--global--text--color--link--default` |
| `--integration-border` | `--pf-t--global--border--color--default` |
| `--integration-bg-primary` / `-secondary` / `-code` | `--pf-t--global--background--color--*` |
| `--integration-success` / `-warning` / `-danger` | `--pf-t--global--icon--color--status--*--default` |
| `--integration-font-mono` | `--pf-t--global--font--family--mono` |
| `--integration-font-size-xs` / `-sm` / `-md` | `--pf-t--global--font--size--*` |

Rules:

1. Never reference `--pf-global--*` or `--pf-v5-global--*`. They do not exist in
   Console 4.22 and will silently freeze the value at its fallback.
2. Never reference a `--pf-t--global--*` token outside `tokens.css`.
3. Before adding an alias, confirm the backing token is actually defined in the
   console bundle — several plausible-looking PatternFly 6 names do not exist.
   `--pf-t--global--text--color--nonstatus--on-default` was one such dead
   reference found in this audit (only the `--on-blue` / `--on-gray` /
   `--on-green` / `--on-orange` variants exist).

## Known gaps / follow-up work

1. **Inline styles (340).** Highest concentrations: `FlowDesignerPage` 129,
   `FlowOverviewPage` 63, `IntegrationFlowPage` 36, `PlatformStatusPage` 34.
   These should migrate to PatternFly layout components and `src/theme/*.css`.
   Deferred here because the change is large and cannot be validated without
   rendering the plugin in a real console session.
2. **Categorical status/type palettes.** `FlowOverviewPage.tsx` (`TYPE_OPTIONS`,
   `PHASE_OPTIONS`), `IntegrationFlowPage.tsx` and `FlowVisualizer.tsx` hold hex
   palettes that feed both CSS properties and SVG presentation attributes. CSS
   custom properties do **not** resolve in SVG presentation attributes, so this
   migration needs the SVG call sites moved to `style={{ … }}` first. Track
   separately.
3. **Remaining hardcoded type sizes (93).** The `12px` and `13px` body sizes map
   cleanly onto `--integration-font-size-sm` / `-md`, but the mapping shifts
   metrics slightly and needs a visual pass.
4. **`npm run lint` is broken.** `eslint` and its plugins are absent from
   `devDependencies`, so the script fails with "`eslint` is not recognized".
   Lint is therefore not enforced in CI.
5. **No automated visual regression.** There is no screenshot or
   storybook-style check, so theme regressions are only caught by eye.

## Recommendations

1. Validate visually on OpenShift 5.0 / Console 4.22 after each SDK bump, in
   **both** light and dark theme — most of the defects this audit found were
   invisible in light theme.
2. Keep `@patternfly/react-*` on ~6.4.x while Console ships 6.4 (do not jump
   ahead of host CSS).
3. Add a CI grep that fails on `--pf-global--` / `--pf-v5-global--` /
   `pf-v5-c-` in `console-plugin/src/` to stop the dead-token class of bug from
   returning.
4. Restore a working `npm run lint` and wire it into `build-console-plugin`.
