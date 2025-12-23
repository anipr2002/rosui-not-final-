// lib/panels/registry.ts
// Central registry for all panel types

import type { PanelDefinition } from "./types";

/**
 * Registry for managing available panel types.
 * Panels must be registered before they can be used in dashboards.
 */
class PanelRegistry {
  private panels: Map<string, PanelDefinition> = new Map();

  /**
   * Register a new panel type
   */
  register<T>(definition: PanelDefinition<T>): void {
    if (this.panels.has(definition.type)) {
      console.warn(`Panel type "${definition.type}" already registered`);
    }
    this.panels.set(definition.type, definition as PanelDefinition);
  }

  /**
   * Get a panel definition by type
   */
  get(type: string): PanelDefinition | undefined {
    return this.panels.get(type);
  }

  /**
   * Get all registered panel definitions
   */
  getAll(): PanelDefinition[] {
    return Array.from(this.panels.values());
  }

  /**
   * Get all registered panel type strings
   */
  getTypes(): string[] {
    return Array.from(this.panels.keys());
  }

  /**
   * Check if a panel type is registered
   */
  has(type: string): boolean {
    return this.panels.has(type);
  }

  /**
   * Get count of registered panels
   */
  count(): number {
    return this.panels.size;
  }
}

// Singleton instance
export const panelRegistry = new PanelRegistry();
