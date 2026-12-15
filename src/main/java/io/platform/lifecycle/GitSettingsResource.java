package io.platform.lifecycle;

import io.fabric8.kubernetes.api.model.ConfigMap;
import io.fabric8.kubernetes.api.model.ConfigMapBuilder;
import io.fabric8.kubernetes.api.model.Secret;
import io.fabric8.kubernetes.api.model.SecretBuilder;
import io.fabric8.kubernetes.client.KubernetesClient;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

/**
 * Read/update GitOps provider settings. Passwords are never returned.
 * Non-secret fields live in ConfigMap {@code integration-platform-git};
 * credentials in Secret {@code integration-git-basic-auth}.
 */
@Path("/api/platform/git-settings")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class GitSettingsResource {

    private static final Logger LOG = Logger.getLogger(GitSettingsResource.class);
    public static final String GIT_CONFIGMAP = "integration-platform-git";
    public static final String GIT_SECRET = "integration-git-basic-auth";

    @Inject
    KubernetesClient kubernetesClient;

    @Inject
    FlowAccessService flowAccessService;

    @ConfigProperty(name = "platform.namespace", defaultValue = "openshift-integration")
    String platformNamespace;

    @ConfigProperty(name = "git.provider", defaultValue = "auto")
    String gitProvider;

    @ConfigProperty(name = "git.url", defaultValue = "")
    Optional<String> gitUrl;

    @ConfigProperty(name = "git.org", defaultValue = "")
    Optional<String> gitOrg;

    @ConfigProperty(name = "git.username", defaultValue = "")
    Optional<String> gitUsername;

    @ConfigProperty(name = "git.password", defaultValue = "")
    Optional<String> gitPassword;

    @GET
    public Response get(@HeaderParam("Authorization") String authHeader) {
        String token = flowAccessService.requireToken(authHeader);
        flowAccessService.requireGitSettingsAccess(token, platformNamespace, "get");
        return currentSettings();
    }

    private Response currentSettings() {
        Map<String, String> cm = readConfigMap();
        Secret secret = kubernetesClient.secrets().inNamespace(platformNamespace).withName(GIT_SECRET).get();

        String provider = firstNonBlank(cm.get("GIT_PROVIDER"), gitProvider, "auto");
        String url = firstNonBlank(cm.get("GIT_URL"), gitUrl.orElse(""), "");
        String org = firstNonBlank(cm.get("GIT_ORG"), gitOrg.orElse(""), "");
        String username = firstNonBlank(decodeSecret(secret, "username"),
                decodeSecret(secret, "GIT_USERNAME"),
                gitUsername.orElse(""),
                "");

        boolean passwordConfigured = hasSecretKey(secret, "password")
                || hasSecretKey(secret, "GIT_PASSWORD")
                || gitPassword.filter(p -> !p.isBlank()).isPresent();

        var body = new LinkedHashMap<String, Object>();
        body.put("provider", provider);
        body.put("url", url);
        body.put("org", org);
        body.put("username", username);
        body.put("usernameConfigured", username != null && !username.isBlank());
        body.put("passwordConfigured", passwordConfigured);
        body.put("configMap", GIT_CONFIGMAP);
        body.put("secret", GIT_SECRET);
        body.put("note", "Restart or rollout the operator Deployment after saving so Quarkus reloads GIT_* env.");
        return Response.ok(body).build();
    }

    @PUT
    public Response put(@HeaderParam("Authorization") String authHeader, Map<String, Object> body) {
        String token = flowAccessService.requireToken(authHeader);
        flowAccessService.requireGitSettingsAccess(token, platformNamespace, "update");
        if (body == null) {
            return Response.status(400).entity(Map.of("error", "body required")).build();
        }

        String provider = stringVal(body.get("provider"), "auto");
        if (!provider.matches("auto|gitea|github|gitlab")) {
            return Response.status(400).entity(Map.of("error", "provider must be auto, gitea, github, or gitlab")).build();
        }
        String url = stringVal(body.get("url"), "");
        String org = stringVal(body.get("org"), "");
        String username = stringVal(body.get("username"), "");
        String password = stringVal(body.get("password"), "");
        boolean credentialsPresent = !username.isBlank() || !password.isBlank();
        if (credentialsPresent) {
            flowAccessService.requireGitSecretAccess(token, platformNamespace, "update");
        }

        // Never write blank values — empty envFrom overrides Quarkus defaults and crashes startup.
        String effectiveUrl = url.isBlank() ? "https://gitea.example.com" : url;
        String effectiveOrg = org.isBlank() ? "user1" : org;

        Map<String, String> data = new LinkedHashMap<>();
        data.put("GIT_PROVIDER", provider);
        data.put("GIT_URL", effectiveUrl);
        data.put("GIT_ORG", effectiveOrg);
        data.put("GITEA_URL", effectiveUrl);
        data.put("GITEA_ORG", effectiveOrg);
        data.put("GITHUB_URL", "github".equals(provider) && !url.isBlank() ? url : "https://api.github.com");
        data.put("GITLAB_URL", "gitlab".equals(provider) && !url.isBlank() ? url : "https://gitlab.com");

        upsertConfigMap(data);

        if (credentialsPresent) {
            upsertSecret(username, password);
        }

        LOG.infof("Updated GitOps settings (provider=%s url=%s org=%s) in namespace %s",
                provider, url, org, platformNamespace);

        // Best-effort: annotate operator deployment to trigger rollout when envFrom is present
        try {
            var dep = kubernetesClient.apps().deployments()
                    .inNamespace(platformNamespace)
                    .withName("openshift-integration-operator")
                    .get();
            if (dep != null) {
                kubernetesClient.apps().deployments()
                        .inNamespace(platformNamespace)
                        .withName("openshift-integration-operator")
                        .edit(d -> {
                            var meta = d.getSpec().getTemplate().getMetadata();
                            if (meta.getAnnotations() == null) {
                                meta.setAnnotations(new LinkedHashMap<>());
                            }
                            meta.getAnnotations()
                                    .put("platform.io/git-settings-updated", String.valueOf(System.currentTimeMillis()));
                            return d;
                        });
            }
        } catch (Exception e) {
            LOG.debugf("Could not annotate operator deployment for rollout: %s", e.getMessage());
        }

        return currentSettings();
    }

    /**
     * Cheap connectivity check — no credentials echoed.
     * Only probes the URL already stored in ConfigMap {@code integration-platform-git}
     * (or the operator default). Caller-supplied URLs are ignored to prevent SSRF.
     */
    @jakarta.ws.rs.POST
    @Path("/test")
    public Response testConnection(@HeaderParam("Authorization") String authHeader, Map<String, Object> body) {
        String token = flowAccessService.requireToken(authHeader);
        flowAccessService.requireGitSettingsAccess(token, platformNamespace, "get");
        Map<String, String> cm = readConfigMap();
        String url = firstNonBlank(cm.get("GIT_URL"), gitUrl.orElse(""), "");
        if (url.isBlank()) {
            return Response.status(400).entity(Map.of("ok", false, "error", "GIT_URL is not configured")).build();
        }
        try {
            var uri = java.net.URI.create(url);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
            if (!scheme.equals("https") && !scheme.equals("http")) {
                return Response.status(400).entity(Map.of("ok", false, "error", "GIT_URL must be http(s)")).build();
            }
            var client = java.net.http.HttpClient.newBuilder()
                    .followRedirects(java.net.http.HttpClient.Redirect.NEVER)
                    .connectTimeout(java.time.Duration.ofSeconds(5))
                    .build();
            var req = java.net.http.HttpRequest.newBuilder(uri)
                    .timeout(java.time.Duration.ofSeconds(8))
                    .method("HEAD", java.net.http.HttpRequest.BodyPublishers.noBody())
                    .build();
            var resp = client.send(req, java.net.http.HttpResponse.BodyHandlers.discarding());
            int code = resp.statusCode();
            boolean ok = code > 0 && code < 500;
            // Do not echo statusCode/url details that aid probing; callers only need ok.
            return Response.ok(Map.of("ok", ok)).build();
        } catch (Exception e) {
            return Response.ok(Map.of(
                    "ok", false,
                    "error", "connection failed"
            )).build();
        }
    }

    private Map<String, String> readConfigMap() {
        ConfigMap cm = kubernetesClient.configMaps().inNamespace(platformNamespace).withName(GIT_CONFIGMAP).get();
        if (cm == null || cm.getData() == null) {
            return Map.of();
        }
        return cm.getData();
    }

    private void upsertConfigMap(Map<String, String> data) {
        ConfigMap existing = kubernetesClient.configMaps().inNamespace(platformNamespace).withName(GIT_CONFIGMAP).get();
        ConfigMap desired = new ConfigMapBuilder()
                .withNewMetadata()
                    .withName(GIT_CONFIGMAP)
                    .withNamespace(platformNamespace)
                    .addToLabels("app.kubernetes.io/part-of", "openshift-integration-operator")
                    .addToLabels("app.kubernetes.io/managed-by", "openshift-integration-operator")
                .endMetadata()
                .withData(data)
                .build();
        if (existing == null) {
            kubernetesClient.configMaps().inNamespace(platformNamespace).resource(desired).create();
        } else {
            desired.getMetadata().setResourceVersion(existing.getMetadata().getResourceVersion());
            kubernetesClient.configMaps().inNamespace(platformNamespace).resource(desired).update();
        }
    }

    private void upsertSecret(String username, String password) {
        Secret existing = kubernetesClient.secrets().inNamespace(platformNamespace).withName(GIT_SECRET).get();
        Map<String, String> stringData = new LinkedHashMap<>();
        if (existing != null && existing.getData() != null) {
            existing.getData().forEach((k, v) -> stringData.put(k, decodeB64(v)));
        }
        if (username != null && !username.isBlank()) {
            stringData.put("username", username);
            stringData.put("GIT_USERNAME", username);
            stringData.put("GITEA_USERNAME", username);
        }
        if (password != null && !password.isBlank()) {
            stringData.put("password", password);
            stringData.put("GIT_PASSWORD", password);
            stringData.put("GITEA_PASSWORD", password);
            stringData.put("GITHUB_TOKEN", password);
            stringData.put("GITLAB_TOKEN", password);
        }
        Secret desired = new SecretBuilder()
                .withNewMetadata()
                    .withName(GIT_SECRET)
                    .withNamespace(platformNamespace)
                    .addToLabels("app.kubernetes.io/part-of", "openshift-integration-operator")
                    .addToLabels("app.kubernetes.io/managed-by", "openshift-integration-operator")
                .endMetadata()
                .withType("Opaque")
                .withStringData(stringData)
                .build();
        if (existing == null) {
            kubernetesClient.secrets().inNamespace(platformNamespace).resource(desired).create();
        } else {
            desired.getMetadata().setResourceVersion(existing.getMetadata().getResourceVersion());
            kubernetesClient.secrets().inNamespace(platformNamespace).resource(desired).update();
        }
    }

    private static boolean hasSecretKey(Secret secret, String key) {
        if (secret == null || secret.getData() == null) return false;
        String v = secret.getData().get(key);
        return v != null && !v.isBlank();
    }

    private static String decodeSecret(Secret secret, String key) {
        if (secret == null || secret.getData() == null) return "";
        return decodeB64(secret.getData().get(key));
    }

    private static String decodeB64(String value) {
        if (value == null || value.isBlank()) return "";
        try {
            return new String(Base64.getDecoder().decode(value), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            return value;
        }
    }

    private static String stringVal(Object o, String fallback) {
        if (o == null) return fallback;
        String s = String.valueOf(o).trim();
        return s.isEmpty() ? fallback : s;
    }

    private static String firstNonBlank(String... values) {
        if (values == null) return "";
        for (String v : values) {
            if (v != null && !v.isBlank()) return v;
        }
        return "";
    }
}
