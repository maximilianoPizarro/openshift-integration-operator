#!/usr/bin/env bash
# Fail if the published docs disagree with the current release, or still carry
# retired positioning. changelog.html is exempt: it is a version history by design.
#
# The source of truth is SITE_VERSION / SITE_CHART_VERSION in docs/assets/site.js.
# Uses grep -E rather than rg: ripgrep is not guaranteed on every runner, and a
# missing binary would make every check silently pass.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

SITE_JS="docs/assets/site.js"
[ -f "$SITE_JS" ] || { echo "FAIL: $SITE_JS not found"; exit 1; }

SITE_VERSION="$(grep -oE "SITE_VERSION = 'v[0-9]+\.[0-9]+\.[0-9]+'" "$SITE_JS" | grep -oE 'v[0-9]+\.[0-9]+\.[0-9]+' || true)"
CHART_VERSION="$(grep -oE "SITE_CHART_VERSION = '[0-9]+\.[0-9]+\.[0-9]+'" "$SITE_JS" | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' || true)"

if [ -z "$SITE_VERSION" ] || [ -z "$CHART_VERSION" ]; then
  echo "FAIL: could not read SITE_VERSION / SITE_CHART_VERSION from $SITE_JS"
  exit 1
fi

echo "Expected release: $SITE_VERSION (Helm chart $CHART_VERSION)"

FAIL=0
EXEMPT_HISTORY="changelog.html"

check_file() {
  local file="$1"
  local base
  base="$(basename "$file")"

  # The changelog records what past releases shipped — and what positioning they
  # retired — so neither check applies to it.
  if [ "$base" = "$EXEMPT_HISTORY" ]; then
    return
  fi

  # Any project release string that is not the current one.
  local stale
  stale="$(grep -nE 'v0\.[0-9]+\.[0-9]+' "$file" | grep -vF "$SITE_VERSION" || true)"
  if [ -n "$stale" ]; then
    echo "FAIL: stale release string in $file (expected $SITE_VERSION)"
    echo "$stale"
    FAIL=1
  fi

  # Helm chart archives and chart-version references.
  local staleChart
  staleChart="$(grep -nE 'openshift-integration-operator-[0-9]+\.[0-9]+\.[0-9]+' "$file" \
    | grep -vF "openshift-integration-operator-$CHART_VERSION" || true)"
  if [ -n "$staleChart" ]; then
    echo "FAIL: stale chart version in $file (expected $CHART_VERSION)"
    echo "$staleChart"
    FAIL=1
  fi

  # Retired positioning.
  if grep -niE 'n8n' "$file" >/dev/null 2>&1; then
    echo "FAIL: n8n reference in $file"
    grep -niE 'n8n' "$file" || true
    FAIL=1
  fi
}

while IFS= read -r -d '' file; do
  check_file "$file"
done < <(find docs -name '*.html' -print0)

for extra in docs/demo-script.md README.md; do
  [ -f "$extra" ] && check_file "$extra"
done

# The Helm chart must match what the site advertises.
CHART_YAML="helm/openshift-integration-operator/Chart.yaml"
if [ -f "$CHART_YAML" ]; then
  chartVer="$(grep -oE '^version: [0-9]+\.[0-9]+\.[0-9]+' "$CHART_YAML" | awk '{print $2}' || true)"
  appVer="$(grep -oE '^appVersion: "[0-9]+\.[0-9]+\.[0-9]+"' "$CHART_YAML" | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' || true)"
  if [ "$chartVer" != "$CHART_VERSION" ]; then
    echo "FAIL: $CHART_YAML version is $chartVer, site advertises $CHART_VERSION"
    FAIL=1
  fi
  if [ "$appVer" != "${SITE_VERSION#v}" ]; then
    echo "FAIL: $CHART_YAML appVersion is $appVer, site advertises ${SITE_VERSION#v}"
    FAIL=1
  fi
fi

if [ "$FAIL" -ne 0 ]; then
  exit 1
fi

echo "Docs version check passed."
