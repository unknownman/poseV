/**
 * Rig Module Entry Point
 * Exports all rig-related types and utilities
 */

export { RigManager } from './rig-manager.js';
export { StandardHumanRig, CompactHumanRig } from './standard-rigs.js';
export { validateRig, assertValidRig } from './validator.js';
export {
  buildHierarchy,
  getAncestors,
  getDescendants,
  getBoneInfo,
  getConnectedBones,
  getChildren,
  getParent,
  isAncestor,
  getJointsAtDepth,
  getMaxDepth,
  getLeafNodes,
  getBreadthFirstOrder,
  getDepthFirstOrder,
  findPath,
} from './hierarchy.js';

export type { SkeletonRig, JointDef, JointConstraint, BoneInfo, HierarchyNode, RigValidationResult } from './types.js';
