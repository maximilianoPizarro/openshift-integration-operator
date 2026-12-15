#!/usr/bin/env bash
#
# Fail if the console plugin references a PatternFly token namespace that
# OpenShift Console 4.22 does not ship.
#
# Console 4.22 serves PatternFly 6 only. `--pf-global--*` (PatternFly 4) and
# `--pf-v5-global--*` / `.pf-v5-c-*` (PatternFly 5) were removed. A `var()` with
# no definition does not error -- it silently resolves to its hardcoded
# fallback, so the affected colour freezes at one theme and the regression is
# invisible in light mode. This check is the cheap way to catch that.
#
# PatternFly 6 tokens (`--pf-t--global--*`) must only be named in tokens.css;
# components reference the `--integration-*` aliases so a PatternFly bump stays
# a one-file change.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$REPO_ROOT/console-plugin/src"
TOKENS="theme/tokens.css"

if [ ! -d "$SRC" ]; then
  echo "error: $SRC not found" >&2
  exit 1
fi

status=0

report() {
  # $1 = human description, $2 = grep -E pattern, $3... = extra grep args
  local desc="$1" pattern="$2"
  shift 2
  local hits
  hits="$(grep -rnE "$pattern" "$SRC" "$@" || true)"
  if [ -n "$hits" ]; then
    echo "FAIL: $desc"
    echo "$hits" | sed "s|^$SRC/|  console-plugin/src/|"
    echo
    status=1
  fi
}

# Dead namespaces. The `var(` / `.`-anchors keep the explanatory comments in
# tokens.css and flow-designer.css from matching.
report "PatternFly 4 tokens (--pf-global--*) do not exist in Console 4.22" \
  'var\(--pf-global--'

report "PatternFly 5 tokens (--pf-v5-global--*) do not exist in Console 4.22" \
  'var\(--pf-v5-global--'

report "PatternFly 5 component classes (.pf-v5-c-*) do not exist in Console 4.22" \
  '[^-a-zA-Z0-9]pf-v5-c-'

# Layering rule: PatternFly 6 tokens belong in tokens.css only.
report "PatternFly 6 tokens must only be referenced from $TOKENS" \
  'var\(--pf-t--global--' --exclude="tokens.css"

if [ "$status" -eq 0 ]; then
  echo "PatternFly token check passed: no dead PatternFly 4/5 references, PatternFly 6 tokens confined to $TOKENS."
fi

exit "$status"
