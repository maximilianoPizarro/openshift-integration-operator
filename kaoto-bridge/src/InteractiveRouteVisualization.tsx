import { useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { VisualizationProvider } from '@patternfly/react-topology';
import { DesignerVisualization } from '@kaoto/kaoto/lib/components/Visualization';
import { ControllerService } from '@kaoto/kaoto/lib/components/Visualization/Canvas/controller.service';
import { CatalogLoaderProvider } from '@kaoto/kaoto/lib/dynamic-catalog/catalog.provider';
import { CatalogTilesProvider } from '@kaoto/kaoto/lib/dynamic-catalog/catalog-tiles.provider';
import { CatalogModalProvider } from '@kaoto/kaoto/lib/dynamic-catalog/catalog-modal.provider';
import { ActionConfirmationModalContextProvider } from '@kaoto/kaoto/lib/providers/action-confirmation-modal.provider';
import {
  EntitiesContext,
  EntitiesProvider,
  KaotoResourceProvider,
  ReloadProvider,
  RuntimeProvider,
  SchemasLoaderProvider,
  VisibleFlowsContext,
  VisibleFlowsProvider,
} from '@kaoto/kaoto/lib/providers';
import { EventNotifier } from '@kaoto/kaoto/lib/utils';

function VisibleFlowsVisualization({ className = '' }: { className?: string }) {
  const visibleFlows = useContext(VisibleFlowsContext);
  const entitiesContext = useContext(EntitiesContext);
  const visualEntities = entitiesContext?.visualEntities ?? [];
  const visualFlowsApi = visibleFlows?.visualFlowsApi;
  // `showFlows()` dispatches an action that returns a new `visibleFlows`
  // reference, so depending on `visibleFlows` here would re-run this effect
  // indefinitely. We only need to reveal the flows once per api instance.
  useEffect(() => {
    visualFlowsApi?.showFlows();
  }, [visualFlowsApi]);
  return <DesignerVisualization className={`canvas-page ${className}`} entities={visualEntities} />;
}

function Viz({
  catalogUrl,
  runtimeCatalogName,
  testingCatalogName,
  className = '',
}: {
  catalogUrl: string;
  runtimeCatalogName: string;
  testingCatalogName?: string;
  className?: string;
}) {
  const controller = useMemo(() => ControllerService.createController(), []);
  return (
    <ReloadProvider>
      <KaotoResourceProvider>
        <RuntimeProvider
          catalogUrl={catalogUrl}
          runtimeCatalogName={runtimeCatalogName}
          testingCatalogName={testingCatalogName as string}
        >
          <SchemasLoaderProvider>
            <CatalogLoaderProvider>
              <CatalogTilesProvider>
                <EntitiesProvider>
                  <VisualizationProvider controller={controller}>
                    <VisibleFlowsProvider>
                      <CatalogModalProvider>
                        <ActionConfirmationModalContextProvider>
                          <VisibleFlowsVisualization className={className} />
                        </ActionConfirmationModalContextProvider>
                      </CatalogModalProvider>
                    </VisibleFlowsProvider>
                  </VisualizationProvider>
                </EntitiesProvider>
              </CatalogTilesProvider>
            </CatalogLoaderProvider>
          </SchemasLoaderProvider>
        </RuntimeProvider>
      </KaotoResourceProvider>
    </ReloadProvider>
  );
}

export type InteractiveRouteVisualizationProps = {
  catalogUrl: string;
  runtimeCatalogName: string;
  testingCatalogName?: string;
  code: string;
  codeChange: (code: string) => void;
  className?: string;
};

export function InteractiveRouteVisualization({
  catalogUrl,
  runtimeCatalogName,
  testingCatalogName,
  code,
  codeChange,
  className,
}: InteractiveRouteVisualizationProps) {
  const eventNotifier = EventNotifier.getInstance();
  // Form edits emit entities:updated → parent setState → same YAML comes back as
  // `code`. Re-emitting code:updated recreates CamelResource and closes the form.
  const lastLocalCodeRef = useRef<string | null>(null);
  const suppressCodeUpdatedRef = useRef(false);

  useLayoutEffect(() => {
    return eventNotifier.subscribe('entities:updated', (nextCode) => {
      suppressCodeUpdatedRef.current = true;
      lastLocalCodeRef.current = nextCode;
      codeChange(nextCode);
    });
  }, [eventNotifier, codeChange]);

  useEffect(() => {
    const isEcho =
      suppressCodeUpdatedRef.current ||
      (lastLocalCodeRef.current !== null && code === lastLocalCodeRef.current);
    suppressCodeUpdatedRef.current = false;
    lastLocalCodeRef.current = code;
    if (isEcho) {
      return;
    }
    eventNotifier.next('code:updated', { code });
  }, [code, eventNotifier]);

  return (
    <Viz
      catalogUrl={catalogUrl}
      runtimeCatalogName={runtimeCatalogName}
      testingCatalogName={testingCatalogName}
      className={className}
    />
  );
}
