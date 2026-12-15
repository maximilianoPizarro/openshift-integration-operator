#!/usr/bin/env bash
#
# Scan every released image for one chart version with Trivy and write a
# compact report to docs/security-scans/<version>.json.
#
# The security page diffs two of these files to show which CVEs a release
# fixed. Artifact Hub is the other source it can read, but Artifact Hub only
# keeps reports for recent versions and currently publishes none for this
# chart at all, so without these files there is nothing to compare.
#
# Usage: scripts/generate-security-scan.sh <chart-version> [output-dir]
#   scripts/generate-security-scan.sh 0.9.0
#
# Requires: trivy, jq.

set -euo pipefail

VERSION="${1:-}"
if [ -z "$VERSION" ]; then
  echo "usage: $0 <chart-version> [output-dir]" >&2
  exit 1
fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="${2:-$REPO_ROOT/docs/security-scans}"
REGISTRY_NS="${REGISTRY_NS:-quay.io/maximilianopizarro}"
TAG="v${VERSION}"

for tool in trivy jq; do
  command -v "$tool" >/dev/null 2>&1 || { echo "error: $tool is required" >&2; exit 1; }
done

# Keep in sync with IMAGE_CATALOG in docs/assets/security-report.js and with
# artifacthub.io/images in helm/openshift-integration-operator/Chart.yaml.
IMAGES=(
  "operator:openshift-integration-operator"
  "console-plugin:integration-console-plugin"
  "kaoto-bridge:kaoto-bridge"
  "camel-worker-core:camel-worker-core"
  "camel-worker-messaging:camel-worker-messaging"
  "camel-worker-http:camel-worker-http"
  "camel-worker-data:camel-worker-data"
  "camel-worker-cloud:camel-worker-cloud"
  "camel-worker-ai:camel-worker-ai"
  "camel-worker-full:camel-worker-full"
  "camel-yaml-worker:camel-yaml-worker"
  "camel-test-runner:camel-test-runner"
)

mkdir -p "$OUT_DIR"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "{}" > "$WORK/images.json"
scanned=0
skipped=0

for entry in "${IMAGES[@]}"; do
  name="${entry%%:*}"
  repo="${entry##*:}"
  ref="${REGISTRY_NS}/${repo}:${TAG}"

  echo "==> scanning ${ref}"
  if ! trivy image --quiet --scanners vuln --format json --timeout 15m "$ref" > "$WORK/raw.json" 2>"$WORK/err.txt"; then
    # A tag that does not exist for this version is expected when comparing
    # against an older release that shipped fewer images.
    echo "    skipped: $(tail -1 "$WORK/err.txt" 2>/dev/null || echo 'scan failed')"
    skipped=$((skipped + 1))
    continue
  fi

  jq --arg name "$name" '
    [ (.Results // [])[] | (.Vulnerabilities // [])[]
      | select(.VulnerabilityID != null)
      | {
          id: .VulnerabilityID,
          severity: (.Severity // "UNKNOWN" | ascii_upcase),
          pkg: (.PkgName // ""),
          installed: (.InstalledVersion // ""),
          fixed: (.FixedVersion // "")
        }
    ]
    # Trivy reports the same CVE once per affected package; keep them distinct
    # but drop exact duplicates so the diff counts each finding once.
    | unique_by(.id + "|" + .pkg)
    | { ($name): . }
  ' "$WORK/raw.json" > "$WORK/one.json"

  jq -s '.[0] * .[1]' "$WORK/images.json" "$WORK/one.json" > "$WORK/merged.json"
  mv "$WORK/merged.json" "$WORK/images.json"
  scanned=$((scanned + 1))
done

OUT="$OUT_DIR/${VERSION}.json"
jq -n \
  --arg version "$VERSION" \
  --arg tag "$TAG" \
  --arg scannedAt "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  --slurpfile images "$WORK/images.json" \
  '{version: $version, tag: $tag, scannedAt: $scannedAt, images: $images[0]}' > "$OUT"

total=$(jq '[.images[][]] | length' "$OUT")
echo
echo "wrote $OUT"
echo "  images scanned: $scanned, skipped: $skipped, findings: $total"
