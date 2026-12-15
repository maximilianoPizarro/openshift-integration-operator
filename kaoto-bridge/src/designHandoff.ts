export const KAOTO_BRIDGE_DESIGN_KEY = 'kaoto-bridge-design';

export function readInitialDesign(search: string = window.location.search): string {
  try {
    const fromStore = sessionStorage.getItem(KAOTO_BRIDGE_DESIGN_KEY);
    if (fromStore != null) {
      sessionStorage.removeItem(KAOTO_BRIDGE_DESIGN_KEY);
      if (fromStore.length > 0) return fromStore;
    }
  } catch {
    /* private mode */
  }
  const params = new URLSearchParams(search);
  const q = params.get('design');
  if (q) {
    try {
      return decodeURIComponent(q);
    } catch {
      return q;
    }
  }
  return '';
}

export function writeDesignForNewTab(design: string): void {
  sessionStorage.setItem(KAOTO_BRIDGE_DESIGN_KEY, design || '');
}
