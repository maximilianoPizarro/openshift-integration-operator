#!/usr/bin/env bash
# Build and push all Camel worker images to Quay.io.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
QUAY_ORG="${QUAY_ORG:-maximilianopizarro}"
VERSION_TAG="${VERSION_TAG:-v0.9.1}"

WORKERS=(
  camel-worker-core
  camel-worker-messaging
  camel-worker-http
  camel-worker-data
  camel-worker-cloud
  camel-worker-ai
  camel-worker-full
  camel-yaml-worker
  camel-test-runner
)

if ! podman login quay.io --get-login >/dev/null 2>&1; then
  echo "Login first: podman login quay.io"
  exit 1
fi

for worker in "${WORKERS[@]}"; do
  image="quay.io/${QUAY_ORG}/${worker}:${VERSION_TAG}"
  echo "=== Building ${worker} ==="
  # Context is workers/, not workers/<worker>: the Dockerfile is shared and
  # reads maven-ci-settings.xml from the context root, then selects the worker
  # via the WORKER build argument. Building with the per-worker directory as
  # context could not resolve that file, and omitting --build-arg left the
  # COPY paths pointing at the context root.
  podman build -f "${ROOT}/workers/Dockerfile.jvm" \
    --build-arg "WORKER=${worker}" \
    -t "${image}" \
    -t "quay.io/${QUAY_ORG}/${worker}:latest" \
    "${ROOT}/workers"
  podman push "${image}"
  podman push "quay.io/${QUAY_ORG}/${worker}:latest"
done

echo "Published ${#WORKERS[@]} worker images with tag ${VERSION_TAG}"
