import * as React from 'react';
import { Button } from '@patternfly/react-core';

export interface KaotoCanvasEmbedProps {
  flowName: string;
  design: string;
  kaotoUrl: string;
  onDesignChange: (design: string) => void;
  height?: string | number;
}

const MSG_LOAD = 'kaoto-load-design';
const MSG_REQUEST_SAVE = 'kaoto-request-save';
const MSG_UPDATE = 'kaoto-design-update';
const MSG_READY = 'kaoto-bridge-ready';
const MSG_OPEN_NEW_TAB = 'kaoto-open-new-tab';

function resolveBridgeOrigin(kaotoUrl: string): string | null {
  try {
    return new URL(kaotoUrl, window.location.origin).origin;
  } catch {
    return null;
  }
}

/**
 * Embeds the Kaoto bridge (or full Kaoto app) via iframe and syncs YAML with postMessage.
 * Bridge protocol: kaoto-bridge-ready, kaoto-load-design, kaoto-request-save, kaoto-design-update, kaoto-open-new-tab.
 * Messages are accepted only from the iframe contentWindow and the bridge origin.
 */
const KaotoCanvasEmbed: React.FC<KaotoCanvasEmbedProps> = ({
  flowName,
  design,
  kaotoUrl,
  onDesignChange,
  height = '100%',
}) => {
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  const [bridgeReady, setBridgeReady] = React.useState(false);
  const [lastApplied, setLastApplied] = React.useState('');
  const [status, setStatus] = React.useState<string | null>(null);
  const designRef = React.useRef(design);
  designRef.current = design;
  /** Skip the next external→iframe push: design change came from the bridge (live typing). */
  const skipEchoLoadRef = React.useRef(false);
  /** Block auto MSG_LOAD while the user is typing in the Kaoto form (ms epoch). */
  const liveEditUntilRef = React.useRef(0);
  const bridgeOrigin = React.useMemo(() => resolveBridgeOrigin(kaotoUrl), [kaotoUrl]);

  const postToBridge = React.useCallback(
    (data: Record<string, unknown>) => {
      const win = iframeRef.current?.contentWindow;
      if (!win || !bridgeOrigin) return;
      win.postMessage(data, bridgeOrigin);
    },
    [bridgeOrigin],
  );

  const pushDesign = React.useCallback(() => {
    const yaml = designRef.current || '';
    skipEchoLoadRef.current = false;
    postToBridge({ type: MSG_LOAD, design: yaml, flowName });
    setLastApplied(yaml);
    setStatus(yaml ? 'Route loaded into Kaoto' : 'Sent empty design (Kaoto shows default timer)');
  }, [flowName, postToBridge]);

  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (!bridgeOrigin || event.origin !== bridgeOrigin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === MSG_READY) {
        setBridgeReady(true);
        setStatus('Kaoto bridge ready');
        // Load current CR design as soon as the bridge is up
        postToBridge({ type: MSG_LOAD, design: designRef.current || '', flowName });
        setLastApplied(designRef.current || '');
        return;
      }
      if (data.type === MSG_UPDATE && typeof data.design === 'string') {
        // Live form edits must not bounce back as MSG_LOAD — that remounts the
        // canvas and closes the property form (e.g. when pressing any key).
        skipEchoLoadRef.current = true;
        if (data.live) {
          liveEditUntilRef.current = Date.now() + 2000;
        }
        onDesignChange(data.design);
        setLastApplied(data.design);
        if (!data.live) {
          setStatus('Design applied from Kaoto');
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [flowName, onDesignChange, postToBridge, bridgeOrigin]);

  // When parent design changes externally (e.g. YAML tab / template) and differs from last push
  React.useEffect(() => {
    if (!bridgeReady) return;
    if (design === lastApplied) return;
    if (skipEchoLoadRef.current) {
      skipEchoLoadRef.current = false;
      return;
    }
    if (Date.now() < liveEditUntilRef.current) {
      // Still in a live-edit window from Kaoto form keystrokes — keep lastApplied
      // in sync so we do not queue a MSG_LOAD when the window expires.
      setLastApplied(design);
      return;
    }
    // Debounce: only auto-push if bridge idle and design came from outside live edits
    const t = window.setTimeout(() => {
      if (design !== lastApplied && !skipEchoLoadRef.current && Date.now() >= liveEditUntilRef.current) {
        postToBridge({ type: MSG_LOAD, design: design || '', flowName });
        setLastApplied(design || '');
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [design, lastApplied, bridgeReady, flowName, postToBridge]);

  const requestSave = () => {
    postToBridge({ type: MSG_REQUEST_SAVE, flowName, requestId: String(Date.now()) });
    setStatus('Requested latest design from Kaoto…');
  };

  const iframeSrc = React.useMemo(() => {
    // bridgeRev busts cached index.html after redeploys (form-close / UX fixes).
    const bridgeRev = '20261215c';
    try {
      const url = new URL(kaotoUrl, window.location.origin);
      url.searchParams.set('flow', flowName);
      url.searchParams.set('parentOrigin', window.location.origin);
      url.searchParams.set('bridgeRev', bridgeRev);
      return url.toString();
    } catch {
      const sep = kaotoUrl.includes('?') ? '&' : '?';
      return `${kaotoUrl}${sep}flow=${encodeURIComponent(flowName)}&parentOrigin=${encodeURIComponent(window.location.origin)}&bridgeRev=${bridgeRev}`;
    }
  }, [kaotoUrl, flowName]);

  const openInNewTab = () => {
    // Storage must be written on the bridge origin. The iframe opens the tab
    // without noopener so Chromium can clone that sessionStorage.
    const win = iframeRef.current?.contentWindow;
    if (!win || !bridgeOrigin) return;
    win.postMessage(
      {
        type: MSG_OPEN_NEW_TAB,
        design: designRef.current || '',
        flowName,
      },
      { targetOrigin: bridgeOrigin, includeUserActivation: true } as WindowPostMessageOptions,
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height, minHeight: 0, flex: 1 }}>
      <div
        style={{
          padding: '6px 10px',
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
          flexWrap: 'wrap',
          borderBottom: '1px solid var(--integration-border)',
          backgroundColor: 'var(--integration-bg-dark)',
        }}
      >
        <span style={{ fontSize: '12px', color: 'var(--integration-text-subtle)' }}>
          Kaoto Designer — <strong>{flowName}</strong>
          {bridgeReady ? ' · bridge connected' : ' · connecting…'}
        </span>
        <Button variant="secondary" onClick={pushDesign} style={{ fontSize: 'var(--integration-font-size-xs)' }}>
          Reload route into Kaoto
        </Button>
        <Button variant="primary" onClick={requestSave} style={{ fontSize: 'var(--integration-font-size-xs)' }}>
          Apply from Kaoto
        </Button>
        <Button
          variant="link"
          onClick={openInNewTab}
          style={{ fontSize: '12px', marginLeft: 'auto' }}
        >
          Open in new tab ↗
        </Button>
      </div>
      {status && (
        <div style={{ fontSize: 'var(--integration-font-size-xs)', padding: '4px 10px', color: 'var(--integration-text-subtle)' }}>
          {status}
        </div>
      )}
      <iframe
        ref={iframeRef}
        src={iframeSrc}
        title={`Kaoto Designer - ${flowName}`}
        style={{
          flex: 1,
          border: 'none',
          minWidth: 0,
          minHeight: 480,
          width: '100%',
          height: '100%',
        }}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"
        onLoad={() => {
          // MSG_READY handler already loads the design. Avoid a second MSG_LOAD
          // here — it races with form edits and remounts the canvas.
        }}
      />
    </div>
  );
};

export default KaotoCanvasEmbed;
export { KaotoCanvasEmbed };
