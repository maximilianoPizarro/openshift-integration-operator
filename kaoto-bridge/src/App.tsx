import { useCallback, useEffect, useRef, useState } from 'react';
import { SuggestionRegistryProvider } from '@kaoto/forms';
import { InteractiveRouteVisualization } from './InteractiveRouteVisualization';

const MSG_LOAD = 'kaoto-load-design';
const MSG_REQUEST_SAVE = 'kaoto-request-save';
const MSG_UPDATE = 'kaoto-design-update';
const MSG_READY = 'kaoto-bridge-ready';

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
  const params = new URLSearchParams(window.location.search);
  const initial = params.get('design') ? decodeURIComponent(params.get('design')!) : '';
  const [code, setCode] = useState(initial);
  const codeRef = useRef(code);
  codeRef.current = code;

  const postToParent = useCallback((data: Record<string, unknown>) => {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(data, '*');
    }
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === MSG_LOAD && typeof data.design === 'string') {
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
      }
    };
    window.addEventListener('message', onMessage);
    postToParent({ type: MSG_READY });
    return () => window.removeEventListener('message', onMessage);
  }, [postToParent]);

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
