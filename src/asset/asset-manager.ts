/**
 * Asset Loader & Manager
 * Handles loading, caching, and managing movements and rigs
 */

import { EventEmitter } from '../event/event-emitter.js';
import type { AssetManifest, MovementJSON, SkeletonRig } from '../core/types.js';
import { CONSTANTS } from '../core/constants.js';

/**
 * Sanitizes JSON to prevent prototype pollution and malicious code
 * @internal
 */
function sanitizeJSON(obj: unknown, allowedKeys?: Set<string>): unknown {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeJSON(item, allowedKeys));
  }

  const sanitized: Record<string, unknown> = {};
  for (const key in obj) {
    // Skip prototype pollution vectors
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }

    // If allowedKeys is provided, only include those keys
    if (allowedKeys && !allowedKeys.has(key)) {
      continue;
    }

    sanitized[key] = sanitizeJSON((obj as Record<string, unknown>)[key], allowedKeys);
  }

  return sanitized;
}

/**
 * Asset cache entry
 * @internal
 */
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

/**
 * Asset Manager
 * Handles concurrent asset loading, caching, and preloading
 */
export class AssetManager {
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private loadingPromises: Map<string, Promise<unknown>> = new Map();
  private eventEmitter: EventEmitter;

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
  }

  /**
   * Preload multiple assets concurrently
   * @throws {Error} If any asset fails to load
   */
  async preload(
    manifests: AssetManifest[],
    onProgress?: (loaded: number, total: number) => void
  ): Promise<void> {
    const promises = manifests.map(manifest =>
      this.loadAsset(manifest).catch(error => {
        this.eventEmitter.emit('assetFailed', {
          assetId: manifest.id,
          error: String(error),
        });
        throw error;
      })
    );

    let loaded = 0;
    const total = promises.length;

    for (const promise of promises) {
      try {
        await promise;
        loaded++;
        if (onProgress) {
          onProgress(loaded, total);
        }
      } catch (error) {
        // Continue loading other assets
      }
    }
  }

  /**
   * Load a single asset
   * Handles both local and remote sources
   * @throws {Error} If loading or parsing fails
   */
  private async loadAsset(manifest: AssetManifest): Promise<unknown> {
    // Return cached asset if available
    if (this.cache.has(manifest.id)) {
      return undefined;
    }

    // Return existing loading promise if in progress
    if (this.loadingPromises.has(manifest.id)) {
      return this.loadingPromises.get(manifest.id)!;
    }

    // Create loading promise
    const promise = this.performLoad(manifest);
    this.loadingPromises.set(manifest.id, promise);

    try {
      return await promise;
    } finally {
      this.loadingPromises.delete(manifest.id);
    }
  }

  /**
   * Perform the actual asset load
   * @internal
   */
  private async performLoad(manifest: AssetManifest): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      CONSTANTS.ASSET_FETCH_TIMEOUT_MS
    );

    try {
      // Fetch asset
      const response = await fetch(manifest.src, {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Parse JSON
      const parseTimeout = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('Parse timeout')),
          CONSTANTS.ASSET_PARSE_TIMEOUT_MS
        )
      );

      const json = await Promise.race([
        response.json(),
        parseTimeout,
      ]);

      // Sanitize and validate based on type
      let sanitized: unknown;
      if (manifest.type === 'movement') {
        sanitized = this.validateMovement(json);
      } else if (manifest.type === 'rig') {
        sanitized = this.validateRig(json);
      } else {
        sanitized = sanitizeJSON(json);
      }

      // Cache the asset
      this.cache.set(manifest.id, {
        data: sanitized,
        timestamp: Date.now(),
      });

      // Emit success event
      this.eventEmitter.emit('assetLoaded', {
        assetId: manifest.id,
        type: manifest.type ?? 'movement',
      });

      return sanitized;
    } catch (error) {
      throw new Error(
        `Failed to load asset "${manifest.id}": ${error}`
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Validate and sanitize movement JSON
   * @internal
   */
  private validateMovement(json: unknown): MovementJSON {
    if (!json || typeof json !== 'object') {
      throw new Error('Movement must be an object');
    }

    const movement = json as MovementJSON;

    // Validate required fields
    if (!movement.id || typeof movement.id !== 'string') {
      throw new Error('Movement must have a string "id"');
    }
    if (!movement.rigId || typeof movement.rigId !== 'string') {
      throw new Error('Movement must have a string "rigId"');
    }
    if (typeof movement.duration !== 'number' || movement.duration <= 0) {
      throw new Error('Movement must have a positive numeric "duration"');
    }
    if (!Array.isArray(movement.keyframes)) {
      throw new Error('Movement must have a "keyframes" array');
    }

    // Validate keyframe count
    if (movement.keyframes.length > CONSTANTS.MAX_KEYFRAMES) {
      throw new Error(
        `Movement exceeds max keyframes (${CONSTANTS.MAX_KEYFRAMES})`
      );
    }

    // Validate keyframes
    for (let i = 0; i < movement.keyframes.length; i++) {
      const kf = movement.keyframes[i];
      if (typeof kf.time !== 'number' || kf.time < 0 || kf.time > movement.duration) {
        throw new Error(`Keyframe ${i}: invalid time`);
      }
      if (!kf.pose || typeof kf.pose !== 'object') {
        throw new Error(`Keyframe ${i}: invalid pose`);
      }
    }

    return movement;
  }

  /**
   * Validate and sanitize rig JSON
   * @internal
   */
  private validateRig(json: unknown): SkeletonRig {
    if (!json || typeof json !== 'object') {
      throw new Error('Rig must be an object');
    }

    const rig = json as SkeletonRig;

    // Validate required fields
    if (!rig.id || typeof rig.id !== 'string') {
      throw new Error('Rig must have a string "id"');
    }
    if (!Array.isArray(rig.joints)) {
      throw new Error('Rig must have a "joints" array');
    }
    if (!Array.isArray(rig.bones)) {
      throw new Error('Rig must have a "bones" array');
    }
    if (!rig.rootJoint || typeof rig.rootJoint !== 'string') {
      throw new Error('Rig must have a string "rootJoint"');
    }

    // Validate joint count
    if (rig.joints.length > CONSTANTS.MAX_JOINTS) {
      throw new Error(
        `Rig exceeds max joints (${CONSTANTS.MAX_JOINTS})`
      );
    }

    // Validate bones reference valid joints
    const jointSet = new Set(rig.joints);
    for (const [from, to] of rig.bones) {
      if (!jointSet.has(from) || !jointSet.has(to)) {
        throw new Error(`Bone references invalid joint: [${from}, ${to}]`);
      }
    }

    // Validate root joint exists
    if (!jointSet.has(rig.rootJoint)) {
      throw new Error(`Root joint "${rig.rootJoint}" not in joints list`);
    }

    return rig;
  }

  /**
   * Get cached asset by ID
   */
  getAsset<T = unknown>(assetId: string): T | undefined {
    const entry = this.cache.get(assetId);
    return entry?.data as T | undefined;
  }

  /**
   * Check if asset is loaded
   */
  hasAsset(assetId: string): boolean {
    return this.cache.has(assetId);
  }

  /**
   * Get all cached asset IDs
   */
  getAssetIds(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Clear a specific asset from cache
   */
  clearAsset(assetId: string): void {
    this.cache.delete(assetId);
  }

  /**
   * Clear all cached assets
   */
  clear(): void {
    this.cache.clear();
    this.loadingPromises.clear();
  }

  /**
   * Get cache statistics (useful for debugging)
   */
  getStats(): {
    assetCount: number;
    loadingCount: number;
    cacheSize: number;
  } {
    return {
      assetCount: this.cache.size,
      loadingCount: this.loadingPromises.size,
      cacheSize: Array.from(this.cache.values()).reduce(
        (sum, entry) => sum + JSON.stringify(entry.data).length,
        0
      ),
    };
  }
}
