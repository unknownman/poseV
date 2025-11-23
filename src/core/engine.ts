/**
 * Core PoseV Engine
 * Main orchestrator that coordinates all subsystems
 */

import { EngineState, type MovementJSON, type SkeletonRig } from './types.js';
import { StateMachine } from '../state-machine/state-machine.js';
import { EventEmitter } from '../event/event-emitter.js';
import { PluginManager, type PoseVPlugin } from '../plugin/plugin-manager.js';
import { AssetManager } from '../asset/asset-manager.js';
import { CONSTANTS, DEFAULT_CONFIG } from './constants.js';

/**
 * Core engine configuration
 */
export interface PoseVCoreConfig {
  playbackSpeed?: number;
  loop?: boolean;
  profiling?: boolean;
  strictValidation?: boolean;
  maxPlugins?: number;
}

/**
 * Main PoseV Engine
 * Provides the public API for biomechanical animation
 */
export class PoseVCore {
  // Core subsystems
  private stateMachine: StateMachine;
  private eventEmitter: EventEmitter;
  private pluginManager: PluginManager;
  private assetManager: AssetManager;

  // Configuration
  private config: Required<PoseVCoreConfig>;

  // Current movement state
  private currentMovementId: string | null = null;
  private currentTime: number = 0;
  private isPlaying: boolean = false;
  private animationFrameId: number | null = null;
  private lastFrameTime: number = 0;

  constructor(config: PoseVCoreConfig = {}) {
    // Initialize subsystems
    this.stateMachine = new StateMachine();
    this.eventEmitter = new EventEmitter();
    this.assetManager = new AssetManager(this.eventEmitter);
    this.pluginManager = new PluginManager(
      this,
      this.eventEmitter,
      config.maxPlugins ?? CONSTANTS.MAX_PLUGINS
    );

    // Merge config with defaults
    this.config = {
      playbackSpeed: config.playbackSpeed ?? DEFAULT_CONFIG.playbackSpeed,
      loop: config.loop ?? DEFAULT_CONFIG.loop,
      profiling: config.profiling ?? DEFAULT_CONFIG.profiling,
      strictValidation: config.strictValidation ?? DEFAULT_CONFIG.strictValidation,
      maxPlugins: config.maxPlugins ?? CONSTANTS.MAX_PLUGINS,
    };

    // Subscribe to state changes for internal logic
    this.setupInternalListeners();
  }

  /**
   * Setup internal event listeners
   */
  private setupInternalListeners(): void {
    this.stateMachine.onStateChange((event) => {
      this.eventEmitter.emit('stateChange', {
        fromState: event.previousState,
        toState: event.currentState,
      });

      // Stop animation loop if leaving PLAYING state
      if (event.previousState === EngineState.PLAYING && event.currentState !== EngineState.PLAYING) {
        if (this.animationFrameId !== null) {
          cancelAnimationFrame(this.animationFrameId);
          this.animationFrameId = null;
        }
        this.isPlaying = false;
      }
    });
  }

  /**
   * Get current engine state
   */
  getState(): EngineState {
    return this.stateMachine.getState();
  }

  /**
   * Get event emitter for subscriptions
   */
  get events(): EventEmitter {
    return this.eventEmitter;
  }

  /**
   * Get asset manager
   */
  get assets(): AssetManager {
    return this.assetManager;
  }

  /**
   * Use/install a plugin
   */
  async use(plugin: PoseVPlugin): Promise<void> {
    this.checkNotDisposed();
    await this.pluginManager.install(plugin);
  }

  /**
   * Load a movement by ID
   * Asset must be preloaded first
   */
  async load(movementId: string): Promise<void> {
    this.checkNotDisposed();

    const movement = this.assetManager.getAsset<MovementJSON>(movementId);
    if (!movement) {
      throw new Error(`Movement "${movementId}" not found or not loaded`);
    }

    // Transition to LOADING state
    if (this.stateMachine.getState() !== EngineState.READY) {
      this.stateMachine.transitionTo(EngineState.LOADING);
    }

    try {
      // Verify rig is loaded
      const rig = this.assetManager.getAsset<SkeletonRig>(movement.rigId);
      if (!rig) {
        throw new Error(`Rig "${movement.rigId}" not found or not loaded`);
      }

      // Store current movement
      this.currentMovementId = movementId;
      this.currentTime = 0;

      // Emit asset loaded event
      this.eventEmitter.emit('assetLoaded', {
        assetId: movementId,
        type: 'movement',
      });

      // Transition to READY
      this.stateMachine.transitionTo(EngineState.READY);

      this.eventEmitter.emit('movementStart', {
        movementId,
        duration: movement.duration,
      });
    } catch (error) {
      this.stateMachine.transitionTo(EngineState.ERROR);
      this.eventEmitter.emit('error', {
        code: 'P-2001',
        message: `Failed to load movement: ${error}`,
        details: { movementId },
      });
      throw error;
    }
  }

  /**
   * Start playing the current movement
   */
  async play(): Promise<void> {
    this.checkNotDisposed();

    if (this.stateMachine.getState() !== EngineState.READY && 
        this.stateMachine.getState() !== EngineState.PAUSED) {
      throw new Error(
        `Cannot play: engine state is ${this.stateMachine.getState()}`
      );
    }

    if (!this.currentMovementId) {
      throw new Error('No movement loaded');
    }

    this.stateMachine.transitionTo(EngineState.PLAYING);
    this.isPlaying = true;
    this.lastFrameTime = performance.now();

    // Start animation loop
    this.animationFrameId = requestAnimationFrame(
      this.animationLoop.bind(this)
    );
  }

  /**
   * Pause playback
   */
  pause(): void {
    this.checkNotDisposed();

    if (this.stateMachine.getState() !== EngineState.PLAYING) {
      throw new Error('Cannot pause: engine is not playing');
    }

    this.isPlaying = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    this.stateMachine.transitionTo(EngineState.PAUSED);
  }

  /**
   * Seek to specific time (ms)
   */
  seek(ms: number): void {
    this.checkNotDisposed();

    if (!this.currentMovementId) {
      throw new Error('No movement loaded');
    }

    const movement = this.assetManager.getAsset<MovementJSON>(
      this.currentMovementId
    )!;

    // Clamp to duration
    this.currentTime = Math.max(0, Math.min(ms, movement.duration));
  }

  /**
   * Stop playback and reset to beginning
   */
  stop(): void {
    this.checkNotDisposed();

    if (this.isPlaying) {
      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
      this.isPlaying = false;
    }

    this.currentTime = 0;

    if (this.stateMachine.getState() === EngineState.PLAYING ||
        this.stateMachine.getState() === EngineState.PAUSED) {
      this.stateMachine.transitionTo(EngineState.READY);
    }
  }

  /**
   * Get current playback time (ms)
   */
  getCurrentTime(): number {
    return this.currentTime;
  }

  /**
   * Get current movement duration (ms)
   */
  getDuration(): number {
    if (!this.currentMovementId) return 0;
    const movement = this.assetManager.getAsset<MovementJSON>(
      this.currentMovementId
    );
    return movement?.duration ?? 0;
  }

  /**
   * Get current playback speed
   */
  getPlaybackSpeed(): number {
    return this.config.playbackSpeed;
  }

  /**
   * Set playback speed
   */
  setPlaybackSpeed(speed: number): void {
    this.checkNotDisposed();
    if (speed <= 0) {
      throw new Error('Playback speed must be greater than 0');
    }
    this.config.playbackSpeed = speed;
  }

  /**
   * Dispose engine and clean up resources
   */
  async dispose(): Promise<void> {
    if (this.stateMachine.isDisposed()) {
      return;  // Already disposed
    }

    // Stop animation
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Destroy all plugins
    await this.pluginManager.destroyAll();

    // Clear assets
    this.assetManager.clear();

    // Clear listeners
    this.eventEmitter.removeAllListeners();

    // Transition to DISPOSED
    this.stateMachine.transitionTo(EngineState.DISPOSED);

    // Clear state
    this.currentMovementId = null;
  }

  /**
   * Check if engine is still operational
   */
  isOperational(): boolean {
    return this.stateMachine.isOperational();
  }

  /**
   * Animation loop (internal)
   */
  private animationLoop(timestamp: number): void {
    if (!this.isPlaying || !this.currentMovementId) {
      return;
    }

    const movement = this.assetManager.getAsset<MovementJSON>(
      this.currentMovementId
    )!;

    // Calculate delta time
    const deltaTime = this.lastFrameTime === 0 
      ? 0 
      : (timestamp - this.lastFrameTime) * this.config.playbackSpeed;
    this.lastFrameTime = timestamp;

    // Update current time
    this.currentTime += deltaTime;

    // Check if movement ended
    if (this.currentTime >= movement.duration) {
      if (this.config.loop) {
        this.currentTime = 0;
        this.eventEmitter.emit('movementLoop', {
          movementId: this.currentMovementId,
          loopCount: Math.floor(movement.duration / movement.duration),
        });
      } else {
        this.currentTime = movement.duration;
        this.isPlaying = false;
        this.stateMachine.transitionTo(EngineState.READY);
        this.eventEmitter.emit('movementEnd', {
          movementId: this.currentMovementId,
        });
        return;
      }
    }

    // Emit frame update
    this.eventEmitter.emit('frameUpdate', {
      currentTime: this.currentTime,
      duration: movement.duration,
      progress: this.currentTime / movement.duration,
    });

    // Schedule next frame
    this.animationFrameId = requestAnimationFrame(
      this.animationLoop.bind(this)
    );
  }

  /**
   * Guard: throw if engine is disposed
   */
  private checkNotDisposed(): void {
    if (this.stateMachine.isDisposed()) {
      throw new Error('Engine has been disposed');
    }
  }
}
