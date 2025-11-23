/**
 * PoseV v1.0 - Enterprise Biomechanical Animation SDK
 * Main entry point for the library
 * 
 * @packageDocumentation
 */

// Core exports
export { PoseVCore, type PoseVCoreConfig } from './core/engine.js';
export {
  EngineState,
  type Vector3,
  type Keyframe,
  type MovementJSON,
  type AssetManifest,
  type PerformanceMetrics,
  type PlaybackState,
} from './core/types.js';
export { CONSTANTS, DEFAULT_CONFIG } from './core/constants.js';

// State Machine
export {
  StateMachine,
  type StateChangeListener,
  type StateChangeEvent,
  type StateTransition,
  type StateGuard,
  type OnStateEnter,
  type OnStateExit,
  type ErrorRecoveryHandler,
} from './state-machine/state-machine.js';

// Event System
export {
  EventEmitter,
  type EventType,
  type EventPayloadMap,
} from './event/event-emitter.js';

// Plugin System
export {
  PluginManager,
  type PoseVPlugin,
  type PluginContext,
  type FrameData,
} from './plugin/plugin-manager.js';

// Asset Management
export { AssetManager } from './asset/asset-manager.js';

// Rig System
export {
  RigManager,
  StandardHumanRig,
  CompactHumanRig,
  validateRig,
  assertValidRig,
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
  type SkeletonRig,
  type JointDef,
  type JointConstraint,
  type BoneInfo,
  type HierarchyNode,
  type RigValidationResult,
} from './rig/index.js';

// Movement System
export {
  validateMovement,
  assertValidMovement,
  type Position,
  type Pose,
  type Keyframe as MovementKeyframe,
  type Movement,
  type MovementMetadata,
  type InterpolationMode,
  type MovementValidationResult,
  type MovementValidationOptions,
  type BoneLengthData,
} from './movement/index.js';

// Animation System
export {
  AnimationEngine,
  PlaybackState as AnimationPlaybackState,
  type FrameUpdate,
  type AnimationMetrics,
  type Timeline,
} from './animation/index.js';

// Renderer System
export {
  Canvas2DRenderer,
  type Renderer,
  type BoneSegment,
  type JointMarker,
  type MuscleGroup,
  type RenderConfig,
} from './plugins/renderer/index.js';

// Debug System (Optional, production-safe)
export {
  DebugOverlay,
  BoneValidator,
  JointAngleDetector,
  MuscleActivationVisualizer,
  FrameStepper,
  type DebugStats,
  type BoneIssue,
  type BoneValidationReport,
  type JointAngleMeasurement,
  type AngleHistoryEntry,
  type MuscleActivation,
  type ActivationHeatmapEntry,
  type StepMode,
} from './debug/index.js';

// Vue Integration (Optional, framework-agnostic core)
export { default as PoseVVueComponent } from './vue/components/PoseV.vue.js';
export { usePoseV } from './vue/composables/usePoseV.js';
export type { PoseVProps, PoseVEmits } from './vue/components/PoseV.vue.js';
export type { PoseVState } from './vue/composables/usePoseV.js';

/**
 * Version string for diagnostics and logging
 */
export const VERSION = '1.0.0';

/**
 * Get library version
 */
export function getVersion(): string {
  return VERSION;
}
