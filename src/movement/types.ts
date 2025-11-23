/**
 * Movement Type Definitions
 */

/**
 * 3D position in space
 */
export interface Position {
  x: number;
  y: number;
  z: number;
}

/**
 * Single pose (all joint positions at a moment in time)
 */
export type Pose = Record<string, Position>;

/**
 * Interpolation method between keyframes
 */
export type InterpolationMode = 'linear' | 'cubic' | 'custom';

/**
 * Single keyframe in animation sequence
 */
export interface Keyframe {
  time: number;
  pose: Pose;
}

/**
 * Movement metadata
 */
export interface MovementMetadata {
  name?: string;
  description?: string;
  tags?: string[];
  author?: string;
  createdAt?: string;
  modifiedAt?: string;
}

/**
 * Complete movement definition
 */
export interface Movement {
  id: string;
  rigId: string;
  duration: number;
  keyframes: Keyframe[];
  interpolation?: InterpolationMode;
  metadata?: MovementMetadata;
}

/**
 * Movement validation result
 */
export interface MovementValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Movement validation options
 */
export interface MovementValidationOptions {
  rigJoints?: string[];
  strictRigMatch?: boolean;
  checkBoneLengths?: boolean;
  boneLengthTolerance?: number;
}

/**
 * Bone length information
 */
export interface BoneLengthData {
  bone: [string, string];
  keyframeIndex: number;
  expectedLength?: number;
  actualLength: number;
  variance: number;
}
