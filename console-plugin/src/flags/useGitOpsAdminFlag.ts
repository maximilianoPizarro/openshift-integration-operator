import { useEffect } from 'react';
import type { SetFeatureFlag } from '@openshift-console/dynamic-plugin-sdk';
import { canManageGitOpsSettings } from '../utils/accessReview';

export const useGitOpsAdminFlag = (setFeatureFlag: SetFeatureFlag) => {
  useEffect(() => {
    let cancelled = false;
    canManageGitOpsSettings().then((allowed) => {
      if (!cancelled) setFeatureFlag('INTEGRATION_GITOPS_ADMIN', allowed);
    });
    return () => { cancelled = true; };
  }, [setFeatureFlag]);
};

export default useGitOpsAdminFlag;
