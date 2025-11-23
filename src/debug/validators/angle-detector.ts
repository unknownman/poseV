/**
 * Joint Angle Detector
 * Measures and tracks angles between connected bones
 */

import type { Pose, Position } from '../../movement/types.js';
import type { SkeletonRig } from '../../rig/types.js';

/**
 * Angle measurement for a joint
 */
export interface JointAngleMeasurement {
  jointId: string;
  angle: number; // degrees (0-180)
  radians: number;
  fromJoint: string;
  toJoint: string;
  timestamp: number;
}

/**
 * Angle history entry
 */
export interface AngleHistoryEntry {
  joint: string;
  angles: JointAngleMeasurement[];
  minAngle: number;
  maxAngle: number;
  avgAngle: number;
}

/**
 * Joint Angle Detector
 */
export class JointAngleDetector {
  private angleHistory: Map<string, JointAngleMeasurement[]> = new Map();
  private maxHistorySize: number = 300; // Keep ~5 seconds at 60 FPS
  private constraints: Map<string, { min: number; max: number }> = new Map();

  /**
   * Calculate angle between three points
   */
  private calculateAngle(p1: Position, p2: Position, p3: Position): number {
    // Vector from p2 to p1
    const v1 = { x: p1.x - p2.x, y: p1.y - p2.y, z: p1.z - p2.z };

    // Vector from p2 to p3
    const v2 = { x: p3.x - p2.x, y: p3.y - p2.y, z: p3.z - p2.z };

    // Dot product
    const dotProduct = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;

    // Magnitudes
    const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
    const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);

    if (mag1 === 0 || mag2 === 0) return 0;

    // Cosine of angle
    const cosAngle = dotProduct / (mag1 * mag2);
    const clampedCos = Math.max(-1, Math.min(1, cosAngle));

    // Angle in radians
    const angleRad = Math.acos(clampedCos);

    // Convert to degrees
    return (angleRad * 180) / Math.PI;
  }

  /**
   * Detect angles in a pose
   */
  detectAngles(pose: Pose, rig: SkeletonRig): JointAngleMeasurement[] {
    const measurements: JointAngleMeasurement[] = [];

    // For each joint, find connected bones
    for (const jointDef of rig.joints) {
      const jointId = typeof jointDef === 'string' ? jointDef : jointDef.id;
      const centerPos = pose[jointId];

      if (!centerPos) continue;

      // Find bones connected to this joint
      const connectedBones: Array<[string, string]> = [];

      for (const [fromId, toId] of rig.bones) {
        if (fromId === jointId) {
          connectedBones.push([fromId, toId]);
        } else if (toId === jointId) {
          connectedBones.push([toId, fromId]);
        }
      }

      // Calculate angle for each pair of connected bones
      for (let i = 0; i < connectedBones.length; i++) {
        for (let j = i + 1; j < connectedBones.length; j++) {
          const [, to1] = connectedBones[i];
          const [, to2] = connectedBones[j];

          const pos1 = pose[to1];
          const pos2 = pose[to2];

          if (pos1 && pos2) {
            const angle = this.calculateAngle(pos1, centerPos, pos2);

            const measurement: JointAngleMeasurement = {
              jointId,
              angle,
              radians: (angle * Math.PI) / 180,
              fromJoint: to1,
              toJoint: to2,
              timestamp: Date.now(),
            };

            measurements.push(measurement);

            // Store in history
            const key = `${jointId}:${to1}-${to2}`;
            if (!this.angleHistory.has(key)) {
              this.angleHistory.set(key, []);
            }

            const history = this.angleHistory.get(key)!;
            history.push(measurement);

            // Keep history size limited
            if (history.length > this.maxHistorySize) {
              history.shift();
            }
          }
        }
      }
    }

    return measurements;
  }

  /**
   * Set angle constraints for a joint
   */
  setConstraint(joint: string, minDegrees: number, maxDegrees: number): void {
    this.constraints.set(joint, {
      min: minDegrees,
      max: maxDegrees,
    });
  }

  /**
   * Check if angle violates constraints
   */
  checkConstraint(
    jointId: string,
    angle: number
  ): { valid: boolean; message?: string } {
    const constraint = this.constraints.get(jointId);

    if (!constraint) {
      return { valid: true };
    }

    if (angle < constraint.min) {
      return {
        valid: false,
        message: `Angle ${angle.toFixed(1)}° below minimum ${constraint.min}°`,
      };
    }

    if (angle > constraint.max) {
      return {
        valid: false,
        message: `Angle ${angle.toFixed(1)}° exceeds maximum ${constraint.max}°`,
      };
    }

    return { valid: true };
  }

  /**
   * Get angle history for a joint
   */
  getHistory(jointId: string, fromJoint?: string, toJoint?: string): AngleHistoryEntry | null {
    const key = fromJoint && toJoint ? `${jointId}:${fromJoint}-${toJoint}` : null;

    if (key) {
      const angles = this.angleHistory.get(key);
      if (!angles || angles.length === 0) return null;

      const values = angles.map((m) => m.angle);
      return {
        joint: jointId,
        angles,
        minAngle: Math.min(...values),
        maxAngle: Math.max(...values),
        avgAngle: values.reduce((a, b) => a + b, 0) / values.length,
      };
    }

    // Get all angles for this joint
    const allAngles: JointAngleMeasurement[] = [];
    for (const [k, v] of this.angleHistory) {
      if (k.startsWith(`${jointId}:`)) {
        allAngles.push(...v);
      }
    }

    if (allAngles.length === 0) return null;

    const values = allAngles.map((m) => m.angle);
    return {
      joint: jointId,
      angles: allAngles,
      minAngle: Math.min(...values),
      maxAngle: Math.max(...values),
      avgAngle: values.reduce((a, b) => a + b, 0) / values.length,
    };
  }

  /**
   * Clear angle history
   */
  clearHistory(): void {
    this.angleHistory.clear();
  }

  /**
   * Set maximum history size
   */
  setMaxHistorySize(size: number): void {
    this.maxHistorySize = Math.max(10, size);
  }

  /**
   * Get summary of angle ranges
   */
  getSummary(): string {
    if (this.angleHistory.size === 0) return 'No angle data collected';

    const lines: string[] = [];
    for (const [key, measurements] of this.angleHistory) {
      if (measurements.length > 0) {
        const angles = measurements.map((m) => m.angle);
        const min = Math.min(...angles);
        const max = Math.max(...angles);
        const avg = angles.reduce((a, b) => a + b, 0) / angles.length;

        lines.push(`${key}: ${min.toFixed(1)}° - ${max.toFixed(1)}° (avg ${avg.toFixed(1)}°)`);
      }
    }

    return lines.join('\n');
  }
}
