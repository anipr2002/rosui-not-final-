// lib/panels/init.ts
// Panel registry initialization

import { panelRegistry } from "./registry";
import { scene3DPanelDefinition } from "./definitions/scene3d";
import { mapPanelDefinition } from "./definitions/map";
import { imagePanelDefinition } from "./definitions/image";
import { plotPanelDefinition } from "./definitions/plot";
import { tfTreePanelDefinition } from "./definitions/tfTree";
import { logsPanelDefinition } from "./definitions/logs";
import { diagnosticsPanelDefinition } from "./definitions/diagnostics";
import { lifecyclePanelDefinition } from "./definitions/lifecycle";
import { rqtGraphPanelDefinition } from "./definitions/rqtGraph";
import { gaugePanelDefinition } from "./definitions/gauge";

// Flag to prevent double initialization
let initialized = false;

/**
 * Initialize the panel registry with all available panel definitions.
 * Safe to call multiple times - will only initialize once.
 */
export function initializePanelRegistry(): void {
  if (initialized) {
    return;
  }

  // Register all panel types
  panelRegistry.register(scene3DPanelDefinition);
  panelRegistry.register(mapPanelDefinition);
  panelRegistry.register(imagePanelDefinition);
  panelRegistry.register(plotPanelDefinition);
  panelRegistry.register(tfTreePanelDefinition);
  panelRegistry.register(logsPanelDefinition);
  panelRegistry.register(diagnosticsPanelDefinition);
  panelRegistry.register(lifecyclePanelDefinition);
  panelRegistry.register(rqtGraphPanelDefinition);
  panelRegistry.register(gaugePanelDefinition);

  initialized = true;
}
