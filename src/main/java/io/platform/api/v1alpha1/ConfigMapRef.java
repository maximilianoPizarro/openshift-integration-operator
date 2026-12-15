package io.platform.api.v1alpha1;

/**
 * Reference to a Kubernetes ConfigMap mounted into the IntegrationFlow worker.
 * Same modes as {@link SecretRef}: file mount via {@code mountPath}, or {@code envFrom}.
 */
public class ConfigMapRef {
    private String name;
    private String mountPath;
    private boolean envFrom;
    private String subPath;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getMountPath() { return mountPath; }
    public void setMountPath(String mountPath) { this.mountPath = mountPath; }

    public boolean isEnvFrom() { return envFrom; }
    public void setEnvFrom(boolean envFrom) { this.envFrom = envFrom; }

    public String getSubPath() { return subPath; }
    public void setSubPath(String subPath) { this.subPath = subPath; }
}
