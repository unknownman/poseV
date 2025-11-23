# Debug & Visualization Quick Start

## Installation & Basic Setup

```typescript
import {
  DebugOverlay,
  BoneValidator,
  JointAngleDetector,
  MuscleActivationVisualizer,
  FrameStepper,
} from 'posev';

// Create instances
const overlay = new DebugOverlay();
const validator = new BoneValidator();
const angleDetector = new JointAngleDetector();
const muscleViz = new MuscleActivationVisualizer();
const stepper = new FrameStepper(engine);

// Enable overlay
overlay.setEnabled(true);
```

## Debug Overlay

```typescript
// Position and appearance
overlay.setPosition('top-right');
overlay.setOpacity(0.9);
overlay.setFontSize(12);

// Update stats
overlay.updateStats({
  fps: 60,
  frameTime: 16.67,
  cpuTime: 2.5,
  progress: 0.5,
  state: 'playing',
  bonesRendered: 50,
});

// Toggle
overlay.toggle();
```

## Bone Validator

```typescript
// Setup
validator.setTolerance(0.15);  // 15% variance
validator.setCheckNaN(true);

// Set baseline
validator.setBaseline(baselinePose, rig);

// Validate
const report = validator.validate(pose, rig);

if (!report.valid) {
  console.error(`${report.issueCount} issues found`);
  console.error(validator.getSummary());
}
```

## Joint Angle Detector

```typescript
// Set constraints
angleDetector.setConstraint('knee_r', 0, 180);
angleDetector.setConstraint('elbow_r', 15, 170);

// Detect angles
const angles = angleDetector.detectAngles(pose, rig);

for (const angle of angles) {
  const check = angleDetector.checkConstraint(angle.jointId, angle.angle);
  if (!check.valid) console.warn(check.message);
}

// Get history
const history = angleDetector.getHistory('knee_r');
console.log(`Range: ${history.minAngle}° - ${history.maxAngle}°`);
```

## Muscle Activation

```typescript
// Define muscles
muscleViz.defineMuscle('biceps_r', ['shoulder_r-elbow_r']);
muscleViz.defineMuscle('quad_r', ['hip_r-knee_r']);

// Detect activation
const activations = muscleViz.detectActivations(pose, rig);

// Get heatmap
const heatmap = muscleViz.getHeatmap(activations);
for (const entry of heatmap) {
  renderer.highlightMuscle(entry.boneId, entry.color);
}

// Statistics
console.log(`Peak: ${muscleViz.getPeakActivation('biceps_r') * 100}%`);
console.log(`Avg: ${muscleViz.getAverageActivation('biceps_r') * 100}%`);
```

## Frame Stepper

```typescript
// Stepping mode
stepper.enableSteppingMode();
stepper.stepForward();
stepper.stepBackward();
stepper.goToStart();
stepper.goToEnd();

// Jump
stepper.jumpToTime(1500);      // ms
stepper.jumpToProgress(0.5);   // 0-1

// Auto-stepping
stepper.startAutoStep('forward');
stepper.setAutoStepDelay(50);
stepper.stopAutoStep();

// Slow-motion
stepper.enableSlowMotion(0.5); // 0.5x speed

// Get state
const state = stepper.getState();
console.log(state);
// { steppingMode: true, autoStepping: false, ... }
```

## Complete Integration Example

```typescript
import { PoseVCore, Canvas2DRenderer, AnimationEngine } from 'posev';
import {
  DebugOverlay,
  BoneValidator,
  JointAngleDetector,
  MuscleActivationVisualizer,
  FrameStepper,
} from 'posev';

// Setup core
const pose = new PoseVCore();
const engine = pose.engine;
const renderer = new Canvas2DRenderer(canvas);
await pose.use(renderer);

// Setup debug tools
const overlay = new DebugOverlay();
const validator = new BoneValidator();
const angles = new JointAngleDetector();
const muscles = new MuscleActivationVisualizer();
const stepper = new FrameStepper(engine);

// Configure
overlay.setEnabled(true);
validator.setBaseline(baselinePose, rig);
angles.setConstraint('knee_r', 0, 180);
muscles.defineMuscle('biceps_r', ['shoulder_r-elbow_r']);

// Load and play
await pose.load('squat');
await pose.play();

// Monitor
engine.onFrameUpdate(({ pose: currentPose, currentTime }) => {
  // Validation
  const boneCheck = validator.validate(currentPose, rig);
  if (!boneCheck.valid) console.warn('Bone issues!');

  // Analysis
  const angles = angleDetector.detectAngles(currentPose, rig);
  const activations = muscles.detectActivations(currentPose, rig, currentTime);

  // Visualization
  for (const entry of muscles.getHeatmap(activations)) {
    renderer.highlightMuscle(entry.boneId, entry.color);
  }

  // Overlay
  overlay.updateStats({
    fps: 60,
    progress: engine.getProgress(),
    state: 'playing',
  });
});

// Keyboard control (optional)
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') stepper.enableSteppingMode();
  if (e.code === 'ArrowRight') stepper.stepForward();
  if (e.code === 'ArrowLeft') stepper.stepBackward();
});
```

## Features At a Glance

| Feature | Purpose | API |
| --- | --- | --- |
| **Debug Overlay** | Stats display | `setEnabled()`, `updateStats()` |
| **Bone Validator** | Anomaly detection | `validate()`, `setBaseline()` |
| **Angle Detector** | Joint analysis | `detectAngles()`, `setConstraint()` |
| **Muscle Activation** | Motion intensity | `detectActivations()`, `getHeatmap()` |
| **Frame Stepper** | Frame control | `stepForward()`, `enableSlowMotion()` |

## Production Safety

All debug features are:
- ✅ Completely optional
- ✅ Zero overhead if unused
- ✅ Tree-shakeable by bundlers
- ✅ No side effects on core
- ✅ Conditionally importable

```typescript
// Only load debug in development
if (process.env.NODE_ENV === 'development') {
  import('posev').then(({ DebugOverlay }) => {
    // Use debug tools
  });
}
```

---

See [DEBUG_VISUALIZATION_GUIDE.md](./DEBUG_VISUALIZATION_GUIDE.md) for complete documentation.
