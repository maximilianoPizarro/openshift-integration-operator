# Releasing OpenShift Integration Operator

This document outlines the standard release process for the OpenShift Integration Operator to ensure consistency across versions.

## Release Process

1. **Verify CI/CD Status**: Ensure all tests and GitHub Actions pass on the `main` branch.
2. **Update Version**: Update the version across all manifests, charts, and documentation.
   > **CRITICAL RULE**: The version badge in `README.md`, the installation command in the documentation, and the Quay image tags **must all be updated in the same commit** to prevent version drift. Source of truth for docs validation: `SITE_VERSION` / `SITE_CHART_VERSION` in `docs/assets/site.js` (`./scripts/validate-docs-versions.sh`).
3. **Generate Artifacts**: Build the OLM bundle, console-plugin, and operator images using the CI or local scripts.
4. **Create Tag**: Create a git tag for the new release version (e.g. `v0.9.1`) and push it. The Quay workflow uses the tag as `VERSION_TAG` so images are published as `:vX.Y.Z` (and `:latest`).
5. **Publish Images**: Confirmed when the `Build and push to Quay.io` workflow finishes for that tag.
6. **Publish Helm Chart**: The `helm-publish` job packages the chart (with PGP provenance when secrets are set) into `docs/` and updates `docs/index.yaml` on GitHub Pages.
7. **Create GitHub Release**: Create a new GitHub release detailing the changelog and linking to the new artifacts.
8. **OperatorHub Submission**: Open a PR to `k8s-operatorhub/community-operators` (and optionally `redhat-openshift-ecosystem/community-operators-prod`) with the new bundle under `operators/openshift-integration-operator/<version>/`.

## Helm chart signing (Artifact Hub "Signed" badge)

Artifact Hub marks a Helm package as **Signed** when:

1. `Chart.yaml` includes `artifacthub.io/signKey` (fingerprint + URL to the public key).
2. The chart repository publishes both `*.tgz` and `*.tgz.prov` (Helm provenance from `helm package --sign`).

This repository:

- Publishes the public key at [`docs/helm-sign-key.asc`](docs/helm-sign-key.asc) → `https://maximilianopizarro.github.io/openshift-integration-operator/helm-sign-key.asc`
- Stores the private key in Actions secrets: `HELM_GPG_PRIVATE_KEY`, `HELM_GPG_PASSPHRASE`, `HELM_GPG_FINGERPRINT`
- Signs during `helm-publish` in `.github/workflows/build-push-quay.yml`

### Verify a published chart

```bash
curl -fsSL https://maximilianopizarro.github.io/openshift-integration-operator/helm-sign-key.asc \
  | gpg --dearmor > /tmp/oio-pubring.gpg
helm repo add oio https://maximilianopizarro.github.io/openshift-integration-operator
helm repo update
helm pull oio/openshift-integration-operator --version 0.9.1 \
  --verify --keyring /tmp/oio-pubring.gpg
```

### Rotate the signing key

1. Generate a new RSA 4096 signing key (batch or `gpg --full-generate-key`).
2. Update GitHub secrets `HELM_GPG_*` and replace `docs/helm-sign-key.asc`.
3. Update `artifacthub.io/signKey.fingerprint` in `helm/openshift-integration-operator/Chart.yaml`.
4. Publish a new chart version so Artifact Hub re-indexes.

## OperatorHub / OpenShift Operator checklist

Before opening community-operators PRs:

- [ ] Tag `vX.Y.Z` built on Quay (`operator`, `integration-console-plugin`, `kaoto-bridge`, workers, `openshift-integration-operator-bundle`)
- [ ] `operator-sdk bundle validate ./bundle --select-optional name=operatorhub`
- [ ] CSV `spec.version` / directory name match (`operators/openshift-integration-operator/X.Y.Z/`)
- [ ] `containerImage` and related image refs use `:vX.Y.Z` (not only `:latest`)
- [ ] Helm chart on Pages signed; Artifact Hub security report catching up (~1h)
- [ ] Changelog + GitHub Release published
