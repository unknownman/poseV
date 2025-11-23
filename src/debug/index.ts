/**
 * Debug Module
 * Optional debugging and visualization tools
 * Safe for production - all features are opt-in
 */

export { DebugOverlay, type DebugStats } from './overlay.js';

export {
  BoneValidator,
  type BoneIssue,
  type BoneValidationReport,
} from './validators/bone-validator.js';

export {
  JointAngleDetector,
  type JointAngleMeasurement,
  type AngleHistoryEntry,
} from './validators/angle-detector.js';

export {
  MuscleActivationVisualizer,
  type MuscleActivation,
  type ActivationHeatmapEntry,
} from './visualizers/muscle-activation.js';

export { FrameStepper, type StepMode } from './frame-stepper.js';
