/**
 * Rig and Skeleton Type Definitions
 */

/**
 * Constraint limits for a joint
 */
export interface JointConstraint {
  minAngle?: number;
  maxAngle?: number;
  mass?: number;
}

/**
 * Individual joint definition with metadata
 */
export interface JointDef {
  id: string;
  parent?: string;
  constraints?: JointConstraint;
  metadata?: Record<string, unknown>;
}

/**
 * Enhanced skeleton rig definition
 * Includes joints and bones with full metadata
 */
export interface SkeletonRig {
  id: string;
  version?: string;
  joints: JointDef[];
  bones: Array<[string, string]>;
  rootJoint: string;
  metadata?: {
    name?: string;
    description?: string;
    author?: string;
    createdAt?: string;
    tags?: string[];
  };
}

/**
 * Bone definition with computed properties
 */
export interface BoneInfo {
  from: string;
  to: string;
  length?: number;
  direction?: [number, number, number];
}

/**
 * Hierarchy node for bone tree traversal
 */
export interface HierarchyNode {
  jointId: string;
  parent: HierarchyNode | null;
  children: HierarchyNode[];
  depth: number;
  bone?: BoneInfo;
}

/**
 * Rig validation result
 */
export interface RigValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}
