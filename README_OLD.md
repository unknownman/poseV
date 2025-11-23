# 📘 PoseV — Enterprise Biomechanical Animation SDK (v1.0)

**PoseV** is a professional-grade, framework-agnostic biomechanical animation SDK. It abstracts skeletal motion into a lightweight, modular engine, featuring a plugin architecture, standardized rig definitions, and a strictly typed state machine.

| Project Info | Details |
| :--- | :--- |
| **Version** | 1.0.0 (Gold Candidate) |
| **Target Audience** | Sports Tech, Health Apps, Rehab Tools |
| **Core Size** | **≤ 45KB (gzipped)** |
| **Module Formats** | ESM, CJS, UMD |
| **Status** | ✅ Core + Rig + Movement + Debug + Vue3 Complete |

---

## Framework Integrations

- **Vue 3** — Full Composition API wrapper with lifecycle management ([Guide](./VUE_WRAPPER_GUIDE.md) | [Quick Start](./VUE_QUICK_START.md))
- **React** — Coming soon
- **Svelte** — Coming soon

---

## Quick Start

### Installation

```bash
npm install posev
```

### Basic Usage

```typescript
import { PoseVCore } from 'posev';

// Create engine
const pose = new PoseVCore();

// Preload assets
await pose.assets.preload([
  { id: 'std-human', src: '/rigs/standard-human.json', type: 'rig' },
  { id: 'squat', src: '/moves/squat.json', type: 'movement' },
]);

// Load and play
await pose.load('squat');
await pose.play();

// Listen to events
pose.on('frameUpdate', ({ progress }) => {
  console.log(`Progress: ${(progress * 100).toFixed(1)}%`);
});

pose.on('movementEnd', () => {
  console.log('Animation complete!');
});
```

### With Plugins

```typescript
import { PoseVCore } from 'posev';
import { Canvas2DRenderer } from '@posev/plugin-canvas2d';

const pose = new PoseVCore();

// Install renderer plugin
await pose.use(new Canvas2DRenderer({
  canvas: document.getElementById('canvas'),
}));

// Now animations render automatically
await pose.load('squat');
await pose.play();
```

---

## Documentation

### Core
- **[Implementation Guide](docs/IMPLEMENTATION.md)** — Core module architecture
- **[API Reference](docs/API.md)** — Complete method signatures
- **[Plugin Guide](docs/PLUGIN_GUIDE.md)** — How to write plugins
- **[Movement Format](docs/MOVEMENT_FORMAT.md)** — MovementJSON schema
- **[State Machine](docs/STATE_MACHINE.md)** — FSM diagram and transitions

### Extensions
- **[Vue 3 Wrapper Guide](VUE_WRAPPER_GUIDE.md)** — Full Composition API integration
- **[Vue 3 Quick Start](VUE_QUICK_START.md)** — 5-minute setup with examples
- **[Vue 3 Summary](VUE_WRAPPER_SUMMARY.md)** — Implementation details and metrics
- **[Security](docs/SECURITY.md)** — Sanitization and threat model
- **[Animation Engine Guide](ANIMATION_ENGINE_GUIDE.md)** — Timeline & interpolation
- **[Canvas2D Renderer Guide](CANVAS2D_RENDERER_GUIDE.md)** — 2D rendering system
- **[Debug Visualization Guide](DEBUG_VISUALIZATION_GUIDE.md)** — Debug tools and profiling


---

---

## 1. High-Level System Design

The architecture is built around a **Micro-Kernel** pattern. The Core is minimal, and features (even rendering) are extensions.

```mermaid
graph TD
    App[Host Application] --> |API Calls| Core[PoseV Core]
    
    subgraph "Core Kernel"
        Core --> StateMachine[State Machine]
        Core --> PluginMgr[Plugin Manager]
        Core --> AssetMgr[Asset Loader]
        Core --> EventBus[Event Emitter]
    end

    subgraph "Logic Layer"
        Core --> Anim[Animation Engine]
        Core --> Validator[Biomech Validator]
    end

    subgraph "Data Layer"
        Rig[Rig Definition] -.-> Anim
        JSON[Movement Data] -.-> Anim
    end

    subgraph "Ecosystem (Plugins)"
        PluginMgr --> Renderer[Canvas/WebGL Renderer]
        PluginMgr --> Inspector[DevTools Inspector]
        PluginMgr --> Editor[Movement Composer]
    end
    
    Renderer --> Screen[DOM Output]
```

---

## 2. The Core State Machine

To prevent race conditions (e.g., playing before loading), the engine follows a strict Finite State Machine (FSM).

```typescript
export enum EngineState {
  IDLE = 'idle',           // Initial state
  LOADING = 'loading',     // Fetching/Parsing assets
  READY = 'ready',         // Data loaded, ready to play
  PLAYING = 'playing',     // Animation loop active
  PAUSED = 'paused',       // Animation loop frozen
  ERROR = 'error',         // Critical failure
  DISPOSED = 'disposed'    // Instance destroyed
}

// API
pose.getState(); // returns EngineState
pose.on('stateChange', (oldState, newState) => { ... });
```

---

## 3. Rig Definition System (Static Anatomy)

We separate **Anatomy** (what connects to what) from **Motion** (positions over time). This allows efficient rendering of bones without redundant data in every frame.

```typescript
export interface SkeletonRig {
  id: string;             // e.g., "human-standard-15"
  joints: string[];       // List of valid joint IDs
  bones: [string, string][]; // Pairs: ['hip_r', 'knee_r']
  rootJoint: string;      // 'hip_center'
}

// Default Rig provided by SDK
export const StandardHumanRig: SkeletonRig = {
  id: 'std-human',
  joints: ['head', 'neck', 'shoulder_r', ...],
  bones: [
    ['neck', 'head'],
    ['shoulder_r', 'elbow_r'],
    // ...
  ],
  rootJoint: 'hip_center'
};
```

---

## 4. Plugin Architecture

PoseV is extensible via a standardized API. This allows 3rd-party developers to add physics, new renderers, or analysis tools.

```typescript
export interface PoseVPlugin {
  id: string;
  version: string;
  install(core: PoseVCore): void;
  destroy?(): void;
}

// Usage
import { WebGLRenderer } from '@posev/plugin-webgl';
import { PhysicsConstraint } from '@posev/plugin-physics';

const pose = new PoseVCore();
pose.use(new WebGLRenderer());
pose.use(new PhysicsConstraint({ maxKneeAngle: 180 }));
```

---

## 5. Asset Management & Preloading

Includes a built-in asset manager with caching and concurrent loading support.

```typescript
// Preload for smooth UX
await pose.assets.preload([
  { id: 'squat', src: '/moves/squat.json' },
  { id: 'lunge', src: 'https://cdn.api.com/lunge.json' }
]);

// Switch instantly
pose.load('squat');
```

---

## 6. Error Handling & Diagnostics

We use a structured Error Catalog for easier debugging and localized UI messages.

**Error Class:**
```typescript
class PoseVError extends Error {
  constructor(
    public code: string,  // e.g., 'P-2001'
    public message: string,
    public details?: any
  ) { super(message); }
}
```

**Error Catalog:**
| Code | Category | Meaning |
| :--- | :--- | :--- |
| `P-1001` | Loader | JSON Parse Failed / Invalid Schema |
| `P-1002` | Loader | Asset Fetch Timeout |
| `P-2001` | Biomech | Joint Missing in Keyframe (based on Rig) |
| `P-2002` | Biomech | Bone Length Violation (>15% variance) |
| `P-3001` | Renderer | Canvas Context Lost |

---

## 7. Profiling & Performance Metrics

For high-end applications, we expose deep performance telemetry.

```typescript
interface PerformanceMetrics {
  fps: number;
  cpuTime: number;      // ms spent in JS logic
  renderTime: number;   // ms spent in draw calls
  droppedFrames: number;
  memoryUsage?: number; // Approximate heap usage
}

pose.debug.enableProfiling(true);
pose.on('metrics', (m: PerformanceMetrics) => updateStatsPanel(m));
```

---

## 8. Movement Composer (Programmatic API)

A builder pattern to generate or modify movements on the fly (useful for editors or correcting data).

```typescript
import { MovementComposer } from 'posev/utils';

const move = new MovementComposer('CustomSquat')
  .setRig(StandardHumanRig)
  .addKeyframe(0, startPose)
  .addKeyframe(1000, endPose)
  .smooth(0.5) // Apply smoothing algorithm
  .export();   // Returns MovementJSON
```

---

## 9. Security & Safety

Since the engine processes external JSON, security is paramount.

1.  **Sanitization:** The `Loader` strips any non-standard properties from JSON to prevent Prototype Pollution.
2.  **Limits:** Hard limits on `keyframe` count (e.g., max 10,000) and `joint` count to prevent Denial of Service (DoS) via memory exhaustion.
3.  **No Eval:** The engine strictly uses `JSON.parse` and never `eval` or `Function()`.

---

## 10. Testing Strategy

*   **Unit Tests (Vitest):**
    *   Math utilities (Vectors, Interpolation, Angles).
    *   State Machine transitions.
    *   Composer logic.
*   **Snapshot Tests:**
    *   Render a specific frame to an off-screen canvas.
    *   Compare `canvas.toDataURL()` hash against a known "Golden Master" image to detect visual regressions.
*   **Integration Tests:**
    *   Load a full movement -> verify `onFrame` events emit correctly -> verify `onEnd` fires.

---

## 11. Long-Term Vision (Roadmap)

*   **v1.x:** Stable Core, Canvas2D, Vue 3 & React Wrappers.
*   **v2.0:** **Real-time Camera Input** (Integration with MediaPipe/TensorFlow.js) to drive the rig.
*   **v2.x:** WebGL 3D Rig (Three.js Plugin) allowing 360-degree rotation.
*   **Future:** A "Marketplace" for validated sports movements (Squat, Deadlift, Tennis Serve).

