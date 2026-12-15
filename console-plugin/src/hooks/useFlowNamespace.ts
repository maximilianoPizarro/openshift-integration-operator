import { useActiveNamespace } from '@openshift-console/dynamic-plugin-sdk';

/** OpenShift Console value when the project picker is "All projects". */
const ALL_NAMESPACES_KEY = '#ALL_NS#';

/**
 * Active OpenShift project for flow CRUD.
 * Empty when no project is selected or "All projects" is active —
 * callers should still expose an editable namespace on create.
 */
export function useFlowNamespace(): string {
  const [activeNamespace] = useActiveNamespace();
  if (!activeNamespace || activeNamespace === ALL_NAMESPACES_KEY) {
    return '';
  }
  return activeNamespace;
}
