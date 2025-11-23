# PoseV Core Implementation Guide

## Overview

This document describes the core implementations of PoseV v1.0:
- **PoseVCore** — Main engine orchestrator
- **PluginManager** — Plugin lifecycle management
- **EventEmitter** — Typed event bus
- **AssetManager** — Asset loading and caching

---

## PoseVCore

### Purpose
Main orchestrator that coordinates all engine subsystems and provides the public API for biomechanical animation.

### Key Responsibilities
1. **Lifecycle Management** — Initialize, dispose, manage state transitions
2. **Playback Control** — play(), pause(), seek(), stop()
3. **Asset Loading** — Delegate to AssetManager
4. **Plugin System** — Coordinate with PluginManager
5. **Event Emission** — Broadcast lifecycle events

### Architecture

```
PoseVCore
├── StateMachine (FSM state tracking)
├── EventEmitter (event bus)
├── PluginManager (plugin lifecycle)
├── AssetManager (asset caching)
└── Animation Loop (requestAnimationFrame)
```

### State Machine

```
IDLE → LOADING → READY ⟷ PLAYING
                  ↓       ↓
                PAUSED ←→ READY
  ↓
  ERROR → (IDLE | DISPOSED)
  
DISPOSED (terminal state)
```

### API Methods

#### Initialization
```typescript
const pose = new PoseVCore(config);
```

#### Plugin Management
```typescript
await pose.use(plugin);  // Install plugin
```

#### Asset Management
```typescript
await pose.assets.preload([
  { id: 'squat', src: '/moves/squat.json', type: 'movement' }
]);

const movement = pose.assets.getAsset('squat');
```

#### Playback Control
```typescript
await pose.load('squat');      // Load movement
await pose.play();             // Start animation
pose.pause();                  // Freeze animation
pose.seek(5000);               // Jump to 5s
pose.stop();                   // Reset to start
pose.setPlaybackSpeed(2.0);    // 2x speed
```

#### State & Metrics
```typescript
pose.getState();               // Current EngineState
pose.getCurrentTime();         // Current playback time (ms)
pose.getDuration();            // Total movement duration (ms)
pose.getPlaybackSpeed();       // Current playback speed
```

#### Cleanup
```typescript
await pose.dispose();          // Clean up all resources
```

### Event Emission

PoseVCore emits the following events via `pose.on()`:

| Event | Payload | When |
| :--- | :--- | :--- |
| `stateChange` | `{ fromState, toState }` | State transition |
| `frameUpdate` | `{ currentTime, duration, progress }` | Each animation frame |
| `movementStart` | `{ movementId, duration }` | Movement loaded |
| `movementEnd` | `{ movementId }` | Animation completes |
| `movementLoop` | `{ movementId, loopCount }` | Loop boundary |
| `error` | `{ code, message, details }` | Error occurs |
| `assetLoaded` | `{ assetId, type }` | Asset cached |
| `pluginInstalled` | `{ pluginId, version }` | Plugin installed |

---

## PluginManager

### Purpose
Manages plugin lifecycle: registration, installation, dependency validation, destruction.

### Key Features
1. **Registration** — Track installed plugins
2. **Dependency Validation** — Ensure plugins have dependencies before install
3. **Context Provision** — Provide plugins access to engine and events
4. **Lifecycle Hooks** — Call install() and destroy() at right times
5. **Error Isolation** — Prevent plugin errors from crashing engine

### Plugin Interface

```typescript
interface PoseVPlugin {
  id: string;                    // Unique identifier
  version: string;               // Semantic version
  dependencies?: string[];       // Plugin IDs this depends on
  
  install(context: PluginContext): void | Promise<void>;
  destroy?(): void | Promise<void>;
  
  // Optional middleware hooks
  onBeforeFrame?(data: FrameData): FrameData;
  onStateChange?(old: string, new: string): void;
}
```

### Installation Flow

```
1. Validate uniqueness (not already installed)
2. Validate plugin limit (< MAX_PLUGINS)
3. Validate dependencies (all exist)
4. Register in plugin map
5. Call install() hook
6. Emit 'pluginInstalled' event
7. On failure: unregister and throw
```

### Dependency Example

```typescript
class PhysicsPlugin implements PoseVPlugin {
  id = 'physics-engine';
  version = '1.0.0';
  dependencies = ['renderer'];  // Requires renderer plugin first
  
  install(context: PluginContext) {
    // Physics constraints only make sense after rendering
  }
}

// Installation order matters:
await pose.use(new RendererPlugin());
await pose.use(new PhysicsPlugin());  // OK
```

### API Methods

```typescript
const manager = pose.plugins;

await manager.install(plugin);        // Install plugin
await manager.uninstall('plugin-id'); // Uninstall
manager.getPlugin('plugin-id');       // Get installed plugin
manager.hasPlugin('plugin-id');       // Check if installed
manager.getPlugins();                 // Get all plugins
manager.getPluginCount();             // Plugin count
```

---

## EventEmitter

### Purpose
Typed event bus ensuring type safety across all engine events.

### Key Features
1. **Type Safety** — Event types and payloads validated at compile time
2. **Listener Management** — Subscribe/unsubscribe with easy cleanup
3. **Error Isolation** — Listener errors don't crash other listeners
4. **One-Time Subscriptions** — Built-in `once()` method
5. **Debug Support** — Query listener counts

### Event Type System

```typescript
type EventType = 
  | 'stateChange' 
  | 'frameUpdate' 
  | 'movementStart' 
  | 'movementEnd' 
  | 'error' 
  | ...;

interface EventPayloadMap {
  stateChange: { fromState: string; toState: string };
  frameUpdate: { currentTime: number; duration: number; progress: number };
  error: { code: string; message: string; details?: unknown };
  // ...
}
```

### API Methods

```typescript
// Subscribe to event
const unsubscribe = emitter.on('frameUpdate', (payload) => {
  console.log(`Progress: ${payload.progress * 100}%`);
});

// Unsubscribe
unsubscribe();

// Subscribe once
emitter.once('movementEnd', () => {
  console.log('Animation finished!');
});

// Emit event (internal use)
emitter.emit('frameUpdate', {
  currentTime: 1000,
  duration: 5000,
  progress: 0.2,
});

// Get listener count (debug)
const count = emitter.listenerCount('frameUpdate');

// Clear all listeners
emitter.removeAllListeners();
```

---

## AssetManager

### Purpose
Load, cache, validate, and manage animation movements and skeleton rigs.

### Key Features
1. **Concurrent Loading** — Load multiple assets in parallel
2. **Caching** — Avoid redundant parses and fetches
3. **Deduplication** — Multiple load requests wait for same promise
4. **Security** — Sanitize JSON, enforce size limits
5. **Validation** — Schema validation for movements and rigs
6. **Timeout Protection** — Fetch and parse timeouts

### Security & Validation

#### Sanitization
- Strips `__proto__`, `constructor`, `prototype` keys (prototype pollution)
- No `eval()` or `Function()` used
- `JSON.parse()` only

#### Limits
- Max 10,000 keyframes per movement
- Max 500 joints per rig
- Max 5 minute duration per movement
- 30s fetch timeout
- 5s parse timeout

#### Movement Validation
```typescript
interface MovementJSON {
  id: string;              // Required, string
  rigId: string;           // Required, must match loaded rig
  duration: number;        // Required, > 0
  keyframes: Keyframe[];   // Required, array
  keyframes[].time: number; // 0 ≤ time ≤ duration
  keyframes[].pose: Record<string, Vector3>; // Joint poses
}
```

#### Rig Validation
```typescript
interface SkeletonRig {
  id: string;              // Required, string
  joints: string[];        // Required, array, ≤500 items
  bones: [string, string][]; // Required, both joints must exist
  rootJoint: string;       // Required, must be in joints
}
```

### Loading Flow

```
1. Check cache (return if cached)
2. Check loading promises (return if already loading)
3. Fetch with timeout
4. Parse JSON with timeout
5. Sanitize JSON
6. Validate schema (movement or rig)
7. Cache result
8. Emit 'assetLoaded' event
9. On failure: emit 'assetFailed' and throw
```

### API Methods

```typescript
const manager = pose.assets;

// Preload multiple assets concurrently
await manager.preload(
  [
    { id: 'squat', src: '/moves/squat.json', type: 'movement' },
    { id: 'lunge', src: '/moves/lunge.json', type: 'movement' },
  ],
  (loaded, total) => console.log(`${loaded}/${total}`)
);

// Get cached asset
const movement = manager.getAsset<MovementJSON>('squat');

// Check if loaded
const isLoaded = manager.hasAsset('squat');

// Get all asset IDs
const ids = manager.getAssetIds();

// Clear specific asset
manager.clearAsset('squat');

// Clear all assets
manager.clear();

// Debug stats
const stats = manager.getStats();
// { assetCount: 2, loadingCount: 0, cacheSize: 12345 }
```

---

## Integration Example

```typescript
import { PoseVCore, EngineState } from 'posev';
import { Canvas2DRenderer } from '@posev/plugin-canvas2d';

// Create engine
const pose = new PoseVCore({
  playbackSpeed: 1.0,
  loop: false,
  profiling: true,
});

// Install renderer plugin
await pose.use(new Canvas2DRenderer({
  canvas: document.getElementById('canvas'),
}));

// Subscribe to events
pose.on('stateChange', ({ fromState, toState }) => {
  console.log(`${fromState} → ${toState}`);
});

pose.on('frameUpdate', ({ progress }) => {
  console.log(`Progress: ${(progress * 100).toFixed(1)}%`);
});

// Preload movements and rigs
await pose.assets.preload([
  { id: 'std-human', src: '/rigs/standard-human.json', type: 'rig' },
  { id: 'squat', src: '/moves/squat.json', type: 'movement' },
]);

// Load and play
await pose.load('squat');
await pose.play();

// Cleanup when done
pose.on('movementEnd', async () => {
  await pose.dispose();
});
```

---

## Summary

| Module | Responsibility |
| :--- | :--- |
| **PoseVCore** | Lifecycle, playback, state machine, event hub |
| **PluginManager** | Plugin registry, dependency validation, lifecycle hooks |
| **EventEmitter** | Typed event bus with listener management |
| **AssetManager** | Concurrent loading, caching, validation, sanitization |
| **Rig System** | Skeleton definitions, hierarchy utilities, validation |
| **Movement System** | Movement data validation, bone length detection, rig matching |

All modules follow **SOLID principles** and **clean architecture**, ensuring extensibility and maintainability.

---

## Movement System Implementation

### Purpose
Validates skeletal animation data (movements) against rig definitions, ensuring biomechanical correctness and detecting data anomalies.

### Components

#### 1. movement.schema.json (JSON Schema)
- **AJV-compatible** Draft 7 JSON Schema
- **Security hardening**: `additionalProperties: false` throughout
- **Hard limits**: 10k keyframes max, 5min duration max
- **Type validation**: Strict numeric and string validation
- **ID validation**: Alphanumeric + dash/underscore only

```typescript
// Validated structure
{
  "id": "string",                    // Unique movement ID
  "rigId": "string",                 // Target rig ID
  "duration": "number (ms)",         // Total animation duration
  "interpolation": "linear|cubic",   // Interpolation mode
  "keyframes": [                     // Pose frames
    {
      "time": "number (ms)",
      "pose": {
        "jointId": { "x", "y", "z" }
      }
    }
  ],
  "metadata": {                       // Optional metadata
    "name", "description", "tags", "author", "createdAt"
  }
}
```

#### 2. movement/types.ts (TypeScript Interfaces)

**Core Interfaces:**
```typescript
interface Position { x: number; y: number; z: number; }
type Pose = Record<string, Position>;
interface Keyframe { time: number; pose: Pose; }
interface Movement {
  id: string;
  rigId: string;
  duration: number;
  keyframes: Keyframe[];
  interpolation?: InterpolationMode;
  metadata?: MovementMetadata;
}
```

**Validation Interfaces:**
```typescript
interface MovementValidationResult {
  valid: boolean;
  errors: string[];    // Critical (block playback)
  warnings: string[];  // Non-critical (advisory)
}

interface MovementValidationOptions {
  rigJoints?: string[];           // Expected joint IDs
  strictRigMatch?: boolean;       // Enforce exact rig match
  checkBoneLengths?: boolean;     // Detect anomalies
  boneLengthTolerance?: number;   // Variance threshold (default 15%)
}

interface BoneLengthData {
  bone: [string, string];         // Connected joint pair
  keyframeIndex: number;
  expectedLength?: number;
  actualLength: number;
  variance: number;               // % from expected
}
```

#### 3. movement/validator.ts (Validation Logic)

**Core Functions:**

```typescript
// Full validation with optional rig context
function validateMovement(
  movement: unknown,
  rig?: SkeletonRig,
  options?: MovementValidationOptions
): MovementValidationResult

// Type-safe assertion
function assertValidMovement(
  movement: unknown,
  rig?: SkeletonRig,
  options?: MovementValidationOptions
): asserts movement is Movement
```

**Validation Checks:**

1. **Structural Validation**
   - Required fields: id, rigId, duration, keyframes
   - Keyframe count: 1 to 10k
   - Duration: > 0, ≤ 5 minutes (300,000ms)
   - Type correctness: string, number, array

2. **Keyframe Validation**
   - Time bounds: 0 ≤ time ≤ duration
   - Monotonic increasing: times strictly ascending
   - Pose structure: Record<string, Position>
   - Position values: numeric x, y, z (not NaN, not Infinity)

3. **Joint Validation**
   - Existence: check against rig.joints if provided
   - Forbidden keys: blocks __proto__, constructor, prototype
   - Type safety: Position must have numeric x, y, z

4. **Bone Length Validation** (Optional)
   - Calculates actual distance between connected joints
   - Compares to reference length (first keyframe)
   - Detects variance > tolerance (default 15%)
   - Returns warnings with bone, keyframe, lengths

5. **Rig Match Validation**
   - Warns if movement.rigId ≠ loaded rig.id
   - Can be enforced with strictRigMatch option

### Error Handling

**Error Messages (Critical - Block Playback):**
```
"Movement must have a non-empty string 'id'"
"Movement exceeds maximum keyframes (10000). Found: X"
"Keyframe N: time (X ms) out of bounds [0, Y ms]"
"Keyframe N: time must be strictly increasing"
"Keyframe N: joint 'X' not found in rig"
"Keyframe N: position for joint 'X' must have numeric x, y, z"
"Keyframe N: contains forbidden keys (__proto__, constructor, prototype)"
```

**Warnings (Non-Critical - Advisory):**
```
"Keyframe N: joint 'X' not found in rig"  (if !strictRigMatch)
"Movement rigId 'X' doesn't match loaded rig 'Y'"
"Keyframe N: bone [J1, J2] length variance X.X%"
```

### Security Features

1. **Prototype Pollution Prevention**
   - Validates against __proto__, constructor, prototype keys
   - JSON schema with additionalProperties: false

2. **Input Sanitization**
   - No eval() or Function() execution
   - Type coercion with explicit validation
   - NaN/Infinity detection

3. **Resource Limits**
   - Keyframe count: max 10,000
   - Duration: max 5 minutes
   - Joint count: max 500 (via rig)
   - Fetch timeout: 30 seconds
   - Parse timeout: 5 seconds

### Integration with AssetManager

```typescript
// AssetManager automatically validates before caching
const manifest = {
  id: 'squat',
  src: '/movements/squat.json',
  type: 'movement'
};

// Internally:
// 1. Fetch JSON
// 2. Validate schema (movement.schema.json)
// 3. Validate against rig (if available)
// 4. Cache if valid
// 5. Return or throw

const movement = await assetManager.load(manifest);
```

### Usage Examples

```typescript
import { validateMovement, assertValidMovement } from 'posev';

// Basic validation
const result = validateMovement(movementJSON);
if (!result.valid) {
  console.error('Validation errors:', result.errors);
}

// Strict validation with rig
const rig = rigManager.getRig('std-human');
const result = validateMovement(movementJSON, rig, {
  strictRigMatch: true,
  checkBoneLengths: true,
  boneLengthTolerance: 0.1  // 10% max variance
});

// Type-safe assertion
try {
  assertValidMovement(movementJSON, rig);
  // movementJSON is now narrowed to Movement type
  playAnimation(movementJSON);
} catch (error) {
  console.error('Invalid:', error.message);
}
```

### Performance Characteristics

**Validation Cost (typical: 100-joint rig, 1000 keyframes):**
- Schema validation: ~1ms
- Structural checks: ~2ms
- Joint validation: ~5ms
- Bone length check: ~10ms
- **Total: ~18ms** (can run async)

**Memory:**
- Minimal allocation during validation
- No additional structures created
- In-place error collection

### Limits & Constants

| Limit | Value | Source |
| --- | --- | --- |
| MAX_KEYFRAMES | 10,000 | CONSTANTS |
| MAX_MOVEMENT_DURATION | 300,000 ms | CONSTANTS |
| MAX_JOINTS | 500 | CONSTANTS |
| BONE_LENGTH_TOLERANCE | 15% | Default option |
| FETCH_TIMEOUT | 30s | AssetManager |
| PARSE_TIMEOUT | 5s | AssetManager |

### Testing Strategy (Planned)

**Unit Tests:**
- Schema validation (valid/invalid structures)
- Keyframe ordering and time bounds
- Joint existence and type validation
- Bone length variance detection
- Prototype pollution blocking
- NaN/Infinity handling

**Integration Tests:**
- Load → validate → cache → play workflow
- Validate against multiple rig definitions
- Detect real motion capture data anomalies
- Handle corrupted/malformed movements gracefully

### Future Extensions

1. **Motion Capture Import**
   - BVH/FBX skeletal mapping
   - Auto-alignment to standard rigs

2. **Constraint Validation**
   - Joint rotation limits
   - End-effector position constraints

3. **Compression**
   - Delta encoding for positions
   - Keyframe simplification

4. **Inverse Kinematics**
   - End-effector validation
   - Chain consistency checking
