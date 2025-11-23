/**
 * Movement Validation Logic
 * Validates movement data for biomechanical correctness
 */

import type {
  Movement,
  MovementValidationResult,
  MovementValidationOptions,
  BoneLengthData,
} from './types.js';
import type { SkeletonRig } from '../rig/types.js';
import { CONSTANTS } from '../core/constants.js';

/**
 * Calculate Euclidean distance between positions
 */
function distance(
  p1: { x: number; y: number; z: number },
  p2: { x: number; y: number; z: number }
): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dz = p2.z - p1.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Validate a movement against a rig
 */
export function validateMovement(
  movement: unknown,
  rig?: SkeletonRig,
  options: MovementValidationOptions = {}
): MovementValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!movement || typeof movement !== 'object') {
    errors.push('Movement must be an object');
    return { valid: false, errors, warnings };
  }

  const m = movement as Record<string, unknown>;

  // Validate required fields
  if (typeof m.id !== 'string' || !m.id) {
    errors.push('Movement must have a non-empty string "id"');
  }

  if (typeof m.rigId !== 'string' || !m.rigId) {
    errors.push('Movement must have a non-empty string "rigId"');
  }

  if (typeof m.duration !== 'number' || m.duration <= 0) {
    errors.push('Movement must have a positive number "duration"');
  }

  if (!Array.isArray(m.keyframes)) {
    errors.push('Movement must have a "keyframes" array');
    return { valid: false, errors, warnings };
  }

  // Validate keyframe count
  if (m.keyframes.length === 0) {
    errors.push('Movement must have at least 1 keyframe');
  }

  if (m.keyframes.length > CONSTANTS.MAX_KEYFRAMES) {
    errors.push(
      `Movement exceeds maximum keyframes (${CONSTANTS.MAX_KEYFRAMES}). Found: ${m.keyframes.length}`
    );
  }

  // Validate duration limit
  if (typeof m.duration === 'number' && m.duration > CONSTANTS.MAX_MOVEMENT_DURATION) {
    errors.push(
      `Movement duration exceeds maximum (${CONSTANTS.MAX_MOVEMENT_DURATION}ms). Found: ${m.duration}ms`
    );
  }

  // Get rig joints for validation
  const rigJoints = options.rigJoints || (rig ? rig.joints.map((j) => j.id) : undefined);
  const rigJointSet = rigJoints ? new Set(rigJoints) : undefined;

  // Validate keyframes
  let previousTime = -1;
  const keyframesArray = m.keyframes as unknown[];

  for (let i = 0; i < keyframesArray.length; i++) {
    const kf = keyframesArray[i];
    if (!kf || typeof kf !== 'object') {
      errors.push(`Keyframe at index ${i} must be an object`);
      continue;
    }

    const k = kf as Record<string, unknown>;

    // Validate time
    if (typeof k.time !== 'number') {
      errors.push(`Keyframe ${i}: "time" must be a number`);
      continue;
    }

    const time = k.time as number;
    if (time < 0 || time > (m.duration as number)) {
      errors.push(
        `Keyframe ${i}: time (${time}ms) out of bounds [0, ${m.duration}ms]`
      );
    }

    // Check monotonic increasing
    if (time <= previousTime) {
      errors.push(`Keyframe ${i}: time must be strictly increasing (got ${time}, previous ${previousTime})`);
    }
    previousTime = time;

    // Validate pose
    if (!k.pose || typeof k.pose !== 'object') {
      errors.push(`Keyframe ${i}: "pose" must be an object`);
      continue;
    }

    const pose = k.pose as Record<string, unknown>;

    // Check for prototype pollution vectors
    if (
      '__proto__' in pose ||
      'constructor' in pose ||
      'prototype' in pose
    ) {
      errors.push(
        `Keyframe ${i}: contains forbidden keys (__proto__, constructor, prototype)`
      );
    }

    // Validate joints in pose
    for (const [jointId, position] of Object.entries(pose)) {
      // Check joint exists in rig
      if (rigJointSet && !rigJointSet.has(jointId)) {
        if (options.strictRigMatch) {
          errors.push(`Keyframe ${i}: joint "${jointId}" not found in rig`);
        } else {
          warnings.push(`Keyframe ${i}: joint "${jointId}" not found in rig`);
        }
      }

      // Validate position structure
      if (!position || typeof position !== 'object') {
        errors.push(`Keyframe ${i}: position for joint "${jointId}" must be an object`);
        continue;
      }

      const pos = position as Record<string, unknown>;
      if (
        typeof pos.x !== 'number' ||
        typeof pos.y !== 'number' ||
        typeof pos.z !== 'number'
      ) {
        errors.push(
          `Keyframe ${i}: position for joint "${jointId}" must have numeric x, y, z`
        );
      }

      // Check for NaN or infinite values
      if (
        typeof pos.x === 'number' &&
        (isNaN(pos.x) || !isFinite(pos.x))
      ) {
        errors.push(`Keyframe ${i}: position for joint "${jointId}" has invalid x value`);
      }
      if (
        typeof pos.y === 'number' &&
        (isNaN(pos.y) || !isFinite(pos.y))
      ) {
        errors.push(`Keyframe ${i}: position for joint "${jointId}" has invalid y value`);
      }
      if (
        typeof pos.z === 'number' &&
        (isNaN(pos.z) || !isFinite(pos.z))
      ) {
        errors.push(`Keyframe ${i}: position for joint "${jointId}" has invalid z value`);
      }
    }
  }

  // Validate bone lengths if rig provided and requested
  if (options.checkBoneLengths && rig && m.keyframes.length > 0) {
    const boneLengthIssues = validateBoneLengths(
      movement as Movement,
      rig,
      options.boneLengthTolerance ?? 0.15
    );

    for (const issue of boneLengthIssues) {
      warnings.push(
        `Keyframe ${issue.keyframeIndex}: bone [${issue.bone[0]}, ${issue.bone[1]}] ` +
          `length variance ${(issue.variance * 100).toFixed(1)}%`
      );
    }
  }

  // Validate rig match
  if (rig && m.rigId !== rig.id && options.strictRigMatch) {
    warnings.push(
      `Movement rigId "${m.rigId}" doesn't match loaded rig "${rig.id}"`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate bone lengths across keyframes
 * Detects major discrepancies that suggest data corruption
 */
function validateBoneLengths(
  movement: Movement,
  rig: SkeletonRig,
  tolerancePercent: number
): BoneLengthData[] {
  const issues: BoneLengthData[] = [];

  // Calculate reference bone lengths from first keyframe
  const boneLengths = new Map<string, number>();
  const firstPose = movement.keyframes[0].pose;

  for (const [from, to] of rig.bones) {
    const fromPos = firstPose[from];
    const toPos = firstPose[to];

    if (fromPos && toPos) {
      const len = distance(fromPos, toPos);
      boneLengths.set(`${from}-${to}`, len);
    }
  }

  // Check each keyframe
  for (let i = 1; i < movement.keyframes.length; i++) {
    const pose = movement.keyframes[i].pose;

    for (const [from, to] of rig.bones) {
      const fromPos = pose[from];
      const toPos = pose[to];

      if (!fromPos || !toPos) continue;

      const refLength = boneLengths.get(`${from}-${to}`);
      if (!refLength || refLength === 0) continue;

      const actualLength = distance(fromPos, toPos);
      const variance = Math.abs(actualLength - refLength) / refLength;

      if (variance > tolerancePercent) {
        issues.push({
          bone: [from, to],
          keyframeIndex: i,
          expectedLength: refLength,
          actualLength,
          variance,
        });
      }
    }
  }

  return issues;
}

/**
 * Validate a movement and throw if invalid
 */
export function assertValidMovement(
  movement: unknown,
  rig?: SkeletonRig,
  options?: MovementValidationOptions
): asserts movement is Movement {
  const result = validateMovement(movement, rig, options);
  if (!result.valid) {
    throw new Error(`Invalid movement: ${result.errors.join('; ')}`);
  }
}
