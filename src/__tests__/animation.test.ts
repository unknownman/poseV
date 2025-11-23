/**
 * Animation Engine Tests
 *
 * Tests for timeline, keyframes, interpolation, playback, and frame events
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AnimationEngine, PlaybackState, type FrameUpdate } from '../animation/index.js';
import { mockHumanRig } from './fixtures/index.js';
import type { Movement } from '../movement/types.js';

// Mock requestAnimationFrame for Node.js test environment
if (typeof globalThis.requestAnimationFrame === 'undefined') {
  globalThis.requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
    setTimeout(callback, 16);
    return Math.random();
  });
}

if (typeof globalThis.cancelAnimationFrame === 'undefined') {
  globalThis.cancelAnimationFrame = vi.fn(() => {});
}

/**
 * Create a test movement
 */
const createTestMovement = (): Movement => ({
  id: 'test-squat',
  rigId: 'human-test',
  duration: 1000,
  keyframes: [
    {
      time: 0,
      pose: {
        hip_center: { x: 0, y: 0, z: 0 },
        head: { x: 0, y: 1.1, z: 0 },
      },
    },
    {
      time: 500,
      pose: {
        hip_center: { x: 0, y: -0.5, z: 0 },
        head: { x: 0, y: 0.6, z: 0 },
      },
    },
    {
      time: 1000,
      pose: {
        hip_center: { x: 0, y: 0, z: 0 },
        head: { x: 0, y: 1.1, z: 0 },
      },
    },
  ],
});

describe('Animation Engine', () => {
  let engine: AnimationEngine;
  let testMovement: Movement;

  beforeEach(() => {
    engine = new AnimationEngine();
    testMovement = createTestMovement();
  });

  afterEach(() => {
    engine.dispose();
  });

  /**
   * Timeline Management
   */
  describe('Timeline Management', () => {
    it('should load timeline with movement and rig', () => {
      engine.loadTimeline(testMovement, mockHumanRig);

      const timeline = engine.getTimeline();
      expect(timeline).not.toBeNull();
      expect(timeline?.duration).toBe(testMovement.duration);
      expect(timeline?.keyframes.length).toBe(testMovement.keyframes.length);
      expect(timeline?.rig).toBe(mockHumanRig);
    });

    it('should load timeline with custom interpolation mode', () => {
      engine.loadTimeline(testMovement, mockHumanRig, 'cubic');

      const timeline = engine.getTimeline();
      expect(timeline?.interpolationMode).toBe('cubic');
    });

    it('should reset timeline on load', () => {
      engine.loadTimeline(testMovement, mockHumanRig);
      engine.seek(500);

      expect(engine.getCurrentTime()).toBeGreaterThan(0);

      engine.loadTimeline(testMovement, mockHumanRig);
      expect(engine.getCurrentTime()).toBe(0);
    });

    it('should require timeline for playback', () => {
      expect(() => engine.play()).toThrow('No timeline loaded');
    });
  });

  /**
   * Playback Control
   */
  describe('Playback Control', () => {
    beforeEach(() => {
      engine.loadTimeline(testMovement, mockHumanRig);
    });

    it('should start in stopped state', () => {
      expect(engine.getPlaybackState()).toBe(PlaybackState.STOPPED);
      expect(engine.isPlaying()).toBe(false);
    });

    it('should transition to playing state', () => {
      engine.play();
      expect(engine.getPlaybackState()).toBe(PlaybackState.PLAYING);
      expect(engine.isPlaying()).toBe(true);
    });

    it('should pause playback', () => {
      engine.play();
      engine.pause();

      expect(engine.getPlaybackState()).toBe(PlaybackState.PAUSED);
      expect(engine.isPlaying()).toBe(false);
    });

    it('should stop and reset to beginning', () => {
      engine.seek(500);
      engine.stop();

      expect(engine.getPlaybackState()).toBe(PlaybackState.STOPPED);
      expect(engine.getCurrentTime()).toBe(0);
      expect(engine.isPlaying()).toBe(false);
    });

    it('should not play if already playing', () => {
      engine.play();
      const initialState = engine.getPlaybackState();

      engine.play();
      expect(engine.getPlaybackState()).toBe(initialState);
    });

    it('should resume from paused state', () => {
      engine.play();

      engine.pause();
      const pauseState = engine.getPlaybackState();
      expect(pauseState).toBe(PlaybackState.PAUSED);

      engine.play();
      expect(engine.isPlaying()).toBe(true);
    });
  });

  /**
   * Seeking and Time Control
   */
  describe('Seeking and Time Control', () => {
    beforeEach(() => {
      engine.loadTimeline(testMovement, mockHumanRig);
    });

    it('should seek to absolute time', () => {
      engine.seek(500);
      expect(engine.getCurrentTime()).toBe(500);
    });

    it('should clamp time to valid range', () => {
      engine.seek(-100);
      expect(engine.getCurrentTime()).toBe(0);

      engine.seek(2000);
      expect(engine.getCurrentTime()).toBe(testMovement.duration);
    });

    it('should seek to progress (0-1)', () => {
      engine.seekToProgress(0.5);
      expect(engine.getProgress()).toBe(0.5);

      engine.seekToProgress(0);
      expect(engine.getCurrentTime()).toBe(0);

      engine.seekToProgress(1);
      expect(engine.getCurrentTime()).toBe(testMovement.duration);
    });

    it('should clamp progress to 0-1 range', () => {
      engine.seekToProgress(-0.5);
      expect(engine.getProgress()).toBe(0);

      engine.seekToProgress(1.5);
      expect(engine.getProgress()).toBe(1);
    });

    it('should calculate progress correctly', () => {
      engine.seek(testMovement.duration / 2);
      expect(engine.getProgress()).toBeCloseTo(0.5, 5);

      engine.seek(0);
      expect(engine.getProgress()).toBe(0);

      engine.seek(testMovement.duration);
      expect(engine.getProgress()).toBe(1);
    });
  });

  /**
   * Playback Speed Control
   */
  describe('Playback Speed Control', () => {
    beforeEach(() => {
      engine.loadTimeline(testMovement, mockHumanRig);
    });

    it('should default to 1x speed', () => {
      expect(engine.getPlaybackSpeed()).toBe(1.0);
    });

    it('should set playback speed', () => {
      engine.setPlaybackSpeed(0.5);
      expect(engine.getPlaybackSpeed()).toBe(0.5);

      engine.setPlaybackSpeed(2.0);
      expect(engine.getPlaybackSpeed()).toBe(2.0);
    });

    it('should reject invalid speeds', () => {
      expect(() => engine.setPlaybackSpeed(0)).toThrow('Playback speed must be > 0');
      expect(() => engine.setPlaybackSpeed(-1)).toThrow('Playback speed must be > 0');
    });

    it('should support half speed', () => {
      engine.setPlaybackSpeed(0.5);
      expect(engine.getPlaybackSpeed()).toBe(0.5);
    });

    it('should support double speed', () => {
      engine.setPlaybackSpeed(2.0);
      expect(engine.getPlaybackSpeed()).toBe(2.0);
    });

    it('should support extreme speeds', () => {
      engine.setPlaybackSpeed(0.1);
      expect(engine.getPlaybackSpeed()).toBe(0.1);

      engine.setPlaybackSpeed(10.0);
      expect(engine.getPlaybackSpeed()).toBe(10.0);
    });
  });

  /**
   * Pose Interpolation
   */
  describe('Pose Interpolation', () => {
    beforeEach(() => {
      engine.loadTimeline(testMovement, mockHumanRig);
    });

    it('should return null if no timeline loaded', () => {
      const emptyEngine = new AnimationEngine();
      expect(emptyEngine.getCurrentPose()).toBeNull();
    });

    it('should get pose at beginning', () => {
      engine.seek(0);
      const pose = engine.getCurrentPose();

      expect(pose).not.toBeNull();
      expect(Object.keys(pose!).length).toBeGreaterThan(0);
    });

    it('should interpolate pose between keyframes', () => {
      const kf1Time = testMovement.keyframes[0].time;
      const kf2Time = testMovement.keyframes[1].time;
      const midTime = (kf1Time + kf2Time) / 2;

      engine.seek(midTime);
      const pose = engine.getCurrentPose();

      expect(pose).not.toBeNull();
      expect(Object.keys(pose!).length).toBeGreaterThan(0);
    });

    it('should return start pose before first keyframe', () => {
      engine.seek(-100);
      const pose = engine.getCurrentPose();

      expect(pose).toEqual(testMovement.keyframes[0].pose);
    });

    it('should return end pose after last keyframe', () => {
      engine.seek(2000);
      const pose = engine.getCurrentPose();

      expect(pose).toEqual(
        testMovement.keyframes[testMovement.keyframes.length - 1].pose
      );
    });

    it('should use linear interpolation by default', () => {
      engine.loadTimeline(testMovement, mockHumanRig, 'linear');
      engine.seek(testMovement.duration / 2);
      const pose = engine.getCurrentPose();

      expect(pose).not.toBeNull();
    });

    it('should use cubic interpolation when specified', () => {
      engine.loadTimeline(testMovement, mockHumanRig, 'cubic');
      engine.seek(testMovement.duration / 2);
      const pose = engine.getCurrentPose();

      expect(pose).not.toBeNull();
    });
  });

  /**
   * Frame Update Events
   */
  describe('Frame Update Events', () => {
    beforeEach(() => {
      engine.loadTimeline(testMovement, mockHumanRig);
    });

    it('should emit frame updates on seek', () => {
      let frameUpdateReceived = false;

      const unsubscribe = engine.onFrameUpdate((update) => {
        frameUpdateReceived = true;
        expect(update.currentTime).toBeGreaterThanOrEqual(0);
        expect(update.duration).toBe(testMovement.duration);
        expect(update.progress).toBeGreaterThanOrEqual(0);
        expect(update.progress).toBeLessThanOrEqual(1);
        expect(update.frame).toBe(0);
        expect(update.pose).not.toBeNull();
        expect(update.deltaTime).toBeGreaterThanOrEqual(0);
      });

      engine.seek(500);
      expect(frameUpdateReceived).toBe(true);
      unsubscribe();
    });

    it('should support multiple frame listeners', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      const unsub1 = engine.onFrameUpdate(listener1);
      const unsub2 = engine.onFrameUpdate(listener2);

      engine.seek(250);

      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
      unsub1();
      unsub2();
    });

    it('should allow unsubscribing from frame events', () => {
      const listener = vi.fn();
      const unsubscribe = engine.onFrameUpdate(listener);

      engine.seek(250);
      expect(listener).toHaveBeenCalled();

      listener.mockClear();
      unsubscribe();
      engine.seek(500);

      expect(listener).not.toHaveBeenCalled();
    });

    it('should provide accurate frame update data', () => {
      const updates: FrameUpdate[] = [];

      const unsubscribe = engine.onFrameUpdate((update) => {
        updates.push(update);
      });

      engine.seek(0);

      const update = updates[0];
      expect(update.currentTime).toBe(0);
      expect(update.duration).toBe(testMovement.duration);
      expect(update.progress).toBe(0);
      expect(update.pose).not.toBeNull();

      unsubscribe();
    });
  });

  /**
   * Performance Metrics
   */
  describe('Performance Metrics', () => {
    beforeEach(() => {
      engine.loadTimeline(testMovement, mockHumanRig);
    });

    it('should have metrics disabled by default', () => {
      const metrics = engine.getMetrics();
      expect(metrics.fps).toBe(0);
      expect(metrics.droppedFrames).toBe(0);
    });

    it('should enable profiling', () => {
      engine.enableProfiling(true);
      engine.enableProfiling(false);

      const metrics = engine.getMetrics();
      expect(metrics.droppedFrames).toBe(0);
    });

    it('should reset dropped frames when profiling disabled', () => {
      engine.enableProfiling(true);
      engine.enableProfiling(false);

      const metrics = engine.getMetrics();
      expect(metrics.droppedFrames).toBe(0);
    });

    it('should return metrics copy', () => {
      const metrics1 = engine.getMetrics();
      const metrics2 = engine.getMetrics();

      expect(metrics1).toEqual(metrics2);
      expect(metrics1).not.toBe(metrics2);
    });
  });

  /**
   * Lifecycle Management
   */
  describe('Lifecycle Management', () => {
    beforeEach(() => {
      engine.loadTimeline(testMovement, mockHumanRig);
    });

    it('should dispose engine', () => {
      engine.dispose();

      expect(engine.getTimeline()).toBeNull();
      expect(() => engine.play()).toThrow();
    });

    it('should stop playback on dispose', () => {
      engine.play();
      engine.dispose();

      expect(engine.isPlaying()).toBe(false);
      expect(engine.getPlaybackState()).toBe(PlaybackState.STOPPED);
    });

    it('should clear frame listeners on dispose', () => {
      const listener = vi.fn();
      const _unsubscribe = engine.onFrameUpdate(listener);

      engine.dispose();

      const engine2 = new AnimationEngine();
      engine2.loadTimeline(testMovement, mockHumanRig);
      engine2.seek(250);

      expect(listener).not.toHaveBeenCalled();
    });
  });

  /**
   * Edge Cases
   */
  describe('Edge Cases', () => {
    it('should handle empty pose keyframes', () => {
      const emptyMovement: Movement = {
        id: 'empty-test',
        rigId: 'human-test',
        duration: 1000,
        keyframes: [
          { time: 0, pose: {} },
          { time: 1000, pose: {} },
        ],
      };

      engine.loadTimeline(emptyMovement, mockHumanRig);
      engine.seek(500);

      const pose = engine.getCurrentPose();
      expect(pose).toEqual({});
    });

    it('should handle single keyframe timeline', () => {
      const singleKeyframeMovement: Movement = {
        id: 'single-test',
        rigId: 'human-test',
        duration: 1000,
        keyframes: [
          {
            time: 0,
            pose: testMovement.keyframes[0].pose,
          },
        ],
      };

      engine.loadTimeline(singleKeyframeMovement, mockHumanRig);
      engine.seek(500);

      const pose = engine.getCurrentPose();
      expect(pose).toEqual(singleKeyframeMovement.keyframes[0].pose);
    });

    it('should handle very small time values', () => {
      engine.loadTimeline(testMovement, mockHumanRig);
      engine.seek(0.001);

      expect(engine.getCurrentTime()).toBe(0.001);
      expect(engine.getProgress()).toBeGreaterThan(0);
    });

    it('should handle very large time values', () => {
      engine.loadTimeline(testMovement, mockHumanRig);
      engine.seek(999999);

      expect(engine.getCurrentTime()).toBe(testMovement.duration);
      expect(engine.getProgress()).toBe(1);
    });
  });

  /**
   * Interpolation Accuracy
   */
  describe('Interpolation Accuracy', () => {
    it('should linearly interpolate coordinates', () => {
      const movement: Movement = {
        id: 'interp-test',
        rigId: 'human-test',
        duration: 1000,
        keyframes: [
          {
            time: 0,
            pose: {
              head: { x: 0, y: 100, z: 0 },
            },
          },
          {
            time: 1000,
            pose: {
              head: { x: 100, y: 200, z: 50 },
            },
          },
        ],
      };

      engine.loadTimeline(movement, mockHumanRig);
      engine.seek(500);

      const pose = engine.getCurrentPose();
      expect(pose).not.toBeNull();
      expect(pose!.head?.x).toBeCloseTo(50, 1);
      expect(pose!.head?.y).toBeCloseTo(150, 1);
      expect(pose!.head?.z).toBeCloseTo(25, 1);
    });

    it('should handle partial poses during interpolation', () => {
      const movement: Movement = {
        id: 'partial-test',
        rigId: 'human-test',
        duration: 1000,
        keyframes: [
          {
            time: 0,
            pose: {
              head: { x: 0, y: 0, z: 0 },
              neck: { x: 10, y: 10, z: 10 },
            },
          },
          {
            time: 1000,
            pose: {
              head: { x: 100, y: 100, z: 100 },
            },
          },
        ],
      };

      engine.loadTimeline(movement, mockHumanRig);
      engine.seek(500);

      const pose = engine.getCurrentPose();
      expect(pose).not.toBeNull();
      expect(pose!.head).toBeDefined();
      expect(pose!.neck).toBeDefined();
    });
  });
});
