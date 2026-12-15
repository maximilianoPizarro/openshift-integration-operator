# Security scan data

One JSON file per chart version, written by the `Security scan` workflow
(`.github/workflows/security-scan.yml`) and read by the "What changed between
releases" table on [security.html](../security.html).

Generate one with:

```bash
gh workflow run security-scan.yml -f version=0.9.0
```

Or locally, with `trivy` and `jq` on PATH:

```bash
scripts/generate-security-scan.sh 0.9.0
```

## Why these files exist

The security page can also read Artifact Hub's Trivy reports, but Artifact Hub
only retains a report for recent versions and currently publishes none for this
chart — `security_report_summary` is `null` for every version, and the
`/security-report` endpoint answers `200` with an empty body. Comparing two
releases needs a report for both, so the comparison only works from these
committed files.

## Format

```json
{
  "version": "0.9.0",
  "tag": "v0.9.0",
  "scannedAt": "2026-12-15T18:00:00Z",
  "images": {
    "camel-worker-core": [
      {
        "id": "CVE-2025-0001",
        "severity": "CRITICAL",
        "pkg": "openssl",
        "installed": "3.0.7",
        "fixed": "3.0.8"
      }
    ]
  }
}
```

A finding is keyed by CVE **and** package: the same CVE can affect two packages
in one image, and fixing it in one of them does not resolve the other. The
image keys must stay in sync with `IMAGE_CATALOG` in
[`docs/assets/security-report.js`](../assets/security-report.js) and with
`artifacthub.io/images` in `helm/openshift-integration-operator/Chart.yaml`.
