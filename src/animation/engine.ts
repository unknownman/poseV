/**
 * Animation Engine
 * Manages timeline, keyframe interpolation, playback, and frame events
 */

import type { Movement, Keyframe, Pose } from '../movement/types.js';
import type { SkeletonRig } from '../rig/types.js';

/**
 * Interpolation modes
 */
export type InterpolationMode = 'linear' | 'cubic';

/**
 * Animation frame update event
 */
export interface FrameUpdate {
  currentTime: number;      // Current time (ms)
  duration: number;         // Total duration (ms)
  progress: number;         // 0-1 normalized progress
  frame: number;            // Current frame index (if applicable)
  pose: Pose;               // Current pose
  deltaTime: number;        // Time since last frame (ms)
  fps: number;              // Estimated FPS
}

/**
 * Performance metrics for animation
 */
export interface AnimationMetrics {
  fps: number;              // Frames per second
  frameTime: number;        // Time per frame (ms)
  cpuTime: number;          // CPU time spent (ms)
  interpolationTime: number; // Time spent in interpolation (ms)
  eventTime: number;        // Time spent in event callbacks (ms)
  droppedFrames: number;    // Number of dropped frames
}

/**
 * Animation timeline data
 */
export interface Timeline {
  movement: Movement;
  rig: SkeletonRig;
  duration: number;
  keyframes: Keyframe[];
  interpolationMode: InterpolationMode;
}

/**
 * Playback state
 */
export enum PlaybackState {
  STOPPED = 'stopped',
  PLAYING = 'playing',
  PAUSED = 'paused',
}

/**
 * Animation engine with timeline and interpolation
 */
export class AnimationEngine {
  private timeline: Timeline | null = null;
  private playbackState = PlaybackState.STOPPED;
  private currentTime = 0;
  private playbackSpeed = 1.0;
  private lastFrameTime = 0;
  private animationFrameId: number | null = null;
  private frameListeners: Set<(update: FrameUpdate) => void> = new Set();
  private startTime = 0;

  // Performance tracking
  private frameMetrics: AnimationMetrics = {
    fps: 0,
    frameTime: 0,
    cpuTime: 0,
    interpolationTime: 0,
    eventTime: 0,
    droppedFrames: 0,
  };
  private frameCount = 0;
  private lastMetricsTime = 0;
  private profilingEnabled = false;

  /**
   * Load a movement and rig for animation
   */
  loadTimeline(movement: Movement, rig: SkeletonRig, interpolationMode: InterpolationMode = 'linear'): void {
    if (this.isPlaying()) {
      this.stop();
    }

    this.timeline = {
      movement,
      rig,
      duration: movement.duration,
      keyframes: movement.keyframes,
      interpolationMode: interpolationMode || 'linear',
    };

    this.reset();
  }

  /**
   * Get current timeline
   */
  getTimeline(): Timeline | null {
    return this.timeline;
  }

  /**
   * Play animation from current position
   */
  play(): void {
    if (!this.timeline) {
      throw new Error('No timeline loaded');
    }

    if (this.isPlaying()) {
      return;
    }

    this.playbackState = PlaybackState.PLAYING;
    this.startTime = performance.now() - this.currentTime;
    this.lastFrameTime = performance.now();
    this.scheduleNextFrame();
  }

  /**
   * Pause animation at current position
   */
  pause(): void {
    if (!this.isPlaying()) {
      return;
    }

    this.playbackState = PlaybackState.PAUSED;

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Stop animation and reset to beginning
   */
  stop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    this.playbackState = PlaybackState.STOPPED;
    this.reset();
  }

  /**
   * Seek to specific time (ms)
   */
  seek(timeMs: number): void {
    if (!this.timeline) {
      return;
    }

    // Clamp to valid range
    this.currentTime = Math.max(0, Math.min(timeMs, this.timeline.duration));

    // If playing, update start time to maintain playback
    if (this.isPlaying()) {
      this.startTime = performance.now() - this.currentTime;
    }

    // Emit frame update for current position
    this.emitFrameUpdate();
  }

  /**
   * Seek to normalized progress (0-1)
   */
  seekToProgress(progress: number): void {
    if (!this.timeline) {
      return;
    }

    const clamped = Math.max(0, Math.min(progress, 1));
    const timeMs = clamped * this.timeline.duration;
    this.seek(timeMs);
  }

  /**
   * Set playback speed (1.0 = normal, 0.5 = half, 2.0 = double)
   */
  setPlaybackSpeed(speed: number): void {
    if (speed <= 0) {
      throw new Error('Playback speed must be > 0');
    }

    this.playbackSpeed = speed;
  }

  /**
   * Get current playback speed
   */
  getPlaybackSpeed(): number {
    return this.playbackSpeed;
  }

  /**
   * Get current playback state
   */
  getPlaybackState(): PlaybackState {
    return this.playbackState;
  }

  /**
   * Check if currently playing
   */
  isPlaying(): boolean {
    return this.playbackState === PlaybackState.PLAYING;
  }

  /**
   * Get current time (ms)
   */
  getCurrentTime(): number {
    if (this.isPlaying()) {
      const elapsed = performance.now() - this.startTime;
      return elapsed * this.playbackSpeed;
    }
    return this.currentTime;
  }

  /**
   * Get current progress (0-1)
   */
  getProgress(): number {
    if (!this.timeline) {
      return 0;
    }

    return Math.min(1, this.getCurrentTime() / this.timeline.duration);
  }

  /**
   * Get current pose
   */
  getCurrentPose(): Pose | null {
    if (!this.timeline) {
      return null;
    }

    const time = this.getCurrentTime();
    return this.interpolatePose(time);
  }

  /**
   * Subscribe to frame updates
   */
  onFrameUpdate(listener: (update: FrameUpdate) => void): () => void {
    this.frameListeners.add(listener);

    return () => {
      this.frameListeners.delete(listener);
    };
  }

  /**
   * Enable performance profiling
   */
  enableProfiling(enabled: boolean): void {
    this.profilingEnabled = enabled;
    if (!enabled) {
      this.frameMetrics.droppedFrames = 0;
    }
  }

  /**
   * Get current performance metrics
   */
  getMetrics(): AnimationMetrics {
    return { ...this.frameMetrics };
  }

  /**
   * Dispose engine
   */
  dispose(): void {
    this.stop();
    this.frameListeners.clear();
    this.timeline = null;
  }

  // --- Private Methods ---

  /**
   * Reset to beginning
   */
  private reset(): void {
    this.currentTime = 0;
    this.playbackState = PlaybackState.STOPPED;
    this.frameCount = 0;
    this.frameMetrics.droppedFrames = 0;
  }

  /**
   * Schedule next animation frame
   */
  private scheduleNextFrame(): void {
    if (!this.isPlaying()) {
      return;
    }

    this.animationFrameId = requestAnimationFrame(() => {
      this.updateFrame();
    });
  }

  /**
   * Update current frame
   */
  private updateFrame(): void {
    if (!this.timeline || !this.isPlaying()) {
      return;
    }

    const profilingStart = this.profilingEnabled ? performance.now() : 0;

    // Update current time based on elapsed time
    this.currentTime = (performance.now() - this.startTime) * this.playbackSpeed;

    // Check if animation is complete
    if (this.currentTime >= this.timeline.duration) {
      this.currentTime = this.timeline.duration;
      this.emitFrameUpdate();
      this.stop();
      return;
    }

    // Emit frame update
    this.emitFrameUpdate();

    // Update metrics
    if (this.profilingEnabled) {
      this.updateMetrics(performance.now() - profilingStart);
    }

    // Schedule next frame
    this.scheduleNextFrame();
  }

  /**
   * Emit frame update event
   */
  private emitFrameUpdate(): void {
    if (!this.timeline) {
      return;
    }

    const eventStart = this.profilingEnabled ? performance.now() : 0;
    const interpolationStart = this.profilingEnabled ? performance.now() : 0;

    const time = this.getCurrentTime();
    const pose = this.interpolatePose(time);

    const interpolationTime = this.profilingEnabled ? performance.now() - interpolationStart : 0;

    const update: FrameUpdate = {
      currentTime: time,
      duration: this.timeline.duration,
      progress: Math.min(1, time / this.timeline.duration),
      frame: this.frameCount,
      pose,
      deltaTime: this.profilingEnabled ? performance.now() - this.lastFrameTime : 0,
      fps: this.frameMetrics.fps,
    };

    this.lastFrameTime = performance.now();

    // Notify listeners
    this.frameListeners.forEach((listener) => {
      try {
        listener(update);
      } catch (error) {
        console.error('Frame listener error:', error);
      }
    });

    if (this.profilingEnabled) {
      const eventTime = performance.now() - eventStart;
      this.frameMetrics.eventTime = eventTime;
      this.frameMetrics.interpolationTime = interpolationTime;
    }

    this.frameCount++;
  }

  /**
   * Interpolate pose at given time
   */
  private interpolatePose(timeMs: number): Pose {
    if (!this.timeline) {
      return {};
    }

    const keyframes = this.timeline.keyframes;

    // Find surrounding keyframes
    let startKeyframe = keyframes[0];
    let endKeyframe = keyframes[keyframes.length - 1];

    for (let i = 0; i < keyframes.length - 1; i++) {
      if (keyframes[i].time <= timeMs && timeMs <= keyframes[i + 1].time) {
        startKeyframe = keyframes[i];
        endKeyframe = keyframes[i + 1];
        break;
      }
    }

    // If before first keyframe
    if (timeMs < keyframes[0].time) {
      return keyframes[0].pose;
    }

    // If after last keyframe
    if (timeMs >= keyframes[keyframes.length - 1].time) {
      return keyframes[keyframes.length - 1].pose;
    }

    // Calculate interpolation factor
    const timeDiff = endKeyframe.time - startKeyframe.time;
    const localTime = timeMs - startKeyframe.time;
    const t = timeDiff > 0 ? localTime / timeDiff : 0;

    // Perform interpolation
    if (this.timeline.interpolationMode === 'cubic') {
      return this.interpolateWithCubic(startKeyframe.pose, endKeyframe.pose, t);
    } else {
      return this.interpolateWithLinear(startKeyframe.pose, endKeyframe.pose, t);
    }
  }

  /**
   * Linear interpolation between two poses
   */
  private interpolateWithLinear(startPose: Pose, endPose: Pose, t: number): Pose {
    const result: Pose = {};

    // Get all joint IDs from both poses
    const jointIds = new Set([...Object.keys(startPose), ...Object.keys(endPose)]);

    for (const jointId of jointIds) {
      const startPos = startPose[jointId];
      const endPos = endPose[jointId];

      if (startPos && endPos) {
        result[jointId] = {
          x: startPos.x + (endPos.x - startPos.x) * t,
          y: startPos.y + (endPos.y - startPos.y) * t,
          z: startPos.z + (endPos.z - startPos.z) * t,
        };
      } else if (startPos) {
        result[jointId] = { ...startPos };
      } else if (endPos) {
        result[jointId] = { ...endPos };
      }
    }

    return result;
  }

  /**
   * Cubic Catmull-Rom interpolation between two poses
   */
  private interpolateWithCubic(startPose: Pose, endPose: Pose, t: number): Pose {
    // Use Catmull-Rom cubic interpolation with ease-in-out
    const eased = this.easeCubicInOut(t);

    // For smooth cubic, we'd need neighbor points, so fall back to eased linear
    return this.interpolateWithLinear(startPose, endPose, eased);
  }

  /**
   * Cubic ease-in-out curve
   */
  private easeCubicInOut(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /**
   * Update performance metrics
   */
  private updateMetrics(frameDuration: number): void {
    const now = performance.now();
    const timeSinceLastUpdate = now - this.lastMetricsTime;

    if (timeSinceLastUpdate >= 500) {
      // Update every 500ms
      this.frameMetrics.fps = Math.round((this.frameCount * 1000) / timeSinceLastUpdate);
      this.frameMetrics.frameTime = timeSinceLastUpdate / this.frameCount;
      this.frameMetrics.cpuTime = frameDuration;

      this.frameCount = 0;
      this.lastMetricsTime = now;
    }
  }
}
