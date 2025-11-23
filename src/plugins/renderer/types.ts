/**
 * Renderer Plugin System
 * Abstract interfaces for rendering engines
 */

import type { Pose } from '../../movement/types.js';
import type { SkeletonRig } from '../../rig/types.js';
import type { PoseVPlugin } from '../../plugin/plugin-manager.js';

/**
 * Rendered bone segment (visual representation)
 */
export interface BoneSegment {
  id: string;                    // Unique identifier
  fromJoint: string;             // Start joint ID
  toJoint: string;               // End joint ID
  fromPos: [number, number];     // Screen coordinates
  toPos: [number, number];       // Screen coordinates
  length: number;                // Pixel length
  angle: number;                 // Rotation in radians
  isDirty: boolean;              // Needs redraw
  highlighted: boolean;          // Muscle highlight active
}

/**
 * Rendered joint marker (visual representation)
 */
export interface JointMarker {
  id: string;                    // Joint ID
  pos: [number, number];         // Screen coordinates
  radius: number;                // Pixel radius
  isDirty: boolean;              // Needs redraw
  highlighted: boolean;          // Highlight active
}

/**
 * Muscle group definition (for highlighting)
 */
export interface MuscleGroup {
  id: string;                    // Muscle ID (e.g., 'biceps_r')
  name: string;                  // Display name
  bones: string[];               // Affected bone IDs
  color?: string;                // Override highlight color
}

/**
 * Rendering context and configuration
 */
export interface RenderConfig {
  canvasWidth: number;           // Canvas width (logical pixels)
  canvasHeight: number;          // Canvas height (logical pixels)
  dpiScale: number;              // High-DPI scale (1, 2, 3, etc.)
  backgroundColor: string;       // Canvas background color
  boneColor: string;             // Default bone color
  boneWidth: number;             // Bone stroke width
  jointRadius: number;           // Joint circle radius
  jointColor: string;            // Joint circle color
  muscleHighlightColor: string;  // Muscle highlight color
  muscleHighlightAlpha: number;  // Highlight transparency (0-1)
  originX: number;               // World origin X (screen pixels)
  originY: number;               // World origin Y (screen pixels)
  scale: number;                 // World units to screen pixels
}

/**
 * Base renderer interface for all rendering plugins
 */
export interface Renderer extends PoseVPlugin {
  /**
   * Update canvas size (handles DPI scaling)
   */
  setSize(width: number, height: number): void;

  /**
   * Update rendering configuration
   */
  setConfig(config: Partial<RenderConfig>): void;

  /**
   * Apply pose to renderer (update bone/joint positions)
   */
  updateFromPose(pose: Pose, rig: SkeletonRig): void;

  /**
   * Render current frame to canvas
   */
  render(): void;

  /**
   * Highlight muscle group during animation
   */
  highlightMuscle(muscleId: string, color?: string): void;

  /**
   * Clear all muscle highlights
   */
  clearHighlights(): void;

  /**
   * Get list of available muscle groups
   */
  getMuscleGroups(): MuscleGroup[];

  /**
   * Clear render targets (optional deep clean)
   */
  clear(): void;

  /**
   * Dispose resources
   */
  dispose(): void;
}

/**
 * Object pool for efficient allocation/reallocation
 */
export interface ObjectPool<T> {
  acquire(): T;
  release(item: T): void;
  clear(): void;
  size(): number;
}
