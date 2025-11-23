/**
 * Core Type Definitions for PoseV Engine
 * Defines the public API surface and all major interfaces
 */

/**
 * Engine state enumeration following strict FSM pattern
 * Controls valid transitions and prevents race conditions
 */
export enum EngineState {
  IDLE = 'idle',           // Initial state
  LOADING = 'loading',     // Fetching/Parsing assets
  READY = 'ready',         // Data loaded, ready to play
  PLAYING = 'playing',     // Animation loop active
  PAUSED = 'paused',       // Animation loop frozen
  ERROR = 'error',         // Critical failure state
  DISPOSED = 'disposed'    // Instance destroyed, no recovery
}

/**
 * 3D Vector representation for joint positions
 * Lightweight structure for animation data
 */
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Single keyframe in a movement sequence
 * Defines pose at a specific time point
 */
export interface Keyframe {
  time: number;                          // Milliseconds from start
  pose: Record<string, Vector3>;          // Joint ID → position
}

/**
 * Complete movement data structure
 * Combines rig reference with keyframe sequence
 */
export interface MovementJSON {
  id: string;
  rigId: string;                          // Must match loaded rig ID
  duration: number;                       // Total duration in ms
  keyframes: Keyframe[];
  metadata?: {
    name?: string;
    description?: string;
    tags?: string[];
  };
}

/**
 * Static skeleton definition
 * Separates anatomy from motion for efficiency
 */
export interface SkeletonRig {
  id: string;
  joints: string[];                       // Valid joint IDs
  bones: Array<[string, string]>;         // Bone connections
  rootJoint: string;                      // Root for transforms
}

/**
 * Asset manifest for preloading
 * Supports both local and remote sources
 */
export interface AssetManifest {
  id: string;
  src: string;                            // URL or local path
  type?: 'movement' | 'rig';
}

/**
 * Performance metrics for profiling
 * Collected when debug profiling is enabled
 */
export interface PerformanceMetrics {
  fps: number;
  cpuTime: number;                        // ms in JS logic
  renderTime: number;                     // ms in draw calls
  droppedFrames: number;
  memoryUsage?: number;
  timestamp: number;
}

/**
 * Current playback state
 * Tracks animation progress and configuration
 */
export interface PlaybackState {
  currentTime: number;
  isPlaying: boolean;
  duration: number;
  speed: number;
  loop: boolean;
}
