<p align="center">
  <img src="docs/assets/logo.png" alt="OpenShift Integration Operator" width="120" height="120">
</p>

<h1 align="center">OpenShift Integration Operator</h1>

<p align="center">
  <strong>The missing lifecycle layer for Apache Camel on OpenShift</strong><br>
  Design visually, deploy with GitOps, observe in real time.
</p>

<p align="center">
  Apache Camel + CNCF SonataFlow, visual Kaoto designer, MCP/AI integration, and native Kubernetes orchestration.<br>
  One <code>IntegrationFlow</code> custom resource covers the whole path from a drafted route to a scaled, observable workload.
</p>

<p align="center">
  <a href="https://www.apache.org/licenses/LICENSE-2.0"><img src="https://img.shields.io/badge/License-Apache%202.0-blue.svg" alt="License"></a>
  <a href="https://github.com/maximilianoPizarro/openshift-integration-operator/actions"><img src="https://github.com/maximilianoPizarro/openshift-integration-operator/actions/workflows/build-push-quay.yml/badge.svg" alt="GitHub Actions"></a>
  <a href="https://quay.io/repository/maximilianopizarro/openshift-integration-operator"><img src="https://img.shields.io/badge/Quay.io-operator-EE3300?logo=redhat" alt="Quay.io"></a>
  <a href="https://operatorhub.io/operator/openshift-integration-operator"><img src="https://img.shields.io/badge/OperatorHub-openshift--integration--operator-0078d4?logo=redhat" alt="OperatorHub"></a>
  <a href="https://artifacthub.io/packages/helm/openshift-integration-operator/openshift-integration-operator"><img src="https://img.shields.io/endpoint?url=https://artifacthub.io/badge/repository/openshift-integration-operator" alt="Artifact Hub"></a>
  <a href="https://www.bestpractices.dev/projects/13312"><img src="https://www.bestpractices.dev/projects/13312/badge" alt="OpenSSF Best Practices"></a>
</p>

<p align="center">
  <a href="https://maximilianopizarro.github.io/openshift-integration-operator/">Documentation</a> ·
  <a href="https://operatorhub.io/operator/openshift-integration-operator">OperatorHub</a> ·
  <a href="https://artifacthub.io/packages/helm/openshift-integration-operator/openshift-integration-operator">Artifact Hub</a> ·
  <a href="https://artifacthub.io/packages/helm/openshift-integration-operator/openshift-integration-operator?tab=security-report">Security report</a> ·
  <a href="https://maximilianopizarro.github.io/openshift-integration-operator/security.html">Vulnerability dashboard</a> ·
  <a href="https://maximilianopizarro.github.io/openshift-integration-operator/architecture.html">Architecture</a> ·
  <a href="https://maximilianopizarro.github.io/openshift-integration-operator/quickstart.html">Quick Start</a> ·
  <a href="https://maximilianopizarro.github.io/openshift-integration-operator/ready-flows.html">Ready Flows (265)</a> ·
  <a href="https://maximilianopizarro.github.io/openshift-integration-operator/examples-catalog.html">Examples (260+)</a> ·
  <a href="https://maximilianopizarro.github.io/openshift-integration-operator/contributing.html">Contribute Flows</a>
</p>

---

**Who is this for?** Platform engineers (CRD, GitOps, multicluster OLM), integration tech leads [migrating from Camel K or Fuse](https://maximilianopizarro.github.io/openshift-integration-operator/migrating-from-camel-k.html), and architecture evaluators comparing [Camel K, Fuse, and MuleSoft](https://maximilianopizarro.github.io/openshift-integration-operator/index.html#comparison) on the landing page.

| | |
|---|---|
| **Current release** | `v0.9.1` — Helm chart `0.9.1` |
| **Supported platforms** | OpenShift 4.14 → 5.0 (Console SDK 4.22 plugin), Kubernetes ≥ 1.27 |
| **Runtime** | Quarkus 3.40.2, Camel Quarkus, Java 17 bytecode on a Java 21 runtime |
| **Distribution** | [OperatorHub](https://operatorhub.io/operator/openshift-integration-operator) · [Artifact Hub](https://artifacthub.io/packages/helm/openshift-integration-operator/openshift-integration-operator) · `quay.io/maximilianopizarro/*` |
| **License** | Apache 2.0 |

## What's new in v0.9.1

| Area | Change |
|------|--------|
| **OpenShift 5.0 support** | Console dynamic plugin rebuilt on Console SDK `4.22` (React 18, `react-router` 7, PatternFly ~6.4, `@console/pluginAPI >=4.22.0-0`). |
| **Kaoto host bridge** | New `kaoto-bridge` image embeds the Kaoto `RouteVisualization` canvas and syncs `kaotoDesign` with the CR over `postMessage` — no more pasting YAML into the Source tab. |
| **GitOps settings UI** | `GET/PUT /api/platform/git-settings` reads and writes ConfigMap `integration-platform-git` and Secret `integration-git-basic-auth`. Passwords are never returned. |
| **Security rebuild** | Quarkus `3.40.2` / Operator SDK `7.8.0` across the operator and workers. Runtimes use [Red Hat Hardened Images](https://images.redhat.com) (`hi/openjdk`, `hi/nodejs`, `hi/static`). Helm chart packages are PGP-signed for Artifact Hub. |
| **Camel 4.22 catalog** | 22 new ready-flow templates for schemes already covered by the worker tiers (scheduler, controlbus, AWS SES, NATS, MinIO, and more). |
| **Console proxy stability** | The `ConsolePlugin` proxy is re-reconciled onto HTTPS 8443 every 60s, removing 502s on logs, telemetry, and lifecycle actions. |

Full history: [Changelog](https://maximilianopizarro.github.io/openshift-integration-operator/changelog.html).

## Features

- **Five Integration Types** — Run Camel Routes, Kamelets, Pipes, Tests, or SonataFlow workflows from a single `IntegrationFlow` CR
- **Quick Try (Ephemeral) Mode** — Deploy and test flows directly in the cluster without Git or ArgoCD; configurable TTL, extend, and promote to GitOps
- **Multi-Provider Git** — Connect to Gitea, GitHub, or GitLab for scaffolded worker source with auto-detection
- **Visual Designer** — Embedded Kaoto canvas in the OpenShift Console, with load/save straight to the `IntegrationFlow` CR
- **GitOps Native** — Scaffold to Gitea → Tekton builds Quarkus worker images → Argo CD syncs `base/` manifests
- **Runtime GitOps Configuration** — Change provider, URL, organisation, and credentials from the console; no Helm upgrade required
- **Template Catalog** — Browse 265 ready flows across 21 categories from the console create form (`docs/flow-catalog.json`)
- **MCP/AI Ready** — Model Context Protocol bridge for discovering and invoking AI tools in flows
- **Observable** — OpenTelemetry instrumentation with real-time SSE telemetry for canvas node coloring
- **Auto-scaling Workers** — One HPA v2 per IntegrationFlow worker Deployment (CPU and memory)
- **Multi-cluster** — Target multiple clusters from a single IntegrationFlow spec via ArgoCD ApplicationSets
- **SonataFlow Integration** — Auto-deploys SonataFlow CRs to the OpenShift Serverless Logic operator with Management Console links
- **Lifecycle Management** — Pause/Resume/Stop, scheduled execution, declarative retry + circuit breaker
- **Platform Dashboard** — Real-time health monitoring of Operator, Kaoto, Gitea, ArgoCD, Tekton, OTel
- **Apache 2.0 License** — Free to use, modify, and distribute

## Screenshots

| Integration Flows | Visual Diagram | Kaoto Designer |
|---|---|---|
| ![Integration Flows list with search bar, type and phase filters, pagination, and resource links to Pods and Pipelines](docs/images/console-plugin.png) | ![Visual SVG flow diagram with saga branching logic and click-to-YAML node highlighting](docs/images/console-plugin-saga.png) | ![Kaoto drag-and-drop visual route designer with component palette and property editor](docs/images/console-plugin-kaoto.png) |

| YAML Editor | Spec & Status | Platform Status |
|---|---|---|
| ![YAML editor showing kaotoDesign Camel route with syntax highlighting and Git sync](docs/images/console-plugin-editor.png) | ![Spec and status panel with deployment mode, resilience settings, and lifecycle controls](docs/images/console-plugin-spec.png) | ![Platform Status dashboard with health indicators for Operator, Kaoto, Gitea, ArgoCD, Tekton, OTel](docs/images/console-plugin-status.png) |

| Flow Overview | Flow Logs | Lifecycle Controls |
|---|---|---|
| ![Overview dashboard with KPI cards, distribution charts by type, and recent builds](docs/images/console-plugin-overview.png) | ![Flow Logs with live pod streaming, container selector, tail lines, and follow mode](docs/images/console-plugin-logs.png) | ![Lifecycle Controls with Pause, Resume, Stop actions and confirmation modal](docs/images/console-plugin-pause-flow.png) |

## Architecture Overview

```mermaid
flowchart TB
    subgraph Console["OpenShift Console"]
        Plugin["Console Plugin (SDK 4.22)"]
        Kaoto["Kaoto Bridge (iframe)"]
        Telemetry["Telemetry Overlay"]
    end

    subgraph Operator["Integration Operator"]
        Reconciler["IntegrationFlow Reconciler"]
        Scaffold["Scaffolding Service"]
        Ephemeral["Ephemeral Runtime Service"]
        GitOps["GitOps Service"]
        GitCfg["Git Settings API"]
        MCP["MCP Bridge API"]
        SSE["Telemetry SSE API"]
    end

    subgraph GitOpsLayer["GitOps Layer"]
        Git["Git Provider (Gitea/GitHub/GitLab)"]
        Tekton["Tekton Pipelines"]
        ArgoCD["ArgoCD"]
    end

    subgraph Runtime["Worker Runtime"]
        Workers["Worker Pods"]
        OTel["OpenTelemetry"]
        HPA["HPA Autoscaler"]
    end

    User((User)) --> Plugin
    Plugin <-->|postMessage: load / save design| Kaoto
    Plugin --> Telemetry
    Plugin -->|provider, URL, credentials| GitCfg
    GitCfg -->|ConfigMap + Secret| GitOps
    Telemetry --> SSE

    User -->|IntegrationFlow CR| Reconciler
    Reconciler -->|EPHEMERAL| Ephemeral
    Ephemeral --> Workers
    Reconciler -->|GITOPS| Scaffold
    Scaffold --> GitOps
    GitOps --> Git
    GitOps --> Tekton
    Tekton -->|Build image| ArgoCD
    ArgoCD --> Workers
    HPA --> Workers
    Workers --> OTel
    OTel --> SSE

    Kaoto -->|MCP tool calls| MCP
    MCP --> Workers
```

See the full [Architecture Documentation](docs/architecture.html) for CRD details, reconciliation steps, and telemetry pipeline.

## Quick Start

### Prerequisites

- OpenShift 4.14 through 5.0 (the dynamic console plugin targets Console SDK 4.22; vanilla Kubernetes ≥ 1.27 works without the plugin)
- Helm 3
- `oc` CLI
- For **GitOps mode**: Git server (Gitea, GitHub, or GitLab), ArgoCD, and Tekton Pipelines
- For **Quick Try (ephemeral) mode**: only the operator and `kaotoDesign` in the CR — no Git required

### Install with Helm

> **API note:** Use `spec.targeting.strategy` + `spec.targeting.clusters` (or `clusterSelector` for multicluster). The legacy field `spec.targetClusters` is deprecated — copying old examples will leave flows in `Error` phase.

```bash
helm repo add integration-platform \
  https://maximilianopizarro.github.io/openshift-integration-operator/

helm repo update

helm install integration-operator \
  integration-platform/openshift-integration-operator \
  --namespace openshift-integration \
  --create-namespace \
  --set gitea.password='your-gitea-password' \
  --set tekton.approvalEnabled=false
```

For development clusters, see [Deploy to a Cluster](#deploy-to-a-cluster) (binary build + Quay console plugin).

### GitOps examples (8 catalog flows)

Pre-built examples in `k8s/examples/` exercise the full pipeline (Gitea → Tekton → Argo CD):

| File | Flow | Type |
|------|------|------|
| `01-rest-to-kafka.yaml` | rest-to-kafka | Camel Route |
| `02-order-routing-cbr.yaml` | order-routing-cbr | Camel Route |
| `03-parallel-enrichment.yaml` | parallel-enrichment | Camel Route |
| `04-error-handling-dlq.yaml` | error-handling-dlq | Camel Route |
| `05-s3-to-db-kamelet.yaml` | s3-to-db-kamelet | Kamelet |
| `06-etl-pipe.yaml` | etl-pipe | Pipe |
| `07-file-processor-workflow.yaml` | file-processor-workflow | Camel Route |
| `08-saga-workflow.yaml` | saga-workflow | Camel Route |

Apply sequentially (~12s between flows to avoid Gitea contention):

```bash
for yaml in 01-rest-to-kafka 02-order-routing-cbr 03-parallel-enrichment \
  04-error-handling-dlq 05-s3-to-db-kamelet 06-etl-pipe \
  07-file-processor-workflow 08-saga-workflow; do
  oc apply -f "k8s/examples/${yaml}.yaml"
  sleep 12
done
```

**Camel K bootstrap** (required for Pipe/Kamelet examples):

```bash
oc apply -f k8s/bootstrap/camel-k-platform.yaml

TOKEN=$(oc whoami -t)
oc create secret docker-registry camel-k-registry-auth \
  -n openshift-integration \
  --docker-server=image-registry.openshift-image-registry.svc:5000 \
  --docker-username=$(oc whoami) \
  --docker-password="$TOKEN" \
  --dry-run=client -o yaml | oc apply -f -

oc patch integrationplatform camel-k -n openshift-integration --type=merge \
  -p '{"spec":{"build":{"registry":{"secret":"camel-k-registry-auth"}}}}'
```

Verify: `oc get integrationflow -n openshift-integration` → all eight in `Running` phase.

### Example: Camel Route — REST to Kafka

```bash
oc apply -f - <<'EOF'
apiVersion: platform.io/v1alpha1
kind: IntegrationFlow
metadata:
  name: rest-to-kafka
  namespace: openshift-integration
spec:
  deploymentMode: GITOPS
  integrationType: CAMEL_ROUTE
  engine: CAMEL
  gitRepository: https://gitea.example.com/user1/rest-to-kafka
  branch: main
  targeting:
    strategy: explicit
    clusters:
      - local
  kaotoDesign: |
    - route:
        id: rest-to-kafka
        from:
          uri: "platform-http:/api/ingest"
          steps:
            - log:
                message: "Received: ${body}"
            - to:
                uri: "kafka:integration-events?brokers=my-cluster-kafka-bootstrap:9092"
EOF
```

### Example: Camel Route — Content-Based Routing

```bash
oc apply -f - <<'EOF'
apiVersion: platform.io/v1alpha1
kind: IntegrationFlow
metadata:
  name: order-routing-cbr
  namespace: openshift-integration
spec:
  deploymentMode: GITOPS
  integrationType: CAMEL_ROUTE
  engine: CAMEL
  gitRepository: https://gitea.example.com/user1/order-routing-cbr
  branch: main
  targeting:
    strategy: explicit
    clusters:
      - local
  kaotoDesign: |
    - route:
        id: order-routing-cbr
        from:
          uri: "platform-http:/api/orders"
          steps:
            - unmarshal:
                json: {}
            - choice:
                when:
                  - simple: "${body[priority]} == 'high'"
                    steps:
                      - log:
                          message: "CRITICAL: fast-track order"
                otherwise:
                  steps:
                    - log:
                        message: "Standard order processing"
EOF
```

### Example: Camel Route — File Processor with CSV + CBR

```bash
oc apply -f - <<'EOF'
apiVersion: platform.io/v1alpha1
kind: IntegrationFlow
metadata:
  name: file-processor-workflow
  namespace: openshift-integration
spec:
  deploymentMode: GITOPS
  integrationType: CAMEL_ROUTE
  engine: CAMEL
  gitRepository: https://gitea.example.com/user1/file-processor-workflow
  branch: main
  targeting:
    strategy: explicit
    clusters:
      - local
  kaotoDesign: |
    - route:
        id: file-processor-workflow
        from:
          uri: "file:/data/inbox?noop=true&include=.*\\.csv"
          steps:
            - unmarshal:
                csv:
                  useMaps: true
            - split:
                simple: "${body}"
                steps:
                  - choice:
                      when:
                        - simple: "${body[status]} == 'ACTIVE'"
                          steps:
                            - log:
                                message: "Active record: ${body[id]} — ${body[name]}"
                            - to:
                                uri: "direct:process-active"
                        - simple: "${body[status]} == 'PENDING'"
                          steps:
                            - log:
                                message: "Pending record: ${body[id]} — queued for review"
                            - to:
                                uri: "direct:queue-review"
                      otherwise:
                        steps:
                          - log:
                              message: "Skipping inactive record: ${body[id]}"
                          - to:
                              uri: "file:/data/archive"
EOF
```

### Example: Ephemeral Quick Try (no Git)

```bash
oc apply -f k8s/examples/09-ephemeral-demo.yaml

# Watch reconciliation
oc get integrationflow ephemeral-camel-demo -w

# Extend TTL or promote via console UI, or REST API:
# POST /api/flows/ephemeral-camel-demo/ephemeral/extend?seconds=3600
# POST /api/flows/ephemeral-camel-demo/promote-to-gitops
```

**AI Quick Try (24 examples):** `k8s/examples/ephemeral-ai/` — timer routes with plain-text prompts; fill `spec.ephemeral.properties` and create Secret `openai-credentials` before apply. Provider & MCP guide: [docs/ai-models-and-mcp.html](docs/ai-models-and-mcp.html) (published as [AI Models & MCP](https://maximilianopizarro.github.io/openshift-integration-operator/ai-models-and-mcp.html)).

The platform ships **50+ pre-built examples** in `k8s/examples/` — eight GitOps catalog flows (`01`–`08`), one ephemeral demo (`09`), twenty public-API Quick Try flows (`10`–`22`), and **twenty AI ephemeral flows** in `ephemeral-ai/` (complete `spec.ephemeral.properties` + Secret — see `docs/ephemeral-ai-examples.txt`). Browse online:

- **[Ready Flows (200+)](https://maximilianopizarro.github.io/openshift-integration-operator/ready-flows.html)** — Complete IntegrationFlow CRs with full Camel route logic, organized by pattern (AI/LLM, Saga, Circuit Breaker, Decision, Event-Driven, API Gateway, ETL, IoT, Orchestration, Hybrid Cloud & Multi-Cloud SaaS for ROSA/ARO/GCP, Public APIs, Enterprise Automation)
- **[Examples Catalog (255)](https://maximilianopizarro.github.io/openshift-integration-operator/examples-catalog.html)** — Component-focused examples spanning 15 categories and 310 Apache Camel Quarkus components
- **[Quick Start Guide](https://maximilianopizarro.github.io/openshift-integration-operator/quickstart.html)** — Install + 10 examples including multi-cluster selector

### Ephemeral Quickstart (No Auth Required)

Try these immediately after login — they call public APIs and require zero configuration:

```bash
oc apply -f k8s/examples/10-ephemeral-jsonplaceholder.yaml   # Poll posts + split
oc apply -f k8s/examples/11-ephemeral-bitcoin-price.yaml     # Exchange rate monitor
oc apply -f k8s/examples/13-ephemeral-countries-cbr.yaml     # Content-based routing
oc apply -f k8s/examples/18-ephemeral-decision-circuit-breaker.yaml  # Circuit breaker + fallback
oc apply -f k8s/examples/19-ephemeral-saga-multi-api.yaml    # Saga orchestration
oc apply -f k8s/examples/20-ephemeral-api-composition.yaml   # Multi-API + segmentation

# Watch logs
oc logs -f deploy/iflow-ephemeral-exchange-rate-worker -n openshift-integration
```

### Precompiled Worker Images

Ephemeral flows auto-select the optimal worker image based on detected Camel components:

| Image | Components |
|-------|-----------|
| `camel-worker-core` | timer, log, direct, seda, bean, mock |
| `camel-worker-messaging` | + kafka, amqp, jms, mqtt5, nats |
| `camel-worker-http` | + platform-http, http, https, rest, jsonpath, jackson, graphql, grpc |
| `camel-worker-data` | + sql, jdbc, mongodb, file, ftp |
| `camel-worker-cloud` | + aws2-s3/sqs/sns, azure, google |
| `camel-worker-ai` | + langchain4j-chat, djl |
| `camel-worker-full` | 80+ extensions (fallback for multi-domain) |
| `camel-yaml-worker` | Generic YAML-DSL runner used by scaffolded GitOps workers |
| `camel-test-runner` | `integrationType: TEST` executions |

**How auto-selection works:** The `EphemeralWorkerImageResolver` parses the `kaotoDesign` YAML to extract all `uri:` component schemes (e.g. `kafka`, `platform-http`, `sql`). It then iterates through tiers from smallest (core) to largest, picking the first tier whose component set covers all detected schemes. If components span multiple domains (e.g. kafka + sql), it falls back to `camel-worker-full`.

**Override auto-selection:** Set `spec.ephemeral.workerImage` to force a specific image:

```yaml
spec:
  deploymentMode: EPHEMERAL
  ephemeral:
    ttlSeconds: 3600
    workerImage: quay.io/maximilianopizarro/camel-worker-messaging:v0.9.1
```

This is useful when you know the target domain or want to pin a specific image version. Set `ephemeral.preferFullWorker: true` in operator config to always use the full image globally.

## Project Structure

```
openshift-integration-operator/
├── src/main/java/io/platform/
│   ├── api/v1alpha1/          # IntegrationFlow CRD types + DeploymentMode enum
│   ├── operator/              # Reconcilers: IntegrationFlow, ConsolePlugin, Kaoto
│   ├── ephemeral/             # Ephemeral runtime deployers (Quick Try mode)
│   ├── lifecycle/             # Lifecycle + platform REST APIs (logs, git-settings)
│   ├── service/               # Scaffolding, GitOps, GitOpsManifestGenerator
│   │   └── git/               # GitProvider interface + Gitea/GitHub/GitLab impls
│   ├── telemetry/             # SSE telemetry API
│   └── mcp/                   # MCP bridge API
├── console-plugin/            # OpenShift Console dynamic plugin (Console SDK 4.22)
│   ├── src/components/        # React UI (Kaoto, telemetry overlay)
│   └── console-extensions.json
├── kaoto-bridge/              # Kaoto host image — RouteVisualization + postMessage CR sync
│   ├── src/App.tsx            # Bridge protocol (load / request-save / update)
│   ├── serve.go               # Static server on 8080 with /health (ubi9-micro runtime)
│   └── Dockerfile
├── workers/                   # Nine prebuilt Camel Quarkus worker images
│   ├── Dockerfile.jvm         # Shared build, selected via the WORKER build arg
│   └── maven-ci-settings.xml
├── helm/openshift-integration-operator/
│   ├── templates/             # Operator, HPA, ConsolePlugin, Kaoto, Git ConfigMap/Secret
│   ├── values.yaml
│   └── Chart.yaml
├── docs/                        # GitHub Pages site + Helm repository index
│   ├── index.html
│   ├── architecture.html
│   ├── quickstart.html
│   ├── operations.html
│   ├── flow-catalog.json      # 265 ready flows served to every cluster
│   └── artifacthub-repo.yml
├── k8s/
│   ├── examples/              # GitOps (01–08) + ephemeral (09–22) + ephemeral-ai/
│   └── bootstrap/             # Camel K IntegrationPlatform for Pipe/Kamelet
├── scripts/
│   ├── deploy-cluster.sh      # Binary-build operator + plugin, Helm upgrade
│   ├── validate-ready-flows.js
│   ├── validate-docs-versions.sh
│   └── extract-flow-catalog.js
├── .cursor/skills/            # Agent skills: deploy, gitops-examples, ephemeral, plugin
├── .github/workflows/
│   └── build-push-quay.yml    # CI: test, validate-catalog, push to Quay.io
└── pom.xml                      # Quarkus + Operator SDK
```

## Development Setup

### Requirements

- JDK 21 (CI builds and tests on 21; the compiler plugin emits Java 17 bytecode)
- Maven 3.9+
- Node.js 18+ for the console plugin; Node.js 22 for `kaoto-bridge`
- Docker or Podman (for container builds)

### Run the Operator Locally

```bash
# Start in Quarkus dev mode (hot reload)
mvn quarkus:dev
```

The operator exposes REST endpoints at `http://localhost:8080`:

| Endpoint | Description |
|----------|-------------|
| `GET /api/telemetry/stream/{flowId}` | SSE stream of node telemetry |
| `GET /api/telemetry/snapshot/{flowId}` | Point-in-time node status |
| `GET /api/mcp/tools?serverUrl=...` | List MCP tools |
| `POST /api/mcp/tools/{name}/call` | Invoke an MCP tool |
| `POST /api/flows/{name}/ephemeral/extend?seconds=` | Extend ephemeral TTL |
| `POST /api/flows/{name}/promote-to-gitops` | Promote ephemeral flow to GitOps |
| `GET /api/flows/{name}/logs` | Fetch worker pod logs (console Logs tab) |
| `GET /api/platform/git-settings` | Read GitOps provider settings (passwords never returned) |
| `PUT /api/platform/git-settings` | Update provider, URL, org, and credentials |
| `POST /api/platform/git-settings/test` | Connectivity check against the configured Git host |

In the cluster the same endpoints are reached over HTTPS on port 8443 and proxied by the console at
`/api/proxy/plugin/integration-console-plugin/backend`.

### Build Console Plugin

```bash
cd console-plugin
npm install
npm run build
```

Or build the container image (Go static server on port 9443):

```bash
docker build -f console-plugin/Dockerfile \
  -t quay.io/maximilianopizarro/integration-console-plugin:dev console-plugin
```

The plugin proxies API calls through `/api/proxy/plugin/integration-console-plugin/backend` (telemetry, lifecycle, logs).

### Build the Kaoto Bridge

`kaoto-bridge/` is the designer host that the console iframes. It wraps Kaoto's `RouteVisualization`
component and exchanges the route YAML with the console plugin over `postMessage`:

| Message | Direction | Purpose |
|---------|-----------|---------|
| `kaoto-bridge-ready` | bridge → console | Bridge mounted and listening |
| `kaoto-load-design` | console → bridge | Load `spec.kaotoDesign` into the canvas |
| `kaoto-request-save` | console → bridge | Ask for the current YAML (Apply/Save) |
| `kaoto-design-update` | bridge → console | Return edited YAML, or stream live edits |

```bash
cd kaoto-bridge
npm ci --legacy-peer-deps
npm run build          # Vite build into dist/

docker build -f kaoto-bridge/Dockerfile \
  -t quay.io/maximilianopizarro/kaoto-bridge:dev kaoto-bridge
```

Point the operator at a different designer with `--set kaoto.image.repository=...`
and `--set kaoto.image.tag=...`; `quay.io/kaotoio/kaoto-app:main` restores the upstream
standalone Kaoto UI (without CR sync).

### Build Container Image

```bash
mvn package -DskipTests
docker build -f src/main/docker/Dockerfile.jvm \
  -t quay.io/maximilianopizarro/openshift-integration-operator:dev .
```

## Deploy to a Cluster

**New here?** Start with the [10-minute Quick Try track](https://maximilianopizarro.github.io/openshift-integration-operator/quickstart.html#track-a) — install from Quay and run an ephemeral flow without Gitea, Tekton, or Argo CD.

**Registry policy:** All operator, console plugin, worker, and OLM bundle images are published to **Quay.io only** (`quay.io/maximilianopizarro/*`). Do not use the OpenShift internal registry for operator deployments.

### Recommended: Quay + Operator SDK (OLM)

```bash
# Publish (CI or local)
gh workflow run build-push-quay.yml -f image_tag=v0.9.1
# or: podman login quay.io && VERSION_TAG=v0.9.1 ./scripts/publish-quay.sh

operator-sdk cleanup openshift-integration-operator -n openshift-integration
operator-sdk run bundle quay.io/maximilianopizarro/openshift-integration-operator-bundle:v0.9.1 \
  --namespace openshift-integration \
  --install-mode AllNamespaces \
  --timeout 10m
```

Prune stale Quay tags after release: `QUAY_API_TOKEN=... ./scripts/prune-quay-tags.sh`

Apply [GitOps examples](#gitops-examples-8-catalog-flows) and Camel K bootstrap after deploy.

### Alternative: Helm (Quay images)

```bash
helm upgrade --install openshift-integration-operator \
  helm/openshift-integration-operator \
  --namespace openshift-integration \
  --create-namespace \
  --set operator.image.tag=v0.9.1 \
  --set consolePlugin.image.tag=v0.9.1 \
  --set gitea.password='your-gitea-password' \
  --set tekton.approvalEnabled=false
```

### Production: Quay.io images

CI publishes on every push to `main`. See the [Helm README](helm/openshift-integration-operator/README.md) for full parameter reference.

Agent-oriented deploy guides live in `.cursor/skills/` (`deploy-to-openshift`, `gitops-examples`, `ephemeral-mode`, `console-plugin-build`).

## CI/CD Overview

| Workflow | Trigger | Jobs |
|----------|---------|------|
| **Build and push to Quay.io** | Push to `main`, tags `v*`, manual dispatch | `test` (Java 21), `validate-catalog`, `helm-lint`, `build-jvm`, `build-console-plugin`, `build-kaoto-bridge`, `build-camel-workers`, `helm-publish` |
| **pages build and deployment** | Push to `main` | GitHub Pages (docs + Helm repo index) |

`validate-catalog` runs three gates: `validate-catalog.py` (Camel component names),
`validate-ready-flows.js` (flow catalog schema and ownership), and `validate-docs-versions.sh`
(no stale release strings in the published docs).

### Build performance notes

The worker matrix dominates wall-clock time, so two scheduling rules matter:

- **Declaration order is start order.** GitHub starts matrix legs in the order
  they are listed, so `camel-worker-full` (~356 s, roughly three times any
  other worker) is declared first. Listed last, it landed in the final wave and
  held `smoke-kind-ephemeral` and `build-bundle` behind it.
- **`max-parallel: 5`** is enough to hide the other eight workers behind
  `camel-worker-full`; more lanes buy nothing and only add Maven Central 429
  pressure.

Image builds that do expensive work inside Docker (the nine workers, the
console plugin, the Kaoto bridge) use the GitHub Actions layer cache
(`cache-from`/`cache-to: type=gha`, scoped per image). A commit that does not
touch a worker reuses its whole build rather than re-resolving Maven.

### Base images

Build and runtime stages use [Red Hat Hardened Images](https://images.redhat.com)
(`registry.access.redhat.com/hi/*`) where a suitable one exists. They sit in
the same registry as UBI, need no subscription or extra credentials, are
CIS-benchmark hardened at build time, and are distroless. Compressed sizes:

| Stage | Image | Size | Replaces | Was |
|-------|-------|------|----------|-----|
| Worker runtime (×9) | `hi/openjdk:21-runtime` | 86.6 MB | `ubi9/openjdk-21-runtime:1.21` | 129.5 MB |
| Node build | `hi/nodejs:22` / `:24` | 52.4 MB | `ubi9/nodejs-22` / `-24` | ~228 MB |
| Go build | `hi/go:1.25` | 151.7 MB | `ubi9/go-toolset:1.22` | — |
| Static runtime | `hi/static:latest` | 2.7 MB | `ubi9-micro` / `ubi9/nginx-126` | 6.9 / 110.8 MB |

Two exceptions, both deliberate:

- **The worker build stage stays on `ubi9/openjdk-21:1.21`** because it needs
  Maven, which that image already ships at `/usr/bin/mvn`. `hi/openjdk:21-builder`
  provides a JDK without Maven.
- **The scaffold Dockerfiles** under `helm/.../scaffolds/` stay on UBI. They are
  written into user Git repositories and rebuilt by Tekton, so changing their
  base affects existing installations.

Distroless means no shell: `oc rsh` into a worker or the console plugin no
longer works. Use `oc logs` or the operator's logs API.

Images published on every `main` push:

```
quay.io/maximilianopizarro/openshift-integration-operator:latest
quay.io/maximilianopizarro/integration-console-plugin:latest
quay.io/maximilianopizarro/kaoto-bridge:latest
quay.io/maximilianopizarro/camel-worker-{core,messaging,http,data,cloud,ai,full}:latest
quay.io/maximilianopizarro/camel-{yaml-worker,test-runner}:latest
```

Version tags (`v0.9.1`) are added on git tag push. Validate flow catalog locally before push:

```bash
node scripts/validate-ready-flows.js
python3 scripts/validate-catalog.py
bash scripts/validate-docs-versions.sh
```

Helm charts are served from GitHub Pages:

```
https://maximilianopizarro.github.io/openshift-integration-operator/
```

## Contributing Integration Flows

Share a ready-to-use IntegrationFlow with **every OpenShift cluster** that runs the operator. When your PR merges to `main`, GitHub Pages republishes [`docs/flow-catalog.json`](docs/flow-catalog.json) — the console plugin loads it from the published URL. **No operator RC or Helm upgrade** is required for catalog-only contributions.

**Full guide:** [Contribute Flows (GitHub Pages)](https://maximilianopizarro.github.io/openshift-integration-operator/contributing.html)

### Quick steps

1. Fork [maximilianoPizarro/openshift-integration-operator](https://github.com/maximilianoPizarro/openshift-integration-operator)
2. Add your flow to `docs/flow-catalog.json` (category `publicapi`) with `owner: your-github-username`
3. Add a runnable YAML under `k8s/examples/` (e.g. `22-ephemeral-open-meteo-weather.yaml`)
4. Register the flow name in `REQUIRES_OWNER` inside `scripts/validate-ready-flows.js`
5. Validate: `bash scripts/prepare-flow-contribution.sh`
6. Open a PR — do **not** modify `src/`, `pom.xml`, `bundle/`, or `helm/openshift-integration-operator/`

### Reference example (Open-Meteo, public API)

```bash
oc apply -f k8s/examples/22-ephemeral-open-meteo-weather.yaml
oc logs -f deploy/iflow-ephemeral-open-meteo-weather-worker -n openshift-integration
```

Automate validation + PR creation: run the **Contribute flow example (Open-Meteo PR)** workflow (`workflow_dispatch`) with your `owner` username. See [`.github/workflows/contrib-flow-example.yml`](.github/workflows/contrib-flow-example.yml).

### After a successful merge

```bash
curl -s https://maximilianopizarro.github.io/openshift-integration-operator/flow-catalog.json \
  | grep -o '"name": "publicapi-open-meteo-weather"'
```

Your template appears in the console **Browse templates** modal on all clusters without redeploying the operator.

## Contributing operator code

For Java operator, CRD, or Helm changes:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-change`)
3. Make your changes and add tests where applicable
4. Run `mvn test` to verify
5. Submit a pull request with a clear description of the change

Please follow existing code conventions and keep changes focused.

## OperatorHub Publication

Published on [OperatorHub.io](https://operatorhub.io/operator/openshift-integration-operator). Install from the OpenShift Console OperatorHub or follow the community-operators PR process below to publish updates.

The operator automatically generates an OLM bundle with each Maven build via `quarkus-operator-sdk-bundle-generator`.

### Bundle Location
After building (`mvn clean package`), the bundle is generated at:
- `target/bundle/openshift-integration-operator/manifests/` — CSV and CRD manifests
- `target/bundle/openshift-integration-operator/metadata/` — annotations.yaml

### Validating the Bundle

```bash
# Install operator-sdk if not present
# Validate bundle structure
operator-sdk bundle validate target/bundle/openshift-integration-operator

# Validate against OperatorHub requirements
operator-sdk bundle validate target/bundle/openshift-integration-operator \
  --select-optional name=operatorhub

# Build bundle image
docker build -f target/bundle/openshift-integration-operator/bundle.Dockerfile \
  -t quay.io/yourorg/openshift-integration-operator-bundle:v0.9.1 .
```

### Required CSV Annotations
The generated CSV must include these annotations for OperatorHub:
- `capabilities`: e.g., "Full Lifecycle"
- `categories`: e.g., "Integration & Delivery"
- `containerImage`: operator image reference
- `repository`: GitHub repository URL
- `description`: Short operator description
- `alm-examples`: JSON array of example CRs

### Publishing Steps
1. Fork [community-operators](https://github.com/k8s-operatorhub/community-operators)
2. Copy bundle to `operators/openshift-integration-operator/0.9.1/` (directory name must match the CSV version)
3. Submit PR — CI validates CSV, CRD ownership, RBAC, and metadata
4. After merge, operator appears on OperatorHub.io within 24h

## GitOps Settings

As of v0.9.1 the operator reads its Git provider configuration from cluster resources instead of
baked-in Deployment environment variables:

| Resource | Holds | Keys |
|----------|-------|------|
| ConfigMap `integration-platform-git` | Non-secret settings | `GIT_PROVIDER`, `GIT_URL`, `GIT_ORG`, `GITEA_URL`, `GITEA_ORG`, `GITHUB_URL`, `GITLAB_URL` |
| Secret `integration-git-basic-auth` | Credentials | `username`, `password`, `GIT_USERNAME`, `GIT_PASSWORD`, `GITEA_*`, `GITHUB_TOKEN`, `GITLAB_TOKEN` |

Both are mounted with `envFrom` (`optional: true`), so Helm seeds them at install time and they can be
updated afterwards from the **Platform Status** page in the console or through the REST API:

```bash
# Read current settings — the password is never returned, only `passwordConfigured`
curl -s https://<operator-route>/api/platform/git-settings

# Update provider and credentials
curl -X PUT https://<operator-route>/api/platform/git-settings \
  -H 'Content-Type: application/json' \
  --data '{"provider":"github","url":"https://api.github.com","org":"acme","username":"ci-bot","password":"<token>"}'
```

> **Never write blank values.** An empty string in the ConfigMap overrides the Quarkus default through
> `envFrom` and the operator fails to start with `Failed to load config for gitea.url`. The Helm chart
> and the REST API both substitute non-blank placeholders for this reason.

Changing settings annotates the operator Deployment so the pod restarts and Quarkus re-reads the
`GIT_*` environment. Roll out manually if your cluster blocks that:
`oc rollout restart deploy/openshift-integration-operator -n openshift-integration`.

## Secrets Management

Git credentials should **not** be committed in `values.yaml`. Supported patterns:

| Provider | Helm value | Description |
|----------|------------|-------------|
| `values` | `git.password` / `gitea.password` | Dev only — seeds Secret `integration-git-basic-auth` |
| `external-secrets` | `secrets.externalSecrets.enabled: true` | Sync from Vault/AWS/Azure via [External Secrets Operator](https://docs.redhat.com/en/documentation/openshift_container_platform/4.19/html/security_and_compliance/external-secrets-operator-for-red-hat-openshift) |
| `sealed-secrets` | Documented in `docs/operations.html` | Encrypt secrets for GitOps repos |

Enable External Secrets:

```yaml
secrets:
  provider: external-secrets
  externalSecrets:
    enabled: true
    secretStoreRef: cluster-secret-store
```

## Multi-namespace and multi-cluster Configuration

### Namespace scope

| Concept | Behavior |
|---------|----------|
| **IntegrationFlow CRD** | Always namespaced — flows live in the CR's namespace |
| **OLM install mode** | `AllNamespaces` (default workshop) or `SingleNamespace` (tenant) controls operator watch scope |
| **Helm `operator.watchedNamespaces`** | Empty = cluster-wide; non-empty limits reconciliation to listed namespaces |

Per-CR ephemeral resources are created in the **CR's namespace**, not the operator namespace.

```yaml
namespace: openshift-integration
sonataflow:
  namespace: kogito-bpm
argocd:
  namespace: openshift-gitops
operator:
  watchedNamespaces: []   # [] = all namespaces; [team-a, team-b] = scoped watch
```

### Multi-cluster (GitOps only)

Multi-cluster applies to `deploymentMode: GITOPS` via Argo CD ApplicationSets (matrix: git repo × clusters). **Ephemeral mode is always single-cluster.**

| `spec.targeting.strategy` | Effect |
|---------------------------|--------|
| `explicit` + `clusters: [local]` | ApplicationSet deploys only to Argo CD cluster named `local` |
| `selector` + `clusterSelector: {env: dev}` | Clusters with matching labels in Argo CD |
| `all` | All clusters registered in Argo CD (optional `excludeClusters`) |

Prerequisites: clusters registered in Argo CD (`argocd cluster add`) with `name` label matching `clusters` entries. ApplicationSet controller enabled in `openshift-gitops`.

Use `spec.targeting.strategy` + `spec.targeting.clusters` — not the deprecated `spec.targetClusters`.

## PatternFly / UX Compliance

The console plugin follows [Red Hat PatternFly](https://www.patternfly.org/) guidelines:

- PatternFly 4.x — OpenShift 4.14–4.18
- PatternFly 5.x — OpenShift 4.15–4.18
- PatternFly 6.4.x / Console SDK 4.22 — OpenShift 4.19+ and OpenShift 5.0

Use SDK components, prefix CSS with `integration-plugin__`, no Bootstrap/Tailwind.

## GitOps Scaffold & Worker Images

For GitOps flows, the operator scaffolds a Quarkus project to Gitea (`pom.xml`, runtime Dockerfile, routes/workflows, `base/` manifests) and triggers Tekton `integration-flow-build`. The pipeline runs `mvn package` then packages `target/quarkus-app` into the worker image.

Placeholder git hosts (`gitea.example.com`) are rewritten to the configured Gitea URL. Ephemeral workers auto-select the smallest image covering detected Camel components (`core`, `messaging`, `http`, `data`, `cloud`, `ai`, or `full`). Set `ephemeral.preferFullWorker: false` (default) for tier selection.

## Project Governance

| Document | Purpose |
|----------|---------|
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to propose changes and run the test gates |
| [GOVERNANCE.md](GOVERNANCE.md) | Decision-making and maintainer roles |
| [SECURITY.md](SECURITY.md) | Supported versions and private vulnerability reporting |
| [SECURITY_SELF_ASSESSMENT.md](SECURITY_SELF_ASSESSMENT.md) | Threat model and security posture |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Expected conduct in project spaces |
| [RELEASING.md](RELEASING.md) | Release and image-tagging procedure |
| [ADOPTERS.md](ADOPTERS.md) | Organisations running the operator |

## License

This project is licensed under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).

Red Hat, OpenShift, and PatternFly are trademarks of Red Hat, Inc. Apache, Apache Camel, and Apache
Kafka are trademarks of the Apache Software Foundation. This is a community project and is not
affiliated with or endorsed by Red Hat, Inc.

---

<p align="center">
  Maintained by <a href="https://github.com/maximilianoPizarro"><strong>maximilianoPizarro</strong></a>
  ·
  <a href="https://maximilianopizarro.github.io/openshift-integration-operator/">Documentation</a>
  ·
  <a href="https://github.com/maximilianoPizarro/openshift-integration-operator/issues">Issue tracker</a>
</p>
