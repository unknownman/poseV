/**
 * Frame Stepper
 * Visual frame-by-frame animation control
 */

import type { AnimationEngine } from '../animation/engine.js';

/**
 * Frame stepping modes
 */
export type StepMode = 'frame' | 'time';

/**
 * Frame Stepper
 */
export class FrameStepper {
  private engine: AnimationEngine;
  private isSteppingMode: boolean = false;
  private originalSpeed: number = 1;
  private stepFrameSize: number = 1; // ms per step in time mode
  private stepTimeSize: number = 16.67; // ~60 FPS default
  private mode: StepMode = 'time';
  private autoStepping: boolean = false;
  private autoStepInterval: NodeJS.Timeout | null = null;
  private autoStepDelay: number = 100; // ms between auto-steps

  constructor(engine: AnimationEngine) {
    this.engine = engine;
  }

  /**
   * Enable stepping mode (freezes playback)
   */
  enableSteppingMode(): void {
    if (this.isSteppingMode) return;

    this.isSteppingMode = true;
    this.originalSpeed = this.engine.getPlaybackSpeed();

    // Pause if playing
    if (this.engine.isPlaying()) {
      this.engine.pause();
    }
  }

  /**
   * Disable stepping mode (resumes normal playback)
   */
  disableSteppingMode(): void {
    if (!this.isSteppingMode) return;

    this.isSteppingMode = false;

    // Stop auto-stepping
    if (this.autoStepInterval) {
      clearInterval(this.autoStepInterval);
      this.autoStepInterval = null;
      this.autoStepping = false;
    }
  }

  /**
   * Check if in stepping mode
   */
  isInSteppingMode(): boolean {
    return this.isSteppingMode;
  }

  /**
   * Set step mode (frame or time-based)
   */
  setStepMode(mode: StepMode): void {
    this.mode = mode;
  }

  /**
   * Set step size for time-based stepping
   */
  setStepTimeSize(ms: number): void {
    this.stepTimeSize = Math.max(1, ms);
  }

  /**
   * Set step size for frame-based stepping
   */
  setStepFrameSize(frames: number): void {
    this.stepFrameSize = Math.max(1, frames);
  }

  /**
   * Step forward one frame/interval
   */
  stepForward(): void {
    if (!this.isSteppingMode) {
      this.enableSteppingMode();
    }

    const currentTime = this.engine.getCurrentTime();
    const duration = this.engine.getTimeline()?.duration || 1000;

    let newTime: number;

    if (this.mode === 'time') {
      newTime = Math.min(currentTime + this.stepTimeSize, duration);
    } else {
      // Frame mode - estimate frame size from FPS
      const estimatedFrameSize = 1000 / 60; // Assume 60 FPS
      newTime = Math.min(currentTime + estimatedFrameSize * this.stepFrameSize, duration);
    }

    this.engine.seek(newTime);
  }

  /**
   * Step backward one frame/interval
   */
  stepBackward(): void {
    if (!this.isSteppingMode) {
      this.enableSteppingMode();
    }

    const currentTime = this.engine.getCurrentTime();

    let newTime: number;

    if (this.mode === 'time') {
      newTime = Math.max(currentTime - this.stepTimeSize, 0);
    } else {
      // Frame mode
      const estimatedFrameSize = 1000 / 60;
      newTime = Math.max(currentTime - estimatedFrameSize * this.stepFrameSize, 0);
    }

    this.engine.seek(newTime);
  }

  /**
   * Jump to specific time
   */
  jumpToTime(ms: number): void {
    if (!this.isSteppingMode) {
      this.enableSteppingMode();
    }

    const duration = this.engine.getTimeline()?.duration || 1000;
    const clampedTime = Math.max(0, Math.min(ms, duration));
    this.engine.seek(clampedTime);
  }

  /**
   * Jump to specific progress (0-1)
   */
  jumpToProgress(progress: number): void {
    if (!this.isSteppingMode) {
      this.enableSteppingMode();
    }

    this.engine.seekToProgress(Math.max(0, Math.min(1, progress)));
  }

  /**
   * Start auto-stepping forward
   */
  startAutoStep(direction: 'forward' | 'backward' = 'forward'): void {
    if (!this.isSteppingMode) {
      this.enableSteppingMode();
    }

    this.autoStepping = true;

    if (this.autoStepInterval) {
      clearInterval(this.autoStepInterval);
    }

    this.autoStepInterval = setInterval(() => {
      if (direction === 'forward') {
        this.stepForward();
      } else {
        this.stepBackward();
      }
    }, this.autoStepDelay);
  }

  /**
   * Stop auto-stepping
   */
  stopAutoStep(): void {
    if (this.autoStepInterval) {
      clearInterval(this.autoStepInterval);
      this.autoStepInterval = null;
    }
    this.autoStepping = false;
  }

  /**
   * Check if auto-stepping
   */
  getAutoStepState(): boolean {
    return this.autoStepping;
  }

  /**
   * Set auto-step delay
   */
  setAutoStepDelay(ms: number): void {
    this.autoStepDelay = Math.max(10, ms);

    if (this.autoStepInterval) {
      this.stopAutoStep();
      if (this.autoStepping) {
        this.startAutoStep();
      }
    }
  }

  /**
   * Go to start
   */
  goToStart(): void {
    if (!this.isSteppingMode) {
      this.enableSteppingMode();
    }

    this.engine.seek(0);
  }

  /**
   * Go to end
   */
  goToEnd(): void {
    if (!this.isSteppingMode) {
      this.enableSteppingMode();
    }

    const duration = this.engine.getTimeline()?.duration || 1000;
    this.engine.seek(duration);
  }

  /**
   * Enable slow-motion playback (normal playback mode)
   */
  enableSlowMotion(factor: number = 0.5): void {
    if (this.isSteppingMode) {
      this.disableSteppingMode();
    }

    this.engine.setPlaybackSpeed(factor);
    this.engine.play();
  }

  /**
   * Resume normal speed playback
   */
  resumeNormalSpeed(): void {
    this.engine.setPlaybackSpeed(this.originalSpeed);
  }

  /**
   * Get current state
   */
  getState() {
    return {
      steppingMode: this.isSteppingMode,
      autoStepping: this.autoStepping,
      mode: this.mode,
      currentTime: this.engine.getCurrentTime(),
      progress: this.engine.getProgress(),
      playing: this.engine.isPlaying(),
    };
  }

  /**
   * Cleanup
   */
  dispose(): void {
    this.stopAutoStep();
    if (this.isSteppingMode) {
      this.disableSteppingMode();
    }
  }
}
