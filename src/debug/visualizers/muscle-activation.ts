/**
 * Muscle Activation Visualizer
 * Tracks and visualizes muscle activation during animation
 */

import type { Pose, Position } from '../../movement/types.js';
import type { SkeletonRig } from '../../rig/types.js';

/**
 * Muscle activation level
 */
export interface MuscleActivation {
  muscleId: string;
  bones: string[];
  activation: number; // 0-1
  velocity: number; // m/s or units/s
  acceleration: number;
  isActive: boolean;
}

/**
 * Activation heatmap entry
 */
export interface ActivationHeatmapEntry {
  boneId: string;
  activation: number;
  color: string;
}

/**
 * Muscle Activation Visualizer
 */
export class MuscleActivationVisualizer {
  private previousPose: Pose | null = null;
  private previousTime: number = 0;
  private muscles: Map<string, string[]> = new Map();
  private activationThreshold: number = 0.1;
  private activationHistory: Map<string, number[]> = new Map();
  private maxHistorySize: number = 60;

  /**
   * Define a muscle with bones
   */
  defineMuscle(muscleId: string, bones: string[]): void {
    this.muscles.set(muscleId, bones);
  }

  /**
   * Get defined muscles
   */
  getMuscles(): string[] {
    return Array.from(this.muscles.keys());
  }

  /**
   * Calculate velocity of a joint
   */
  private calculateVelocity(currentPos: Position, previousPos: Position | null, deltaTime: number): number {
    if (!previousPos || deltaTime === 0) return 0;

    const dx = currentPos.x - previousPos.x;
    const dy = currentPos.y - previousPos.y;
    const dz = currentPos.z - previousPos.z;

    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return distance / deltaTime; // units per second
  }

  /**
   * Detect muscle activations in a pose
   */
  detectActivations(pose: Pose, _rig: SkeletonRig, currentTime: number = Date.now()): MuscleActivation[] {
    const deltaTime = this.previousTime > 0 ? (currentTime - this.previousTime) / 1000 : 0;
    this.previousTime = currentTime;

    const activations: MuscleActivation[] = [];

    for (const [muscleId, boneIds] of this.muscles) {
      let totalVelocity = 0;
      let validBones = 0;

      // Calculate velocity for each bone in the muscle
      for (const boneId of boneIds) {
        const [fromId, toId] = boneId.split('-') as [string, string];

        const currentFromPos = pose[fromId];
        const currentToPos = pose[toId];

        if (!currentFromPos || !currentToPos) continue;

        const previousFromPos = this.previousPose?.[fromId];
        const previousToPos = this.previousPose?.[toId];

        // Calculate velocity for this bone
        const fromVelocity = this.calculateVelocity(currentFromPos, previousFromPos || null, deltaTime || 1);
        const toVelocity = this.calculateVelocity(currentToPos, previousToPos || null, deltaTime || 1);

        totalVelocity += (fromVelocity + toVelocity) / 2;
        validBones++;
      }

      const avgVelocity = validBones > 0 ? totalVelocity / validBones : 0;

      // Normalize activation to 0-1 range
      const activation = Math.min(1, avgVelocity / 5); // Assume max velocity ~5 units/s

      // Store in history
      if (!this.activationHistory.has(muscleId)) {
        this.activationHistory.set(muscleId, []);
      }

      const history = this.activationHistory.get(muscleId)!;
      history.push(activation);

      if (history.length > this.maxHistorySize) {
        history.shift();
      }

      const isActive = activation > this.activationThreshold;

      // Calculate acceleration (change in velocity)
      const previousActivation = history.length > 1 ? history[history.length - 2] : activation;
      const acceleration = deltaTime > 0 ? (activation - previousActivation) / deltaTime : 0;

      activations.push({
        muscleId,
        bones: boneIds,
        activation,
        velocity: avgVelocity,
        acceleration,
        isActive,
      });
    }

    this.previousPose = pose;
    return activations;
  }

  /**
   * Set activation threshold (0-1)
   */
  setActivationThreshold(threshold: number): void {
    this.activationThreshold = Math.max(0, Math.min(1, threshold));
  }

  /**
   * Get heatmap for rendering
   */
  getHeatmap(currentActivations: MuscleActivation[]): ActivationHeatmapEntry[] {
    const heatmap: ActivationHeatmapEntry[] = [];

    for (const activation of currentActivations) {
      const color = this.activationToColor(activation.activation);

      for (const boneId of activation.bones) {
        heatmap.push({
          boneId,
          activation: activation.activation,
          color,
        });
      }
    }

    return heatmap;
  }

  /**
   * Convert activation (0-1) to color
   */
  private activationToColor(activation: number): string {
    // Cool (blue) to hot (red) gradient
    if (activation < 0.25) {
      // Blue: #0000ff
      return '#0000ff';
    } else if (activation < 0.5) {
      // Blue to Cyan
      const t = (activation - 0.25) / 0.25;
      const r = Math.round(0 * (1 - t) + 0 * t);
      const g = Math.round(0 * (1 - t) + 255 * t);
      const b = 255;
      return `rgb(${r}, ${g}, ${b})`;
    } else if (activation < 0.75) {
      // Cyan to Yellow
      const t = (activation - 0.5) / 0.25;
      const r = Math.round(0 * (1 - t) + 255 * t);
      const g = 255;
      const b = Math.round(255 * (1 - t) + 0 * t);
      return `rgb(${r}, ${g}, ${b})`;
    } else {
      // Yellow to Red
      const t = (activation - 0.75) / 0.25;
      const r = 255;
      const g = Math.round(255 * (1 - t) + 0 * t);
      const b = 0;
      return `rgb(${r}, ${g}, ${b})`;
    }
  }

  /**
   * Get activation history for a muscle
   */
  getHistory(muscleId: string): number[] {
    return this.activationHistory.get(muscleId) || [];
  }

  /**
   * Get peak activation for a muscle
   */
  getPeakActivation(muscleId: string): number {
    const history = this.getHistory(muscleId);
    return history.length > 0 ? Math.max(...history) : 0;
  }

  /**
   * Get average activation for a muscle
   */
  getAverageActivation(muscleId: string): number {
    const history = this.getHistory(muscleId);
    if (history.length === 0) return 0;
    return history.reduce((a, b) => a + b, 0) / history.length;
  }

  /**
   * Clear history
   */
  clearHistory(): void {
    this.activationHistory.clear();
    this.previousPose = null;
    this.previousTime = 0;
  }

  /**
   * Get activation summary
   */
  getSummary(): string {
    if (this.activationHistory.size === 0) return 'No activation data collected';

    const lines: string[] = [];
    for (const muscleId of this.muscles.keys()) {
      const peak = this.getPeakActivation(muscleId);
      const avg = this.getAverageActivation(muscleId);
      lines.push(`${muscleId}: peak=${(peak * 100).toFixed(1)}%, avg=${(avg * 100).toFixed(1)}%`);
    }

    return lines.join('\n');
  }
}
