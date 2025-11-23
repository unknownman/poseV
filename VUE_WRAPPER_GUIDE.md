# Vue 3 Wrapper for PoseV

Complete Vue 3 integration for PoseV v1.0 with **Composition API**, **lifecycle management**, and **reactive state synchronization**.

---

## Installation

```bash
npm install posev vue@3
```

---

## Quick Start

### Basic Component Usage

```vue
<template>
  <div>
    <PoseV
      movement="squat"
      :autoplay="false"
      @frame="onFrame"
      @stateChange="onStateChange"
      ref="poseVRef"
    />
    
    <button @click="play">Play</button>
    <button @click="pause">Pause</button>
    <button @click="stop">Stop</button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { PoseV } from 'posev/vue';

const poseVRef = ref();

const play = () => poseVRef.value?.play();
const pause = () => poseVRef.value?.pause();
const stop = () => poseVRef.value?.stop();

const onFrame = (frame: { currentTime: number; duration: number; progress: number }) => {
  console.log(`Progress: ${(frame.progress * 100).toFixed(1)}%`);
};

const onStateChange = (event: { fromState: string; toState: string }) => {
  console.log(`State: ${event.fromState} → ${event.toState}`);
};
</script>
```

---

## Component Props

### `movement`
- **Type:** `string` (required)
- **Description:** Movement ID to load and play
- **Example:** `movement="squat"`
- **Reactive:** Yes – changes reload the animation

### `core`
- **Type:** `PoseVCore` (optional)
- **Description:** External PoseVCore instance. If not provided, a new instance is created
- **Default:** New instance created on mount

### `plugins`
- **Type:** `PoseVPlugin[]`
- **Description:** Array of plugins to install on mount
- **Example:** `[new PhysicsPlugin(), new InspectorPlugin()]`

### `renderer`
- **Type:** `{ type: 'canvas2d' | 'webgl' | 'custom'; config?: Record<string, any> }`
- **Description:** Renderer configuration for automatic setup
- **Example:** `{ type: 'canvas2d', config: { antialiasing: true } }`

### `debug`
- **Type:** `boolean`
- **Default:** `false`
- **Description:** Enable debug overlay showing FPS, state, and metrics

### `autoplay`
- **Type:** `boolean`
- **Default:** `false`
- **Description:** Automatically start playback on mount

### `speed`
- **Type:** `number`
- **Default:** `1`
- **Description:** Initial playback speed (0.1 to 2.0)
- **Reactive:** Yes – updates playback speed in real-time

### `loop`
- **Type:** `boolean`
- **Default:** `false`
- **Description:** Loop animation when it ends

### `strictValidation`
- **Type:** `boolean`
- **Default:** `true`
- **Description:** Enable strict biomechanical validation

### `class`
- **Type:** `string`
- **Description:** CSS class for container div

### `style`
- **Type:** `Record<string, string>`
- **Description:** Inline styles for container div

---

## Component Emits

### `frame`
Emitted on every animation frame.

```typescript
@frame="(frame) => {
  console.log(frame.currentTime); // ms
  console.log(frame.duration);    // ms
  console.log(frame.progress);    // 0-1
}"
```

### `stateChange`
Emitted when engine state changes.

```typescript
@stateChange="(event) => {
  console.log(event.fromState); // 'idle' | 'loading' | 'ready' | etc.
  console.log(event.toState);
}"
```

### `error`
Emitted when an error occurs.

```typescript
@error="(error) => {
  console.log(error.code);     // 'P-INIT-001', etc.
  console.log(error.message);
  console.log(error.details);
}"
```

### `complete`
Emitted when animation finishes.

```typescript
@complete="() => console.log('Animation complete!')"
```

### `ready`
Emitted when engine is ready to play.

```typescript
@ready="(event) => {
  console.log(event.core); // PoseVCore instance
}"
```

### `play`
Emitted when playback starts.

```typescript
@play="() => console.log('Playing')"
```

### `pause`
Emitted when playback pauses.

```typescript
@pause="() => console.log('Paused')"
```

### `stop`
Emitted when playback stops.

```typescript
@stop="() => console.log('Stopped')"
```

---

## Exposed Methods

Access component methods via template ref:

```typescript
const poseVRef = ref();

// Playback control
await poseVRef.value.play();
await poseVRef.value.pause();
await poseVRef.value.stop();

// Seeking
await poseVRef.value.seek(5000); // Jump to 5 seconds
await poseVRef.value.togglePlayPause();

// State access
const core = poseVRef.value.getCore();    // PoseVCore instance
const state = poseVRef.value.getState();  // Current state
const isReady = poseVRef.value.isReady(); // Is initialized?

// DOM access
const container = poseVRef.value.getContainer();
```

---

## Composable: `usePoseV`

Standalone composable for managing PoseVCore without component overhead.

### Usage

```typescript
import { usePoseV } from 'posev/vue';
import { PoseVCore } from 'posev';

const core = new PoseVCore();
const {
  state,
  speed,
  volume,
  formattedTime,
  formattedDuration,
  isSeekable,
  canPlay,
  play,
  pause,
  stop,
  seek,
  seekToProgress,
  setSpeed,
  togglePlayPause,
  init,
  cleanup,
} = usePoseV(core);

// Initialize
init();

// Use state
watch(
  () => state.value.isPlaying,
  (isPlaying) => {
    console.log(isPlaying ? 'Playing' : 'Not playing');
  }
);

// Control playback
await play();
await pause();
await seek(2000); // Jump to 2 seconds
setSpeed(1.5);    // 1.5x speed

// Cleanup on unmount
onUnmounted(() => cleanup());
```

### State Interface

```typescript
interface PoseVState {
  state: EngineState;        // 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'error'
  progress: number;          // 0-1
  isPlaying: boolean;
  currentTime: number;       // ms
  duration: number;          // ms
  error: Error | null;
}
```

### Computed Properties

- **`formattedTime`**: Current time as `MM:SS` string
- **`formattedDuration`**: Duration as `MM:SS` string
- **`isSeekable`**: Can user seek in current state?
- **`canPlay`**: Can animation be played?

---

## Full Example: Player Control Component

```vue
<template>
  <div class="posev-player-control">
    <!-- Component -->
    <PoseV
      :movement="currentMovement"
      :autoplay="false"
      :speed="speed"
      :debug="debugEnabled"
      @frame="handleFrame"
      @stateChange="handleStateChange"
      @error="handleError"
      @complete="handleComplete"
      ref="playerRef"
    />

    <!-- Controls -->
    <div class="controls">
      <!-- Play/Pause -->
      <button @click="togglePlayPause" :disabled="!canPlay">
        {{ isPlaying ? '⏸ Pause' : '▶ Play' }}
      </button>

      <!-- Stop -->
      <button @click="stop">■ Stop</button>

      <!-- Speed Control -->
      <div class="speed-control">
        <label>Speed:</label>
        <input
          v-model.number="speed"
          type="range"
          min="0.25"
          max="2"
          step="0.25"
        />
        <span>{{ speed }}x</span>
      </div>

      <!-- Progress Slider -->
      <div class="progress-control">
        <span>{{ formattedTime }}</span>
        <input
          v-model.number="progress"
          type="range"
          min="0"
          max="1"
          step="0.01"
          @change="seekToProgress"
        />
        <span>{{ formattedDuration }}</span>
      </div>

      <!-- Debug Toggle -->
      <button @click="debugEnabled = !debugEnabled">
        {{ debugEnabled ? '🔍 Debug On' : '🔍 Debug Off' }}
      </button>
    </div>

    <!-- Status -->
    <div class="status" v-if="error">
      <strong>Error:</strong> {{ error.message }}
    </div>
    <div class="status" v-else>
      <strong>State:</strong> {{ currentState }}
      <strong>Progress:</strong> {{ (progress * 100).toFixed(1) }}%
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { PoseV } from 'posev/vue';
import type { PoseVState } from 'posev/vue';

const playerRef = ref();

const currentMovement = ref('squat');
const speed = ref(1);
const debugEnabled = ref(false);
const currentState = ref('idle');
const progress = ref(0);
const isPlaying = ref(false);
const error = ref<Error | null>(null);

const formattedTime = computed(() => {
  const state = playerRef.value?.getState() as PoseVState | undefined;
  if (!state) return '00:00';
  const s = Math.floor(state.currentTime / 1000);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
});

const formattedDuration = computed(() => {
  const state = playerRef.value?.getState() as PoseVState | undefined;
  if (!state) return '00:00';
  const s = Math.floor(state.duration / 1000);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
});

const canPlay = computed(() => {
  const state = playerRef.value?.getState() as PoseVState | undefined;
  return state?.state === 'ready' || state?.state === 'paused';
});

const togglePlayPause = async () => {
  if (isPlaying.value) {
    await playerRef.value?.pause();
  } else {
    await playerRef.value?.play();
  }
};

const stop = async () => {
  await playerRef.value?.stop();
};

const seekToProgress = async () => {
  const state = playerRef.value?.getState() as PoseVState | undefined;
  if (state && state.duration > 0) {
    await playerRef.value?.seek(progress.value * state.duration);
  }
};

const handleFrame = (frame: { progress: number; currentTime: number; duration: number }) => {
  progress.value = frame.progress;
};

const handleStateChange = (event: { fromState: string; toState: string }) => {
  currentState.value = event.toState;
  isPlaying.value = event.toState === 'playing';
};

const handleError = (err: { code: string; message: string; details?: any }) => {
  error.value = new Error(`${err.code}: ${err.message}`);
};

const handleComplete = () => {
  isPlaying.value = false;
};

// Update progress when component state changes
watch(
  () => playerRef.value?.getState(),
  (state: PoseVState | undefined) => {
    if (state) {
      progress.value = state.progress;
      error.value = state.error;
    }
  },
  { deep: true }
);
</script>

<style scoped>
.posev-player-control {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem;
  border: 1px solid #ccc;
  border-radius: 8px;
}

.controls {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  align-items: center;
}

.speed-control,
.progress-control {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.progress-control input {
  flex: 1;
  min-width: 200px;
}

.status {
  padding: 0.5rem;
  font-size: 0.875rem;
  color: #666;
  display: flex;
  gap: 1rem;
}

.status strong {
  color: #333;
}
</style>
```

---

## TypeScript Support

The wrapper is fully typed with:

```typescript
// Props interface
interface PoseVProps {
  movement: string;
  core?: PoseVCore;
  plugins?: PoseVPlugin[];
  renderer?: { type: 'canvas2d' | 'webgl' | 'custom'; config?: Record<string, any> };
  debug?: boolean;
  autoplay?: boolean;
  speed?: number;
  loop?: boolean;
  strictValidation?: boolean;
  class?: string;
  style?: Record<string, string>;
}

// Emits
type PoseVEmits = {
  frame: [{ currentTime: number; duration: number; progress: number }];
  stateChange: [{ fromState: EngineState; toState: EngineState }];
  error: [{ code: string; message: string; details?: unknown }];
  complete: [];
  ready: [{ core: PoseVCore }];
  play: [];
  pause: [];
  stop: [];
};

// State
interface PoseVState {
  state: EngineState;
  progress: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  error: Error | null;
}
```

---

## Features

✅ **Composition API** — Full Vue 3 Composition API support  
✅ **Reactive State** — Automatic state synchronization with Vue reactivity  
✅ **Lifecycle Management** — Proper initialization and cleanup  
✅ **Event Forwarding** — All engine events as component emits  
✅ **Template Refs** — Expose methods for programmatic control  
✅ **Plugin Support** — Install custom plugins on mount  
✅ **Lazy Renderer Loading** — Async renderer initialization  
✅ **Type Safety** — Full TypeScript support with strict mode  
✅ **Zero Overhead** — Tree-shakeable, no unused code  
✅ **Error Handling** — Comprehensive error reporting  

---

## Troubleshooting

### Animation won't play
- Ensure movement is preloaded: `core.assets.preload([...])` before loading
- Check that `core.getState()` is `READY` before calling `play()`
- Verify movement JSON is valid and matches rig structure

### State not updating
- Ensure `@frame` or `@stateChange` events are connected
- Check that composable `init()` is called before operations
- Verify event listeners weren't removed by accident

### Memory leaks
- Always call `cleanup()` or unmount component properly
- Component automatically disposes on unmount
- Manual cleanup needed if using composable directly

### TypeScript errors
- Update Vue types: `npm install --save-dev @vue/test-utils@next`
- Use `skipLibCheck: true` in tsconfig if needed
- Ensure Vue 3 types are installed: `npm install --save-dev typescript @vue/language-core`

---

## Building

```bash
# Build Vue wrapper
npm run build

# Build watch mode
npm run dev

# TypeScript check
npx tsc --skipLibCheck

# Lint
npm run lint

# Format
npm run format
```

---

## Browser Support

- Modern browsers with ES2020 support
- Safari 13+
- Chrome 88+
- Firefox 87+
- Edge 88+

---

## License

MIT
