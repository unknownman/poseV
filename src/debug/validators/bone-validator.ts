/**
 * Bone Integrity Validator
 * Detects anatomical anomalies in skeletal poses
 */

import type { Pose } from '../../movement/types.js';
import type { SkeletonRig } from '../../rig/types.js';

/**
 * Bone integrity issue
 */
export interface BoneIssue {
  type: 'missing_joint' | 'invalid_length' | 'disconnected' | 'nan' | 'infinite';
  boneId: string;
  fromJoint: string;
  toJoint: string;
  message: string;
  severity: 'warning' | 'error';
  value?: number;
  expected?: number;
  tolerance?: number;
}

/**
 * Bone validation report
 */
export interface BoneValidationReport {
  valid: boolean;
  timestamp: number;
  totalBones: number;
  issueCount: number;
  issues: BoneIssue[];
  warnings: BoneIssue[];
  averageBoneLength: number;
}

/**
 * Bone Integrity Validator
 */
export class BoneValidator {
  private baselineLengths: Map<string, number> = new Map();
  private tolerance: number = 0.15; // 15% variance
  private checkNaN: boolean = true;
  private lastReport: BoneValidationReport | null = null;

  /**
   * Set bone length tolerance (0-1, default 0.15 = 15%)
   */
  setTolerance(tolerance: number): void {
    this.tolerance = Math.max(0, Math.min(1, tolerance));
  }

  /**
   * Enable/disable NaN/Infinity checks
   */
  setCheckNaN(enabled: boolean): void {
    this.checkNaN = enabled;
  }

  /**
   * Set baseline lengths from a known-good pose
   */
  setBaseline(pose: Pose, rig: SkeletonRig): void {
    this.baselineLengths.clear();

    for (const [fromId, toId] of rig.bones) {
      const boneId = `${fromId}-${toId}`;
      const fromPos = pose[fromId];
      const toPos = pose[toId];

      if (fromPos && toPos) {
        const dx = toPos.x - fromPos.x;
        const dy = toPos.y - fromPos.y;
        const dz = toPos.z - fromPos.z;
        const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
        this.baselineLengths.set(boneId, length);
      }
    }
  }

  /**
   * Validate a pose
   */
  validate(pose: Pose, rig: SkeletonRig): BoneValidationReport {
    const issues: BoneIssue[] = [];
    const warnings: BoneIssue[] = [];
    let totalLength = 0;
    let validBones = 0;

    for (const [fromId, toId] of rig.bones) {
      const boneId = `${fromId}-${toId}`;
      const fromPos = pose[fromId];
      const toPos = pose[toId];

      // Check for missing joints
      if (!fromPos) {
        issues.push({
          type: 'missing_joint',
          boneId,
          fromJoint: fromId,
          toJoint: toId,
          message: `Start joint "${fromId}" missing from pose`,
          severity: 'error',
        });
        continue;
      }

      if (!toPos) {
        issues.push({
          type: 'missing_joint',
          boneId,
          fromJoint: fromId,
          toJoint: toId,
          message: `End joint "${toId}" missing from pose`,
          severity: 'error',
        });
        continue;
      }

      // Check for NaN/Infinity
      if (this.checkNaN) {
        const hasNaN =
          !isFinite(fromPos.x) ||
          !isFinite(fromPos.y) ||
          !isFinite(fromPos.z) ||
          !isFinite(toPos.x) ||
          !isFinite(toPos.y) ||
          !isFinite(toPos.z);

        if (hasNaN) {
          issues.push({
            type: 'nan',
            boneId,
            fromJoint: fromId,
            toJoint: toId,
            message: `Bone contains NaN or Infinity values`,
            severity: 'error',
          });
          continue;
        }
      }

      // Calculate length
      const dx = toPos.x - fromPos.x;
      const dy = toPos.y - fromPos.y;
      const dz = toPos.z - fromPos.z;
      const length = Math.sqrt(dx * dx + dy * dy + dz * dz);

      totalLength += length;
      validBones++;

      // Check against baseline
      if (this.baselineLengths.size > 0) {
        const baseline = this.baselineLengths.get(boneId);

        if (baseline) {
          const variance = Math.abs(length - baseline) / baseline;

          if (variance > this.tolerance) {
            const issue: BoneIssue = {
              type: 'invalid_length',
              boneId,
              fromJoint: fromId,
              toJoint: toId,
              message: `Bone length variance ${(variance * 100).toFixed(1)}% exceeds tolerance ${(this.tolerance * 100).toFixed(1)}%`,
              severity: variance > this.tolerance * 2 ? 'error' : 'warning',
              value: length,
              expected: baseline,
              tolerance: this.tolerance,
            };

            if (issue.severity === 'error') {
              issues.push(issue);
            } else {
              warnings.push(issue);
            }
          }
        }
      }
    }

    // Check for disconnected bones (bones where start or end joint isn't in rig)
    const validJointIds = new Set(rig.joints.map((j) => (typeof j === 'string' ? j : j.id)));

    for (const [fromId, toId] of rig.bones) {
      if (!validJointIds.has(fromId) || !validJointIds.has(toId)) {
        const boneId = `${fromId}-${toId}`;
        issues.push({
          type: 'disconnected',
          boneId,
          fromJoint: fromId,
          toJoint: toId,
          message: `Bone references invalid joint(s)`,
          severity: 'error',
        });
      }
    }

    const avgLength = validBones > 0 ? totalLength / validBones : 0;

    const report: BoneValidationReport = {
      valid: issues.length === 0,
      timestamp: Date.now(),
      totalBones: rig.bones.length,
      issueCount: issues.length,
      issues,
      warnings,
      averageBoneLength: avgLength,
    };

    this.lastReport = report;
    return report;
  }

  /**
   * Get last validation report
   */
  getLastReport(): BoneValidationReport | null {
    return this.lastReport;
  }

  /**
   * Get summary of issues
   */
  getSummary(): string {
    if (!this.lastReport) return 'No validation performed';

    const lines = [
      `Bones: ${this.lastReport.totalBones}`,
      `Issues: ${this.lastReport.issueCount}`,
      `Valid: ${this.lastReport.valid ? 'YES' : 'NO'}`,
      `Avg Length: ${this.lastReport.averageBoneLength.toFixed(2)}`,
    ];

    if (this.lastReport.warnings.length > 0) {
      lines.push(`Warnings: ${this.lastReport.warnings.length}`);
    }

    return lines.join(' | ');
  }
}
