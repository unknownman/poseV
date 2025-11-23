# Vue 3 Wrapper — Quick Start

Fast integration guide for PoseV Vue 3 wrapper.

---

## 5-Minute Setup

### 1. Install

```bash
npm install posev vue@3
```

### 2. Import Component

```typescript
import { PoseV } from 'posev/vue';
```

### 3. Use in Template

```vue
<template>
  <PoseV movement="squat" :autoplay="false" @frame="onFrame" ref="player" />
  <button @click="() => player.play()">Play</button>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { PoseV } from 'posev/vue';

const player = ref();

const onFrame = (frame) => {
  console.log(`Progress: ${(frame.progress * 100).toFixed(1)}%`);
};
</script>
```

---

## Common Patterns

### Pattern 1: Preload Assets + Render

```vue
<template>
  <div>
    <select v-model="selectedMovement">
      <option>squat</option>
      <option>lunge</option>
      <option>deadlift</option>
    </select>
    <PoseV :movement="selectedMovement" :renderer="{ type: 'canvas2d' }" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { PoseVCore } from 'posev';
import { PoseV } from 'posev/vue';

const selectedMovement = ref('squat');
const core = new PoseVCore();

onMounted(async () => {
  // Preload all assets
  await core.assets.preload([
    { id: 'squat', src: '/movements/squat.json' },
    { id: 'lunge', src: '/movements/lunge.json' },
    { id: 'deadlift', src: '/movements/deadlift.json' },
  ]);
});
</script>
```

### Pattern 2: Composable Direct Usage

```typescript
import { usePoseV } from 'posev/vue';
import { PoseVCore } from 'posev';

const core = new PoseVCore();
const {
  state,
  play,
  pause,
  seek,
  setSpeed,
  init,
  cleanup,
} = usePoseV(core);

// Setup
init();

// Control
await play();
setSpeed(1.5);
await seek(5000);

// Listen to state
watch(
  () => state.value.progress,
  (progress) => {
    console.log(`${(progress * 100).toFixed(1)}%`);
  }
);

// Cleanup
onUnmounted(() => cleanup());
```

### Pattern 3: Full Player with Controls

```vue
<template>
  <div class="player">
    <div class="viewport">
      <PoseV
        :movement="movement"
        :speed="speed"
        :debug="debug"
        @frame="onFrame"
        @complete="onComplete"
        ref="playerRef"
      />
    </div>

    <div class="controls">
      <button @click="togglePlay">{{ isPlaying ? 'Pause' : 'Play' }}</button>
      <input v-model.number="progress" type="range" min="0" max="1" step="0.01" @change="seek" />
      <span>{{ formatTime(currentTime) }} / {{ formatTime(duration) }}</span>
      <input v-model.number="speed" type="range" min="0.25" max="2" step="0.25" />
      <span>{{ speed }}x</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { PoseV } from 'posev/vue';

const playerRef = ref();
const movement = ref('squat');
const speed = ref(1);
const debug = ref(false);
const isPlaying = ref(false);
const progress = ref(0);
const currentTime = ref(0);
const duration = ref(0);

const togglePlay = async () => {
  isPlaying.value ? await playerRef.value.pause() : await playerRef.value.play();
};

const seek = async () => {
  await playerRef.value.seek(progress.value * duration.value);
};

const onFrame = (frame) => {
  currentTime.value = frame.currentTime;
  duration.value = frame.duration;
  progress.value = frame.progress;
};

const onComplete = () => {
  isPlaying.value = false;
};

const formatTime = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
};
</script>

<style scoped>
.player {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.controls input[type='range'] {
  flex: 1;
}
</style>
```

---

## Props Reference (Cheat Sheet)

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| `movement` | `string` | required | Movement ID to play |
| `autoplay` | `boolean` | `false` | Auto-start on mount |
| `speed` | `number` | `1` | Playback speed (0.1-2.0) |
| `debug` | `boolean` | `false` | Show debug overlay |
| `loop` | `boolean` | `false` | Loop when finished |
| `renderer` | `object` | undefined | `{ type: 'canvas2d', config: {...} }` |
| `plugins` | `array` | `[]` | Custom plugins to install |
| `core` | `PoseVCore` | undefined | External core instance |
| `strictValidation` | `boolean` | `true` | Strict biomech validation |
| `class` | `string` | undefined | CSS class |
| `style` | `object` | undefined | Inline styles |

---

## Emits Reference (Cheat Sheet)

| Event | Payload | When |
|-------|---------|------|
| `@frame` | `{ currentTime, duration, progress }` | Every frame |
| `@stateChange` | `{ fromState, toState }` | State changed |
| `@error` | `{ code, message, details }` | Error occurred |
| `@complete` | none | Animation finished |
| `@ready` | `{ core }` | Ready to play |
| `@play` | none | Playback started |
| `@pause` | none | Playback paused |
| `@stop` | none | Playback stopped |

---

## Methods Reference (Cheat Sheet)

Access via template ref:

```typescript
// Playback
await playerRef.play();
await playerRef.pause();
await playerRef.stop();
await playerRef.seek(ms);
await playerRef.togglePlayPause();

// State
const core = playerRef.getCore();
const state = playerRef.getState();
const isReady = playerRef.isReady();
const container = playerRef.getContainer();
```

---

## State Interface

```typescript
interface PoseVState {
  state: EngineState;        // 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'error'
  progress: number;          // 0-1
  isPlaying: boolean;
  currentTime: number;       // milliseconds
  duration: number;          // milliseconds
  error: Error | null;       // Error object if state === 'error'
}
```

---

## Error Codes

| Code | Meaning |
|------|---------|
| `P-INIT-001` | Failed to initialize PoseVCore |
| `P-PLUGIN-001` | Failed to install plugins |
| `P-LOAD-001` | Failed to load movement |
| `P-LOAD-002` | Failed to reload movement |

---

## Troubleshooting

**Q: Component doesn't render**  
A: Check movement is preloaded, not just loaded. Use `core.assets.preload([...])`.

**Q: Events not firing**  
A: Ensure events are connected in template, e.g., `@frame="onFrame"`.

**Q: State not updating in watch**  
A: Access state via `playerRef.value.getState()` or use composable directly.

**Q: Memory leak warning**  
A: Component auto-disposes on unmount. If using composable, call `cleanup()` manually.

**Q: Speed changes not working**  
A: Update the `speed` prop, which is reactive and updates the core.

---

## Full TypeScript Support

All types are exported from `posev/vue`:

```typescript
import {
  PoseV,
  usePoseV,
  type PoseVProps,
  type PoseVEmits,
  type PoseVState,
} from 'posev/vue';
```

---

## Next Steps

- See full guide: [VUE_WRAPPER_GUIDE.md](./VUE_WRAPPER_GUIDE.md)
- Learn animation engine: [ANIMATION_ENGINE_GUIDE.md](./ANIMATION_ENGINE_GUIDE.md)
- Explore plugins: [PLUGIN_GUIDE.md](./docs/PLUGIN_GUIDE.md)
