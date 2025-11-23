/**
 * Plugin System
 * Extensible architecture for 3rd-party features
 */

import { EventEmitter } from '../event/event-emitter.js';
import { PoseVCore } from '../core/engine.js';

/**
 * Plugin interface
 * All plugins must implement this contract
 */
export interface PoseVPlugin {
  /** Unique plugin identifier */
  id: string;
  
  /** Semantic version */
  version: string;
  
  /** Optional dependencies */
  dependencies?: string[];
  
  /**
   * Install hook
   * Called when plugin is registered with engine
   * @throws {Error} If installation fails
   */
  install(context: PluginContext): void | Promise<void>;
  
  /**
   * Destroy hook (optional)
   * Called when plugin is uninstalled or engine is disposed
   */
  destroy?(): void | Promise<void>;
  
  /**
   * Optional lifecycle hooks for plugin integration
   */
  onBeforeFrame?: (data: FrameData) => FrameData;
  onStateChange?: (oldState: string, newState: string) => void;
}

/**
 * Data passed to frame render hook
 */
export interface FrameData {
  currentTime: number;
  duration: number;
  progress: number;
  pose: Record<string, unknown>;
}

/**
 * Context provided to plugins
 * Access to engine internals and event system
 */
export interface PluginContext {
  /** Reference to core engine (for accessing state, assets, etc.) */
  engine: PoseVCore;
  
  /** Event bus for subscribing to engine events */
  events: EventEmitter;
  
  /** Request data from plugin registry */
  getPlugin(pluginId: string): PoseVPlugin | undefined;
}

/**
 * Plugin Manager
 * Handles plugin lifecycle: registration, installation, destruction
 */
export class PluginManager {
  private plugins: Map<string, PoseVPlugin> = new Map();
  private context: PluginContext;
  private maxPlugins: number;

  constructor(
    engine: PoseVCore,
    events: EventEmitter,
    maxPlugins: number = 100
  ) {
    this.context = {
      engine,
      events,
      getPlugin: (id: string) => this.plugins.get(id),
    };
    this.maxPlugins = maxPlugins;
  }

  /**
   * Install a plugin
   * Validates dependencies and calls plugin install hook
   * @throws {Error} If installation fails or max plugins exceeded
   */
  async install(plugin: PoseVPlugin): Promise<void> {
    // Validate uniqueness
    if (this.plugins.has(plugin.id)) {
      throw new Error(`Plugin "${plugin.id}" is already installed`);
    }

    // Enforce plugin limit
    if (this.plugins.size >= this.maxPlugins) {
      throw new Error(
        `Cannot install plugin: max plugins (${this.maxPlugins}) reached`
      );
    }

    // Validate dependencies
    if (plugin.dependencies) {
      for (const depId of plugin.dependencies) {
        if (!this.plugins.has(depId)) {
          throw new Error(
            `Plugin "${plugin.id}" depends on "${depId}" which is not installed`
          );
        }
      }
    }

    // Register before calling install (plugins may reference each other)
    this.plugins.set(plugin.id, plugin);

    try {
      // Call install hook
      await plugin.install(this.context);

      // Emit event
      this.context.events.emit('pluginInstalled', {
        pluginId: plugin.id,
        version: plugin.version,
      });
    } catch (error) {
      // Rollback on failure
      this.plugins.delete(plugin.id);
      throw new Error(`Failed to install plugin "${plugin.id}": ${error}`);
    }
  }

  /**
   * Uninstall a plugin
   * Calls destroy hook and removes from registry
   */
  async uninstall(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      return;  // Silent fail if plugin not found
    }

    try {
      if (plugin.destroy) {
        await plugin.destroy();
      }
    } catch (error) {
      console.error(`Error destroying plugin "${pluginId}":`, error);
    }

    this.plugins.delete(pluginId);

    this.context.events.emit('pluginDestroyed', {
      pluginId,
    });
  }

  /**
   * Get installed plugin by ID
   */
  getPlugin(pluginId: string): PoseVPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  /**
   * Check if plugin is installed
   */
  hasPlugin(pluginId: string): boolean {
    return this.plugins.has(pluginId);
  }

  /**
   * Get all installed plugins
   */
  getPlugins(): PoseVPlugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Get plugin count
   */
  getPluginCount(): number {
    return this.plugins.size;
  }

  /**
   * Uninstall all plugins (used on engine disposal)
   */
  async destroyAll(): Promise<void> {
    const pluginIds = Array.from(this.plugins.keys());
    for (const pluginId of pluginIds) {
      await this.uninstall(pluginId);
    }
  }
}
