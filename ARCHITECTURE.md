# PoseV Architecture Guide

> Deep dive into PoseV's modular architecture, design patterns, and extensibility mechanisms.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Module Organization](#module-organization)
- [Core Systems](#core-systems)
- [Data Flow](#data-flow)
- [Plugin System](#plugin-system)
- [Production Hardening](#production-hardening)
- [Performance Considerations](#performance-considerations)
- [Design Patterns](#design-patterns)

---

## Architecture Overview

PoseV follows a **modular, layered architecture** designed for extensibility and maintainability:

```
┌─────────────────────────────────────────────────────────┐
│                   User Application                       │
│              (Vue, React, Vanilla JS)                   │
└─────────────────┬───────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────┐
│              Framework Adapters Layer                    │
│    (Vue Composables, React Hooks, Plain API)           │
└─────────────────┬───────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────┐
│                  PoseVCore (Main Engine)                 │
│          ┌──────────┬──────────┬──────────┐             │
│          │ Timeline │Animation │  Rig     │             │
│          │ Manager  │  Engine  │ Manager  │             │
│          └──────────┴──────────┴──────────┘             │
└─────────────────┬───────────────────────────────────────┘
                  │
┌─────────────────┼───────────────────────────────────────┐
│     Plugin System    │  Event System   │  Asset Manager  │
│                      │                  │                 │
│ • Lifecycle hooks    │ • Pub/sub        │ • Loaders      │
│ • Context sharing    │ • Custom events  │ • Cache        │
│ • Error handling     │                  │ • Validation   │
└──────────────────────┼──────────────────┼─────────────────┘
                       │
┌──────────────────────┼──────────────────────────────────┐
│   Production Hardening Systems                          │
│                                                          │
│ ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │
│ │   Error     │  │ Performance  │  │   Resource   │   │
│ │  Catalog    │  │  Monitoring  │  │   Manager    │   │
│ └─────────────┘  └──────────────┘  └──────────────┘   │
│                                                          │
│ ┌─────────────┐  ┌──────────────┐                      │
│ │   Schema    │  │   Logger &   │                      │
│ │ Versioning  │  │  Profiler    │                      │
│ └─────────────┘  └──────────────┘                      │
└──────────────────────────────────────────────────────────┘
                       │
┌──────────────────────┼──────────────────────────────────┐
│          Rendering Layer                                 │
│                                                          │
│  ┌──────────────┐           ┌──────────────┐           │
│  │   Canvas 2D  │           │   WebGL      │           │
│  │  Renderer    │───────────│  Renderer    │           │
│  └──────────────┘           └──────────────┘           │
│         │                            │                  │
│         └──────────────┬─────────────┘                  │
│                        │                                 │
│                   ┌────────────┐                         │
│                   │   Custom   │                         │
│                   │  Renderer  │                         │
│                   └────────────┘                         │
└──────────────────────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│              DOM/GPU/System Resources                    │
└──────────────────────────────────────────────────────────┘
```

---

## Module Organization

### Directory Structure

```
src/
├── core/                          # Core animation engine
│   ├── engine.ts                  # PoseVCore main class
│   ├── types.ts                   # TypeScript interfaces
│   ├── constants.ts               # SDK constants
│   ├── timeline.ts                # Timeline management
│   ├── animation.ts               # Animation playback
│   ├── performance-monitor.ts     # Performance budgets
│   ├── resource-manager.ts        # Memory management
│   └── schema-versioning.ts       # Version compatibility
│
├── state-machine/                 # FSM state management
│   ├── state-machine.ts           # FSM implementation
│   └── types.ts                   # State types
│
├── rig/                           # Skeletal rig system
│   ├── rig-manager.ts             # Rig lifecycle
│   ├── humanoid-rigs.ts           # Standard/compact rigs
│   ├── validators.ts              # Validation logic
│   └── types.ts                   # Rig interfaces
│
├── movement/                      # Movement definitions
│   ├── types.ts                   # Movement interfaces
│   ├── validator.ts               # Movement validation
│   └── factories.ts               # Movement builders
│
├── plugin/                        # Plugin system
│   ├── plugin-manager.ts          # Plugin lifecycle
│   ├── context.ts                 # Plugin context
│   └── types.ts                   # Plugin interfaces
│
├── animation/                     # Animation engine
│   ├── timeline.ts                # Keyframe timeline
│   ├── interpolation.ts           # Easing functions
│   └── keyframe.ts                # Keyframe handling
│
├── asset/                         # Asset management
│   ├── asset-manager.ts           # Loading & caching
│   ├── loaders.ts                 # Format-specific loaders
│   └── cache.ts                   # Caching strategy
│
├── renderer/                      # Rendering layer
│   ├── base-renderer.ts           # Renderer interface
│   ├── canvas-renderer.ts         # Canvas 2D
│   ├── webgl-renderer.ts          # WebGL
│   └── shader-manager.ts          # Shader compilation
│
├── event/                         # Event system
│   └── event-emitter.ts           # Pub/sub implementation
│
├── error/                         # Error handling
│   └── index.ts                   # Error catalog & handler
│
├── debug/                         # Debug utilities
│   ├── profiler.ts                # Performance profiling
│   ├── logger.ts                  # Structured logging
│   └── visualizer.ts              # Visual debugging
│
├── plugins/                       # Built-in plugins
│   ├── gait-analysis.ts           # Gait metrics
│   ├── pose-detection.ts          # Pose analysis
│   └── motion-capture.ts          # MoCap integration
│
├── vue/                           # Vue 3 integration
│   ├── components/
│   │   └── PoseV.vue.ts           # Vue component
│   └── composables/
│       └── usePoseV.ts            # Vue composable
│
├── __tests__/                     # Test suite
│   ├── fixtures/                  # Test data
│   ├── math.test.ts               # Math tests
│   ├── state-machine.test.ts      # FSM tests
│   └── animation.test.ts          # Animation tests
│
└── index.ts                       # Main entry point

docs/
├── PRODUCTION_HARDENING.md        # Hardening systems
├── VUE_QUICK_START.md             # Vue integration
├── API.md                         # API reference
└── examples/                      # Code examples

examples/
├── vanilla-js.html                # Vanilla JS example
├── vue3-example.vue               # Vue 3 example
└── react-example.jsx              # React example
```

---

## Core Systems

### 1. PoseVCore - Main Engine

**File:** `src/core/engine.ts`

The central class that orchestrates all subsystems:

```typescript
class PoseVCore {
  // Subsystems
  private timeline: Timeline;
  private animation: AnimationEngine;
  private rig: Rig;
  private renderer: Renderer;
  private plugins: PluginManager;
  private assets: AssetManager;
  private eventBus: EventEmitter;
  
  // Production hardening
  private errorHandler: ErrorHandler;
  private perfMonitor: PerformanceMonitor;
  private resourceMgr: ResourceManager;
  
  // State
  private state: PlaybackState;
  private timeline: Timeline | null;
  
  constructor(config: PoseVCoreConfig) {
    // Initialize all subsystems
    // Wire up event handlers
    // Setup production hardening
  }
  
  // Public API
  async load(manifest: MovementManifest): Promise<void>
  play(): void
  pause(): void
  stop(): void
  seek(progress: number): void
  setSpeed(multiplier: number): void
  dispose(): void
}
```

**Responsibilities:**
- Lifecycle management
- Subsystem orchestration
- Event routing
- State machine transitions
- Error handling and recovery

### 2. Timeline - Keyframe Management

**File:** `src/animation/timeline.ts`

Manages animation keyframes and provides interpolation:

```typescript
class Timeline {
  private movement: Movement;
  private rig: Rig;
  private keyframes: Keyframe[];
  private duration: number;
  
  // Query API
  getPoseAt(time: number): Pose
  getKeyframeAt(time: number): Keyframe
  getCurrentProgress(time: number): number
  
  // Interpolation
  private interpolateLinear(a: Pose, b: Pose, t: number): Pose
  private interpolateCubic(a: Pose, b: Pose, t: number): Pose
}
```

**Responsibilities:**
- Keyframe storage and lookup
- Pose interpolation
- Time-to-keyframe mapping
- Performance caching

### 3. AnimationEngine - Playback Control

**File:** `src/core/animation.ts`

Controls playback state and frame timing:

```typescript
class AnimationEngine {
  private timeline: Timeline;
  private playbackState: 'stopped' | 'playing' | 'paused';
  private currentTime: number = 0;
  private speed: number = 1.0;
  private rafId: number | null = null;
  
  play(): void {
    this.playbackState = 'playing';
    this.startAnimationLoop();
  }
  
  pause(): void {
    this.playbackState = 'paused';
    cancelAnimationFrame(this.rafId!);
  }
  
  seek(progress: number): void {
    this.currentTime = progress * this.timeline.duration;
    this.emitFrameUpdate();
  }
  
  private update(deltaTime: number): void {
    this.currentTime += deltaTime * this.speed;
    // Clamp to timeline duration
    // Emit frame event
    // Check for completion
  }
}
```

**Responsibilities:**
- Playback state management
- Frame timing and synchronization
- Speed control
- Seeking and scrubbing
- Loop handling

### 4. RigManager - Skeletal Structure

**File:** `src/rig/rig-manager.ts`

Manages rig hierarchy and validation:

```typescript
class Rig {
  private joints: Map<string, JointDef>;
  private bones: Map<string, BoneDef>;
  private hierarchy: HierarchyTree;
  
  // Query API
  getJoint(id: string): JointDef | undefined
  getParent(jointId: string): JointDef | undefined
  getChildren(jointId: string): JointDef[]
  getAncestors(jointId: string): JointDef[]
  getDescendants(jointId: string): JointDef[]
  
  // Validation
  validate(): ValidationResult
  validateBoneLengths(pose: Pose): BoneValidation
  validateAngles(pose: Pose): AngleValidation
}
```

**Responsibilities:**
- Joint hierarchy management
- Constraint storage and querying
- Pose validation
- Bone length checking
- Angle constraint enforcement

### 5. PluginManager - Extensibility

**File:** `src/plugin/plugin-manager.ts`

Manages plugin lifecycle and execution:

```typescript
class PluginManager {
  private plugins: Map<string, PoseVPlugin>;
  private context: PluginContext;
  
  async install(plugin: PoseVPlugin): Promise<void>
  async activate(pluginId: string): Promise<void>
  async deactivate(pluginId: string): Promise<void>
  async uninstall(pluginId: string): Promise<void>
  
  getPlugin(id: string): PoseVPlugin | undefined
  getAllPlugins(): PoseVPlugin[]
  
  // Hook execution
  async onFrameUpdate(frame: FrameData): Promise<void>
  async onStateChange(state: PlaybackState): Promise<void>
  async onError(error: PoseVError): Promise<boolean>
}
```

**Responsibilities:**
- Plugin lifecycle (install, activate, deactivate, uninstall)
- Dependency resolution
- Hook execution
- Error handling in plugins
- Context injection

### 6. AssetManager - Resource Loading

**File:** `src/asset/asset-manager.ts`

Handles asset loading and caching:

```typescript
class AssetManager {
  private cache: Map<string, any>;
  private loaders: Map<string, AssetLoader>;
  
  async preload(assets: AssetDef[]): Promise<void>
  async load(asset: AssetDef): Promise<any>
  
  // Cache operations
  has(id: string): boolean
  get(id: string): any | undefined
  set(id: string, data: any): void
  clear(id?: string): void
  
  // Loader registration
  registerLoader(type: string, loader: AssetLoader): void
}
```

**Responsibilities:**
- Asset discovery and loading
- Format-specific loaders (JSON, BVH, etc.)
- Caching strategy
- Preloading and deferred loading
- Error handling

### 7. Renderer - Graphics Output

**File:** `src/renderer/base-renderer.ts`

Abstract renderer interface:

```typescript
abstract class Renderer {
  abstract render(pose: Pose, rig: Rig): void
  abstract resize(width: number, height: number): void
  abstract dispose(): void
}

// Canvas 2D implementation
class Canvas2DRenderer extends Renderer {
  private ctx: CanvasRenderingContext2D;
  
  render(pose: Pose, rig: Rig): void {
    // Draw skeleton on canvas
  }
}

// WebGL implementation
class WebGLRenderer extends Renderer {
  private gl: WebGLRenderingContext;
  private shaderProgram: WebGLProgram;
  
  render(pose: Pose, rig: Rig): void {
    // Render with WebGL
  }
}
```

**Responsibilities:**
- Pose visualization
- Custom rendering logic
- Camera management
- Lighting and materials (WebGL)
- Performance optimization

---

## Data Flow

### Load and Play Sequence

```
User calls engine.load()
        ↓
    ┌─────────────────────────────────┐
    │ 1. Validate manifest            │
    │    - Check schema versions      │
    │    - Verify referenced rigs     │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 2. Load assets                  │
    │    - AssetManager.load()        │
    │    - Parse JSON/formats         │
    │    - Cache results              │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 3. Create timeline              │
    │    - Keyframe indexing          │
    │    - Interpolation setup        │
    │    - Cache precomputation       │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 4. Validate poses               │
    │    - Check joint coverage       │
    │    - Validate bone lengths      │
    │    - Check angle constraints    │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 5. Plugin activation            │
    │    - Call plugin install()      │
    │    - Pass context               │
    │    - Track dependencies         │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 6. Emit 'ready' event           │
    │    - Signal UI               │
    └──────────┬──────────────────────┘
               ↓
        Load Complete
```

### Playback Loop Sequence

```
User calls engine.play()
        ↓
    ┌─────────────────────────────────┐
    │ 1. Start RAF loop               │
    │    - requestAnimationFrame()    │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 2. Calculate deltaTime          │
    │    - Measure frame elapsed time │
    │    - Track performance metrics  │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 3. Update current time          │
    │    - currentTime += deltaTime   │
    │    - Apply playback speed       │
    │    - Handle looping             │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 4. Get interpolated pose        │
    │    - Timeline.getPoseAt()       │
    │    - Find surrounding keyframes │
    │    - Interpolate between them   │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 5. Validate pose                │
    │    - Rig.validateBoneLengths()  │
    │    - Check constraints          │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 6. Notify plugins               │
    │    - onFrameUpdate() hooks      │
    │    - Pass frame data            │
    │    - Await plugin execution     │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 7. Render                       │
    │    - Renderer.render(pose)      │
    │    - Update canvas/GPU          │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 8. Emit events                  │
    │    - 'frameUpdate' to listeners │
    │    - Performance metrics        │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 9. Check for completion         │
    │    - currentTime >= duration?   │
    │    - Emit 'complete' event      │
    │    - Stop or loop               │
    └──────────┬──────────────────────┘
               ↓
    ┌─────────────────────────────────┐
    │ 10. Next frame                  │
    │     - requestAnimationFrame()   │
    │     - Repeat from step 2        │
    └─────────────────────────────────┘
```

---

## Plugin System

### Plugin Lifecycle

Plugins follow a strict lifecycle with hooks:

```
┌──────────────────────────────────────────┐
│ 1. instantiate() - Create plugin         │
│    - Constructor runs                    │
│    - Initial state setup                 │
└────────────┬─────────────────────────────┘
             ↓
┌──────────────────────────────────────────┐
│ 2. install() - Register with engine      │
│    - Store plugin reference              │
│    - Check dependencies                  │
│    - Validate configuration              │
└────────────┬─────────────────────────────┘
             ↓
┌──────────────────────────────────────────┐
│ 3. activate() - Start functioning        │
│    - Initialize resources                │
│    - Set up event listeners              │
│    - Prepare internal state              │
└────────────┬─────────────────────────────┘
             ↓
┌──────────────────────────────────────────┐
│ 4. Running - Execute hooks               │
│    - onFrameUpdate()                     │
│    - onStateChange()                     │
│    - onError()                           │
└────────────┬─────────────────────────────┘
             ↓
┌──────────────────────────────────────────┐
│ 5. deactivate() - Pause functioning      │
│    - Clean up event listeners            │
│    - Save state if needed                │
│    - Release non-critical resources      │
└────────────┬─────────────────────────────┘
             ↓
┌──────────────────────────────────────────┐
│ 6. uninstall() - Complete removal        │
│    - Release all resources               │
│    - Clear references                    │
│    - Final cleanup                       │
└──────────────────────────────────────────┘
```

### Plugin Context

Each plugin receives a context with access to engine internals:

```typescript
interface PluginContext {
  // Core references
  engine: PoseVCore;           // Full engine access
  timeline: Timeline;          // Animation timeline
  rig: Rig;                    // Skeleton definition
  renderer: Renderer;          // Graphics output
  
  // Hardening systems
  errorHandler: ErrorHandler;
  perfMonitor: PerformanceMonitor;
  resourceMgr: ResourceManager;
  
  // Utilities
  logger: Logger;
  profiler: Profiler;
  
  // Event access
  on(event: string, listener): Unsubscriber;
  emit(event: string, data: any): void;
}
```

### Custom Plugin Example

```typescript
class AnalyticsPlugin implements PoseVPlugin {
  id = 'analytics';
  version = '1.0.0';
  
  private context: PluginContext | null = null;
  private sessionStart: number = 0;
  private frameCount: number = 0;
  
  async install(context: PluginContext) {
    this.context = context;
    this.sessionStart = Date.now();
  }
  
  async activate() {
    // Start tracking
  }
  
  async deactivate() {
    // Stop tracking
  }
  
  onFrameUpdate(frame: FrameData) {
    this.frameCount++;
    
    // Calculate metrics
    const fps = this.frameCount / ((Date.now() - this.sessionStart) / 1000);
    
    // Emit custom event
    this.context?.emit('analytics:fps', fps);
  }
  
  onStateChange(state: PlaybackState) {
    if (state.playback === 'playing') {
      console.log('Playback started at', new Date());
    }
  }
  
  async onError(error: PoseVError) {
    // Log error for analytics
    this.context?.emit('analytics:error', error);
    
    // Return false to propagate error
    return false;
  }
  
  getAnalytics() {
    return {
      sessionDuration: Date.now() - this.sessionStart,
      totalFrames: this.frameCount,
    };
  }
}
```

---

## Production Hardening

### Error Handling System

**File:** `src/error/index.ts`

23 predefined error codes organized by category:

```typescript
enum ErrorCategory {
  LOADER = 'loader',           // P-1000
  BIOMECHANICS = 'biomechanics', // P-2000
  RENDERER = 'renderer',         // P-3000
  PLUGIN = 'plugin',             // P-4000
  CORE = 'core',                 // P-5000
  STATE_MACHINE = 'state_machine', // P-6000
}

class PoseVError extends Error {
  code: string;           // P-1001, P-5002, etc.
  category: ErrorCategory;
  severity: 'low' | 'medium' | 'high' | 'critical';
  retryable: boolean;
  suggestion: string;
  timestamp: number;
}

class ErrorHandler {
  handle(error: PoseVError): void
  getStats(): ErrorStats
  getHistory(): PoseVError[]
  getReport(): string
  toJSON(): object
}
```

**Error Lifecycle:**
```
Error occurs in engine
        ↓
    Create PoseVError with code and context
        ↓
    Pass to ErrorHandler
        ↓
    ErrorHandler logs and stores
        ↓
    Check if retryable
        ├─ Yes: Suggest retry strategy
        └─ No: Log for developer review
        ↓
    Emit 'error' event to listeners
        ↓
    Plugins onError() hook
        ├─ Return true: Suppress propagation
        └─ Return false: Propagate error
        ↓
    Handle in application code
```

### Performance Monitoring

**File:** `src/core/performance-monitor.ts`

Real-time performance budget enforcement:

```typescript
const DEFAULT_BUDGET = {
  // Timing
  frameTime: 16.67,          // 60 FPS target
  totalLoadTime: 5000,       // 5 second load
  
  // Memory
  maxMemory: 50,             // 50 MB
  maxKeyframes: 10000,
  
  // Limits
  maxJoints: 100,
  maxAssetSize: 5,
};

class PerformanceMonitor {
  recordMetric(metrics: PerformanceMetrics): void
  getAverageMetrics(windowMs: number): Metrics
  getBudgetStatus(): BudgetStatus
  getViolations(): Violation[]
  getReport(): string
}
```

**Metric Recording Flow:**
```
Animation frame completes
        ↓
    Calculate metrics
    - Frame time
    - CPU time
    - Memory usage
    - Dropped frames
        ↓
    recordMetric() called
        ↓
    Check against budget
        ↓
    ├─ Within budget: Log only
    └─ Exceeded: Record violation
        ↓
    Store in history (max 500)
        ↓
    Emit 'performance:violation' event (if exceeded)
```

### Resource Management

**File:** `src/core/resource-manager.ts`

Memory leak prevention through resource tracking:

```typescript
enum ResourceType {
  EVENT_LISTENER,
  TIMER,
  ANIMATION_FRAME,
  CANVAS_CONTEXT,
  BUFFER,
  PLUGIN,
  ASSET,
}

class ResourceManager {
  allocate(id: string, type: ResourceType, size: number): void
  deallocate(id: string): void
  
  addTimer(callback, delay): number
  clearTimer(id: number): void
  
  addAnimationFrame(callback): number
  cancelAnimationFrame(id: number): void
  
  addEventListener(target, event, listener): void
  removeEventListener(target, event, listener): void
  
  detectLeaks(): LeakReport[]
  getSummary(): ResourceSummary
  cleanup(): void
}
```

**Leak Detection Algorithm:**
```
For each resource:
    ↓
    Calculate age = now - created
    ↓
    If type in [TIMER, LISTENER]:
        ├─ age > 60s → HIGH risk
        └─ else → OK
    ↓
    If type == BUFFER:
        ├─ size > 300KB AND age > 300s → MEDIUM risk
        └─ else → OK
    ↓
    If type in [RAF, CONTEXT]:
        ├─ age > 600s → MEDIUM risk
        └─ else → OK
    ↓
    else → LOW risk
    ↓
    Report leak with risk level
```

---

## Performance Considerations

### Memory Optimization

1. **Timeline Caching**
   - Precompute interpolation tables
   - Store interpolated poses
   - LRU cache eviction

2. **Asset Management**
   - Deferred loading
   - Streaming large assets
   - Automatic cleanup

3. **Plugin Management**
   - Lazy plugin loading
   - Plugin deactivation
   - Context cleanup

### CPU Optimization

1. **Frame Timing**
   - Adaptive frame skipping
   - Priority-based updates
   - Cancellation tokens

2. **Interpolation**
   - Precomputed easing tables
   - Linear approximation fallback
   - SIMD operations (future)

3. **Rendering**
   - Dirty flag optimization
   - Batch rendering
   - WebGL instancing

### Bundle Size Optimization

```
Raw → Tree-shaking → Minification → Gzip
2.1MB → 150KB → 50KB → 13.7KB
```

**Techniques:**
- ES2020 modules (no transpilation)
- Named exports only (eliminates unused code)
- Aggressive terser settings
- No runtime overhead

---

## Design Patterns

### 1. Event-Driven Architecture

```typescript
// Central event bus
class EventEmitter {
  private listeners: Map<string, Listener[]>;
  
  on(event: string, listener: Function): Unsubscriber
  off(event: string, listener: Function): void
  emit(event: string, data: any): void
}

// Usage
engine.on('frameUpdate', (frame) => { });
engine.on('error', (error) => { });
engine.emit('custom:event', data);
```

**Benefits:**
- Loose coupling between systems
- Easy to add new features (plugins)
- Testable in isolation

### 2. Plugin Architecture

```typescript
// Interface-based
interface PoseVPlugin {
  id: string;
  install(context: PluginContext): Promise<void>;
  onFrameUpdate?(frame: FrameData): void;
}

// Dynamic loading
plugins.install(new MyPlugin());
```

**Benefits:**
- Extensibility without modification
- Hot loading/unloading
- Isolated plugin execution

### 3. Dependency Injection

```typescript
class PoseVCore {
  constructor(config: Config) {
    // Inject dependencies
    this.errorHandler = config.errorHandler || new ErrorHandler();
    this.perfMonitor = config.perfMonitor || new PerformanceMonitor();
    this.resourceMgr = config.resourceMgr || new ResourceManager();
  }
}
```

**Benefits:**
- Testability (mock dependencies)
- Configurability
- Swappable implementations

### 4. Observer Pattern

```typescript
// Frame updates
engine.on('frameUpdate', (frame) => {
  updateUI(frame);
  render(frame.pose);
  logAnalytics(frame);
});
```

**Benefits:**
- Multiple subscribers
- Decoupled notifications
- Event-driven UI updates

### 5. State Machine

```typescript
enum State {
  IDLE,
  LOADING,
  PLAYING,
  PAUSED,
  ERROR,
}

class StateMachine {
  private state: State = State.IDLE;
  
  transition(target: State): boolean {
    // Validate transition
    // Execute guards
    // Update state
    // Emit event
  }
}
```

**Benefits:**
- Clear state management
- Prevents invalid transitions
- Explicit state queries

### 6. Strategy Pattern

```typescript
// Multiple renderers
interface Renderer {
  render(pose: Pose): void;
}

class Canvas2DRenderer implements Renderer { }
class WebGLRenderer implements Renderer { }

// Select at runtime
const renderer = useWebGL 
  ? new WebGLRenderer() 
  : new Canvas2DRenderer();
```

**Benefits:**
- Interchangeable algorithms
- Runtime selection
- Easy testing

---

## Extensibility Points

### 1. Custom Renderers

```typescript
class CustomRenderer extends Renderer {
  render(pose: Pose, rig: Rig): void {
    // Custom rendering logic
  }
}

engine.setRenderer(new CustomRenderer());
```

### 2. Custom Interpolation

```typescript
class Timeline {
  private interpolator: Interpolator;
  
  setInterpolator(interp: Interpolator): void {
    this.interpolator = interp;
  }
}

class QuatInterpolator implements Interpolator {
  interpolate(a: Pose, b: Pose, t: number): Pose {
    // Quaternion SLERP
  }
}
```

### 3. Custom Validators

```typescript
class Movement {
  validate(validator?: Validator): ValidationResult {
    validator = validator || new DefaultValidator();
    return validator.validate(this);
  }
}

class BiomechanicsValidator implements Validator {
  validate(movement: Movement): ValidationResult {
    // Custom rules
  }
}
```

### 4. Custom Logger

```typescript
engine.setLogger(new CustomLogger({
  level: 'debug',
  transport: ['console', 'file', 'remote'],
}));
```

---

## Testing Strategy

### Unit Testing

```typescript
// Math operations
test('Vector magnitude calculation', () => {
  const v = { x: 3, y: 4, z: 0 };
  expect(magnitude(v)).toBe(5);
});

// Interpolation
test('Linear interpolation', () => {
  const pose1 = { /* ... */ };
  const pose2 = { /* ... */ };
  const interpolated = lerp(pose1, pose2, 0.5);
  expect(interpolated).toBeDefined();
});
```

### Integration Testing

```typescript
// Timeline + interpolation
test('Timeline playback', async () => {
  const timeline = createTestTimeline();
  const poses = [];
  
  timeline.on('frame', (pose) => poses.push(pose));
  timeline.play();
  
  await waitFor(() => poses.length > 10);
  expect(poses.length).toBeGreaterThan(10);
});
```

### E2E Testing (Planned)

```typescript
// Full playback scenario
test('Complete animation playback', () => {
  const engine = new PoseVCore();
  engine.load('./test-movement.json');
  engine.play();
  
  engine.on('complete', () => {
    expect(engine.getProgress()).toBe(1.0);
  });
});
```

---

## Future Architecture Plans

### v2.0 Enhancements

1. **Worker Thread Support**
   - Offload animation to Web Worker
   - Reduce main thread blocking
   - Parallel plugin execution

2. **Streaming Assets**
   - Progressive loading
   - Adaptive quality
   - Bandwidth optimization

3. **Advanced Caching**
   - IndexedDB support
   - Service Worker integration
   - Offline mode

4. **Performance Profiling**
   - Built-in profiler
   - Frame analysis export
   - Performance dashboard

---

## References

- [Mozilla MDN - Event-driven Architecture](https://developer.mozilla.org/en-US/docs/Glossary/Event-driven_architecture)
- [Design Patterns in JavaScript](https://www.patterns.dev/posts/observer-pattern/)
- [WebGL Best Practices](https://webgl2fundamentals.org/)
- [Web Performance APIs](https://developer.mozilla.org/en-US/docs/Web/API/Performance)
