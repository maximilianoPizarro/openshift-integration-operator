# PatternFly Compliance Audit

Audit date: 2026-12-15. Target: OpenShift Console dynamic plugin (`console-plugin/`).

## Version matrix

| OpenShift | Console SDK | PatternFly | Notes |
|-----------|-------------|------------|-------|
| 4.19–4.21 | 4.19–4.21 | 6.x (+ 5.x host) | Previous plugin target (v0.8.x) |
| 4.22 / 5.0 | **4.22** | **6.4.x only** | Current plugin target (v0.9.0) — React 18 + react-router 7 |

## Compliance checklist

| Rule | Status | Evidence |
|------|--------|----------|
| Use `@patternfly/react-core` / `@patternfly/react-table` / `@patternfly/react-icons` | Pass | All UI components import from PatternFly packages |
| No Bootstrap / Tailwind / Material UI | Pass | `grep` shows no third-party CSS frameworks |
| CSS prefixed with `integration-plugin__` | Pass | Scoped styles in component CSS modules / BEM |
| OpenShift Console SDK for navigation & extensions | Pass | `console-extensions.json`, SDK hooks |
| Accessible modals and alerts | Pass | `Modal`, `Alert`, `Button` variants from PF |
| Tables use PF Table, not raw HTML tables | Pass | `IntegrationFlowPage`, `PlatformStatusPage` |
| Forms use PF Form components | Pass | `FlowDesignerPage`, ephemeral modals |
| Align shared modules with Console 4.22 | Pass | React 18, `react-router` 7, PF ~6.4, SDK 4.22 |

## Components reviewed

- `IntegrationFlowPage.tsx` — PF Table, Toolbar, SearchInput
- `FlowDesignerPage.tsx` — PF Card, Tabs, Form; `useParams` from `react-router`
- `FlowOverviewPage.tsx` — PF Grid, Card, Chart wrappers
- `PlatformStatusPage.tsx` — PF Table, Badge, Spinner
- `FlowLogsTab.tsx` — PF CodeBlock, Toolbar
- `ephemeral/*` — PF Alert, Label, Switch, Modal

## Recommendations

1. Validate visually on OpenShift 5.0 / Console 4.22 after each SDK bump.
2. Keep `@patternfly/react-*` on ~6.4.x while Console ships 6.4 (do not jump ahead of host CSS).
3. Avoid inline styles except for Kaoto canvas overlays (telemetry nodes).
