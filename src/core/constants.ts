/**
 * Core constants for PoseV engine
 * Security limits, timeouts, and configuration defaults
 */

export const CONSTANTS = {
  // Security limits
  MAX_KEYFRAMES: 10_000,
  MAX_JOINTS: 500,
  MAX_MOVEMENT_DURATION: 300_000,  // 5 minutes
  
  // Fetch & parsing timeouts
  ASSET_FETCH_TIMEOUT_MS: 30_000,
  ASSET_PARSE_TIMEOUT_MS: 5_000,
  
  // Animation defaults
  DEFAULT_PLAYBACK_SPEED: 1.0,
  DEFAULT_FPS_TARGET: 60,
  
  // Debug constants
  PROFILER_SAMPLE_WINDOW_MS: 1000,
  
  // Plugin constants
  MAX_PLUGINS: 100,
  PLUGIN_INIT_TIMEOUT_MS: 5_000,
} as const;

export const DEFAULT_CONFIG = {
  playbackSpeed: 1.0,
  loop: false,
  profiling: false,
  strictValidation: true,
} as const;
