# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] — 2025-11-22

### Added

#### Core Engine
- **PoseVCore** — Main engine class with complete lifecycle management
  - State machine with strict FSM (IDLE → LOADING → READY ⟷ PLAYING/PAUSED → ERROR → DISPOSED)
  - Playback controls: `play()`, `pause()`, `seek()`, `stop()`
  - Playback speed control with `setPlaybackSpeed()`
  - Full event emission system with typed events
  - Resource cleanup with `dispose()`

#### State Machine
- **StateMachine** — Strict finite state machine preventing invalid transitions
  - Legal transition mapping with compile-time safety
  - State change listener system
  - Operational status checks
  - Full transition validation with error reporting

#### Event System
- **EventEmitter** — Fully typed event bus
  - 11 event types: stateChange, frameUpdate, movementStart/End/Loop, pluginInstalled/Destroyed, error, metrics, assetLoaded/Failed
  - Type-safe event payloads with TypeScript inference
  - Subscription management with automatic unsubscribe
  - One-time subscriptions with `once()`
  - Error isolation (listener errors don't crash other listeners)

#### Plugin System
- **PluginManager** — Plugin lifecycle and dependency management
  - Plugin registry with uniqueness validation
  - Dependency validation before installation
  - Plugin context provisioning (engine + events access)
  - Graceful error handling with rollback on failure
  - Plugin limit enforcement (default 100)
  - Optional plugin lifecycle hooks (onBeforeFrame, onStateChange)

#### Asset Management
- **AssetManager** — Concurrent asset loading with caching
  - Parallel loading with deduplication (wait for same promise if already loading)
  - Memory caching with timestamp tracking
  - Security: JSON sanitization (strips __proto__, constructor, prototype)
  - Movement validation: schema, limits (10k keyframes, 5min duration)
  - Rig validation: schema, joint count (max 500), bone references
  - Concurrent loading with progress callbacks
  - Fetch timeout (30s) and parse timeout (5s)
  - Detailed error reporting with asset failure events

#### Type System
- Complete TypeScript interfaces for all major types:
  - `EngineState` enum (7 states)
  - `Vector3` — 3D position data
  - `Keyframe` — Time + pose snapshot
  - `MovementJSON` — Complete movement definition
  - `SkeletonRig` — Static skeleton structure
  - `PerformanceMetrics` — Profiling data
  - `PlaybackState` — Current playback info
  - `AssetManifest` — Asset loading definition

#### Configuration
- Engine configuration with defaults:
  - Playback speed (default 1.0)
  - Loop control (default false)
  - Profiling enable/disable (default false)
  - Strict validation toggle (default true)
  - Max plugins limit (default 100)

#### Constants & Security
- Security limits enforced:
  - Max 10,000 keyframes per movement
  - Max 500 joints per rig
  - Max 5 minute duration per movement
  - Fetch timeout: 30s
  - Parse timeout: 5s
  - Max 100 plugins per engine
  - Plugin init timeout: 5s

#### Build Configuration
- **Rollup** bundler with multi-format output:
  - ESM build (tree-shakeable)
  - CommonJS build (Node.js)
  - UMD build (browser + Node.js)
  - UMD minified build
  - Source maps for all outputs
  - Type declarations generation

- **TypeScript** strict configuration:
  - ES2020 target with ESNext modules
  - Strict null checks, implicit any checks
  - Full declaration files with source maps
  - Module resolution: bundler

- **Testing** (Vitest):
  - Unit test runner configured
  - Coverage tracking (80% target)
  - Node.js environment with DOM support
  - Watch mode support

- **Linting & Formatting**:
  - ESLint with TypeScript support
  - Prettier code formatting (2 spaces, 100 chars)
  - Pre-commit hooks ready

#### Documentation
- Comprehensive guides:
  - `IMPLEMENTATION.md` — Core module architecture and integration
  - `API.md` (placeholder) — Full API reference
  - `PLUGIN_GUIDE.md` (placeholder) — Plugin development guide
  - `MOVEMENT_FORMAT.md` (placeholder) — MovementJSON schema
  - `STATE_MACHINE.md` (placeholder) — FSM documentation
  - `SECURITY.md` (placeholder) — Security analysis

- Example files:
  - `basic-load-play.ts` — Basic engine usage
  - (Additional examples planned)

### Security
- JSON sanitization prevents prototype pollution
- No eval() or Function() usage (safe JSON.parse only)
- Input validation on all external data
- Hard limits on array sizes and durations
- Timeout protection on network operations

### Performance
- Efficient state machine with O(1) lookups
- Event listener set for fast subscription management
- Asset caching with deduplication
- Concurrent asset loading (Promise.all patterns)
- RequestAnimationFrame for smooth 60fps target

### Browser & Node.js Support
- Module formats for all environments (ESM, CJS, UMD)
- DOM events (requestAnimationFrame, canvas context)
- Headless Node.js compatible with proper guards
- Engine size target: ≤45KB gzipped

---

## Future Roadmap

### v1.1 (Planned)
- Canvas2D renderer plugin
- DevTools Inspector plugin
- Movement Composer improvements
- Performance metrics integration

### v1.x (Planned)
- Vue 3 wrapper component
- React wrapper component
- Biomech validator plugin

### v2.0 (Planned)
- Real-time MediaPipe/TensorFlow.js camera input integration
- WebGL 3D rig plugin (Three.js)
- Advanced IK solver plugin

### Future
- Movement marketplace integration
- Cloud sync for editor-created movements
- Advanced analytics for rehab apps
