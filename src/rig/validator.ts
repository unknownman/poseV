/**
 * Rig Validation Logic
 * Validates skeleton rigs for biomechanical correctness
 */

import type { SkeletonRig, RigValidationResult } from './types.js';
import { CONSTANTS } from '../core/constants.js';

/**
 * Validate a skeleton rig
 * Checks structural integrity, joint counts, bone references
 */
export function validateRig(rig: unknown): RigValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rig || typeof rig !== 'object') {
    errors.push('Rig must be an object');
    return { valid: false, errors, warnings };
  }

  const r = rig as Record<string, unknown>;

  // Check required fields
  if (typeof r.id !== 'string' || !r.id) {
    errors.push('Rig must have a non-empty string "id"');
  }

  if (!Array.isArray(r.joints)) {
    errors.push('Rig must have a "joints" array');
    return { valid: false, errors, warnings };
  }

  if (!Array.isArray(r.bones)) {
    errors.push('Rig must have a "bones" array');
    return { valid: false, errors, warnings };
  }

  if (typeof r.rootJoint !== 'string' || !r.rootJoint) {
    errors.push('Rig must have a non-empty string "rootJoint"');
  }

  // Validate joint count
  if (r.joints.length === 0) {
    errors.push('Rig must have at least 1 joint');
  }

  if (r.joints.length > CONSTANTS.MAX_JOINTS) {
    errors.push(
      `Rig exceeds maximum joint count (${CONSTANTS.MAX_JOINTS}). Found: ${r.joints.length}`
    );
  }

  // Validate joints structure
  const jointIds = new Set<string>();
  for (let i = 0; i < r.joints.length; i++) {
    const joint = r.joints[i];
    if (!joint || typeof joint !== 'object') {
      errors.push(`Joint at index ${i} must be an object`);
      continue;
    }

    const j = joint as Record<string, unknown>;
    if (typeof j.id !== 'string' || !j.id) {
      errors.push(`Joint at index ${i} must have a non-empty string "id"`);
      continue;
    }

    const jointId = j.id as string;
    if (jointIds.has(jointId)) {
      errors.push(`Duplicate joint id: "${jointId}"`);
    }
    jointIds.add(jointId);

    // Validate parent reference
    if (j.parent !== undefined && j.parent !== null) {
      if (typeof j.parent !== 'string') {
        errors.push(`Joint "${jointId}" has invalid parent (must be string)`);
      }
    }
  }

  // Validate bones structure
  if (r.bones.length === 0) {
    warnings.push('Rig has no bones (disconnected skeleton)');
  }

  for (let i = 0; i < r.bones.length; i++) {
    const bone = r.bones[i];
    if (!Array.isArray(bone) || bone.length !== 2) {
      errors.push(`Bone at index ${i} must be a [from, to] pair`);
      continue;
    }

    const [from, to] = bone as [unknown, unknown];
    if (typeof from !== 'string' || !from) {
      errors.push(`Bone at index ${i}: "from" must be a non-empty string`);
    }
    if (typeof to !== 'string' || !to) {
      errors.push(`Bone at index ${i}: "to" must be a non-empty string`);
    }

    // Check bone endpoints exist
    if (jointIds.size > 0) {
      if (typeof from === 'string' && !jointIds.has(from)) {
        errors.push(`Bone references unknown joint: "${from}"`);
      }
      if (typeof to === 'string' && !jointIds.has(to)) {
        errors.push(`Bone references unknown joint: "${to}"`);
      }
    }
  }

  // Validate root joint exists
  if (typeof r.rootJoint === 'string' && !jointIds.has(r.rootJoint)) {
    errors.push(`Root joint "${r.rootJoint}" not found in joints list`);
  }

  // Validate hierarchy consistency
  if (jointIds.size > 0) {
    const parentMap = new Map<string, string>();
    for (const joint of r.joints as Array<Record<string, unknown>>) {
      const id = joint.id as string;
      if (joint.parent && typeof joint.parent === 'string') {
        parentMap.set(id, joint.parent as string);

        // Check parent exists
        if (!jointIds.has(joint.parent as string)) {
          errors.push(`Joint "${id}" references non-existent parent "${joint.parent}"`);
        }
      }
    }

    // Check for cycles in parent chain
    const visited = new Set<string>();
    for (const [jointId, parent] of parentMap.entries()) {
      let current: string | undefined = parent;
      visited.clear();

      while (current) {
        if (visited.has(current)) {
          errors.push(`Circular parent reference detected: ${jointId}`);
          break;
        }
        visited.add(current);
        current = parentMap.get(current);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate a rig and throw if invalid
 */
export function assertValidRig(rig: unknown): asserts rig is SkeletonRig {
  const result = validateRig(rig);
  if (!result.valid) {
    throw new Error(`Invalid rig: ${result.errors.join('; ')}`);
  }
}
