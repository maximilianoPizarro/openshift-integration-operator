import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SuggestionRegistryProvider } from '@kaoto/forms';
import { readInitialDesign, writeDesignForNewTab } from './designHandoff';
import { InteractiveRouteVisualization } from './InteractiveRouteVisualization';

const MSG_LOAD = 'kaoto-load-design';
const MSG_REQUEST_SAVE = 'kaoto-request-save';
const MSG_UPDATE = 'kaoto-design-update';
const MSG_READY = 'kaoto-bridge-ready';
const MSG_OPEN_NEW_TAB = 'kaoto-open-new-tab';

function readDesignAndDetachOpener(): string {
  const design = readInitialDesign();
  // Popup was opened without noopener so sessionStorage could be cloned.
  try {
    window.opener = null;
  } catch {
    /* ignore */
  }
  return design;
}

/** Expected console parent origin from ?parentOrigin= (set by KaotoCanvasEmbed). */
function readParentOrigin(): string | null {
  try {
    const raw = new URLSearchParams(window.location.search).get('parentOrigin');
    if (!raw) return null;
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

const FALLBACK_ROUTE = `- route:
    from:
      uri: timer:tick
      parameters:
        period: 5000
      steps:
        - log:
            message: hello
`;

function catalogUrl(): string {
  return new URL('./camel-catalog/index.json', window.location.href).toString();
}

export function App() {
  const [code, setCode] = useState(readDesignAndDetachOpener);
  const codeRef = useRef(code);
  codeRef.current = code;
  const parentOrigin = useMemo(() => readParentOrigin(), []);

  const postToParent = useCallback(
    (data: Record<string, unknown>) => {
      if (!window.parent || window.parent === window) return;
      // Require an explicit parent origin — never broadcast to '*'.
      if (!parentOrigin) return;
      window.parent.postMessage(data, parentOrigin);
    },
    [parentOrigin],
  );

  const isTrustedParent = useCallback(
    (event: MessageEvent) => {
      if (parentOrigin) {
        return event.origin === parentOrigin;
      }
      // Standalone / new-tab without embed: only same-origin messages.
      return event.origin === window.location.origin;
    },
    [parentOrigin],
  );

  useEffect(() => {
    // Stop Backspace from navigating the parent console when focus is not in an editable control.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Backspace') return;
      const t = e.target as HTMLElement | null;
      if (!t) return;
      const tag = t.tagName;
      const editable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        t.isContentEditable ||
        !!t.closest('[contenteditable="true"]');
      if (!editable) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isTrustedParent(event)) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === MSG_LOAD && typeof data.design === 'string') {
        // Ignore echo / no-op loads — setCode with the same YAML is fine, but a
        // whitespace-normalized sibling would still remount the canvas form.
        if (data.design === codeRef.current) {
          return;
        }
        setCode(data.design);
        return;
      }
      if (data.type === MSG_REQUEST_SAVE) {
        postToParent({
          type: MSG_UPDATE,
          design: codeRef.current,
          flowName: data.flowName,
          requestId: data.requestId,
        });
        return;
      }
      if (data.type === MSG_OPEN_NEW_TAB) {
        const design = typeof data.design === 'string' ? data.design : codeRef.current;
        try {
          writeDesignForNewTab(design);
        } catch {
          /* private mode */
        }
        const url = new URL(window.location.href);
        if (typeof data.flowName === 'string' && data.flowName) {
          url.searchParams.set('flow', data.flowName);
        }
        // No noopener: Chromium clones this origin's sessionStorage into the new tab.
        window.open(url.toString(), '_blank');
      }
    };
    window.addEventListener('message', onMessage);
    postToParent({ type: MSG_READY });
    return () => window.removeEventListener('message', onMessage);
  }, [postToParent, isTrustedParent]);

  const onCodeChange = useCallback(
    (next: string) => {
      setCode(next);
      postToParent({ type: MSG_UPDATE, design: next, live: true });
    },
    [postToParent],
  );

  return (
    <div className="kaoto-bridge-root" data-theme-setting="dark">
      {/* Required by CanvasForm SuggestionRegistrar — RouteVisualization omits KaotoBridge wrappers */}
      <SuggestionRegistryProvider>
        <InteractiveRouteVisualization
          catalogUrl={catalogUrl()}
          runtimeCatalogName="Camel Main 4.23.0"
          testingCatalogName="citrus"
          code={code || FALLBACK_ROUTE}
          codeChange={onCodeChange}
          className="kaoto-bridge-viz"
        />
      </SuggestionRegistryProvider>
    </div>
  );
}
