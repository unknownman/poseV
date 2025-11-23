/**
 * Movement System
 * Validates and manages animation movement data
 */

export type {
  Position,
  Pose,
  Keyframe,
  Movement,
  MovementMetadata,
  InterpolationMode,
  MovementValidationResult,
  MovementValidationOptions,
  BoneLengthData,
} from './types.js';

export { validateMovement, assertValidMovement } from './validator.js';
