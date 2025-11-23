# Renderer Plugin Quick Start

## Installation

```typescript
import { PoseVCore, Canvas2DRenderer } from 'posev';

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const renderer = new Canvas2DRenderer(canvas);
const pose = new PoseVCore();

await pose.use(renderer);
```

## Basic Rendering

```typescript
// Load and play animation
await pose.load('squat');
await pose.play();

// Renderer automatically subscribes to frame events and renders
```

## Configuration

```typescript
renderer.setConfig({
  boneColor: '#333333',
  boneWidth: 3,
  jointRadius: 5,
  muscleHighlightColor: '#ff6b6b',
  backgroundColor: '#ffffff',
  scale: 1,
});
```

## Muscle Highlighting

```typescript
// Get available muscles
const muscles = renderer.getMuscleGroups();
muscles.forEach(m => console.log(m.name));

// Highlight a muscle
renderer.highlightMuscle('biceps_r');
renderer.highlightMuscle('quad_l', '#00ff00');

// Clear highlights
renderer.clearHighlights();
```

## Responsive Sizing

```typescript
// Automatically handles DPI scaling
renderer.setSize(1024, 768);

window.addEventListener('resize', () => {
  const rect = canvas.getBoundingClientRect();
  renderer.setSize(rect.width, rect.height);
});
```

## Dynamic Highlighting

```typescript
pose.on('frameUpdate', ({ progress }) => {
  renderer.clearHighlights();
  
  if (progress < 0.33) {
    renderer.highlightMuscle('quad_r');
    renderer.highlightMuscle('quad_l');
  } else if (progress < 0.66) {
    renderer.highlightMuscle('hamstring_r');
    renderer.highlightMuscle('hamstring_l');
  } else {
    renderer.highlightMuscle('pecs');
  }
});
```

## Features

✅ **High-DPI Support** — Automatic Retina/2x/3x scaling  
✅ **Object Pooling** — Efficient memory usage  
✅ **Dirty Checking** — Performance optimized rendering  
✅ **Muscle Highlighting** — Visual emphasis  
✅ **Customizable** — Full configuration control  
✅ **Plugin Compatible** — Seamless PoseV integration  

## Default Muscles

| Muscle ID | Name | Bones |
| --- | --- | --- |
| `biceps_r` | Right Biceps | shoulder_r-elbow_r |
| `biceps_l` | Left Biceps | shoulder_l-elbow_l |
| `triceps_r` | Right Triceps | elbow_r-wrist_r |
| `triceps_l` | Left Triceps | elbow_l-wrist_l |
| `quad_r` | Right Quad | hip_r-knee_r |
| `quad_l` | Left Quad | hip_l-knee_l |
| `hamstring_r` | Right Hamstring | knee_r-ankle_r |
| `hamstring_l` | Left Hamstring | knee_l-ankle_l |
| `pecs` | Pectorals | shoulder_r-chest, shoulder_l-chest |
| `lats` | Lat Dorsi | shoulder_r-hip_r, shoulder_l-hip_l |

## Cleanup

```typescript
// When done
renderer.dispose();
```

---

See [CANVAS2D_RENDERER_GUIDE.md](./CANVAS2D_RENDERER_GUIDE.md) for detailed documentation.
