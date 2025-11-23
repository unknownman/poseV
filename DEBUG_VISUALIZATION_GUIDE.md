# Debug & Visualization System Documentation

## Overview

PoseV includes an optional, production-safe debugging and visualization system. All features are completely opt-in and can be safely excluded from production builds.

**Key Features:**
- 📊 **Debug Overlay** — Real-time statistics display
- 🦴 **Bone Validator** — Anatomical anomaly detection
- 📐 **Joint Angle Detector** — Range and constraint tracking
- 💪 **Muscle Activation** — Motion intensity visualization
- 🎬 **Frame Stepper** — Frame-by-frame animation control

---

## 1. Debug Overlay

### Overview

Non-intrusive statistics panel showing real-time performance metrics and animation state.

### Setup

```typescript
import { DebugOverlay, AnimationEngine } from 'posev';

const overlay = new DebugOverlay();
overlay.setEnabled(true);
```

### Configuration

```typescript
// Position
overlay.setPosition('top-right'); // 'top-left', 'top-right', 'bottom-left', 'bottom-right'

// Appearance
overlay.setOpacity(0.9);    // 0-1
overlay.setFontSize(12);    // pixels

// Toggle
overlay.toggle();
overlay.setEnabled(false);
```

### Updating Stats

```typescript
engine.onFrameUpdate((update) => {
  overlay.updateStats({
    fps: 60,
    frameTime: 16.67,
    cpuTime: 2.5,
    interpolationTime: 0.5,
    eventTime: 0.1,
    droppedFrames: 0,
    currentTime: update.currentTime,
    duration: update.duration,
    progress: update.progress,
    playbackSpeed: 1,
    state: 'playing',
    bonesRendered: 50,
    jointsRendered: 15,
    poolSize: { bones: 100, joints: 150 },
  });
});
```

### Display Format

```
═══ PoseV Debug ═══

State: playing
Progress: 45.2%
Time: 1500ms / 3000ms
Speed: 1.00x

FPS: 59.8
Frame: 16.74ms
CPU: 2.45ms
Interp: 0.52ms
Events: 0.08ms
Dropped: 0

Bones: 50
Joints: 15
Pools: 100/150
```

### Cleanup

```typescript
overlay.dispose();
```

---

## 2. Bone Integrity Validator

### Overview

Detects anatomical anomalies: missing joints, invalid lengths, disconnected bones, NaN/Infinity values.

### Setup

```typescript
import { BoneValidator } from 'posev';

const validator = new BoneValidator();

// Set baseline from a known-good pose
validator.setBaseline(baselinePose, rig);
```

### Configuration

```typescript
// Set bone length tolerance (default 15%)
validator.setTolerance(0.15);

// Enable/disable NaN checks
validator.setCheckNaN(true);
```

### Validation

```typescript
const report = validator.validate(currentPose, rig);

if (!report.valid) {
  console.error(`Found ${report.issueCount} issues:`);
  
  for (const issue of report.issues) {
    console.error(`[${issue.severity.toUpperCase()}] ${issue.message}`);
    console.error(`  Bone: ${issue.boneId}`);
    
    if (issue.value !== undefined) {
      console.error(`  Value: ${issue.value}, Expected: ${issue.expected}`);
    }
  }
}

for (const warning of report.warnings) {
  console.warn(`[WARNING] ${warning.message}`);
}
```

### Report Structure

```typescript
interface BoneValidationReport {
  valid: boolean;
  timestamp: number;
  totalBones: number;
  issueCount: number;
  issues: BoneIssue[];        // Errors
  warnings: BoneIssue[];      // Warnings
  averageBoneLength: number;
}

interface BoneIssue {
  type: 'missing_joint' | 'invalid_length' | 'disconnected' | 'nan' | 'infinite';
  boneId: string;
  fromJoint: string;
  toJoint: string;
  message: string;
  severity: 'warning' | 'error';
  value?: number;
  expected?: number;
  tolerance?: number;
}
```

### Example: Animation Validation

```typescript
engine.onFrameUpdate(({ pose }) => {
  const report = validator.validate(pose, rig);
  
  if (!report.valid) {
    console.warn(`Animation frame has issues: ${validator.getSummary()}`);
  }
});

// Get last report
const lastReport = validator.getLastReport();
console.log(validator.getSummary());
// Output: "Bones: 50 | Issues: 0 | Valid: YES | Avg Length: 1.25"
```

---

## 3. Joint Angle Detector

### Overview

Measures angles between connected bones, tracks angle history, validates against constraints.

### Setup

```typescript
import { JointAngleDetector } from 'posev';

const angleDetector = new JointAngleDetector();
```

### Detecting Angles

```typescript
const measurements = angleDetector.detectAngles(pose, rig);

for (const measurement of measurements) {
  console.log(`${measurement.jointId}: ${measurement.angle.toFixed(1)}°`);
  console.log(`  From: ${measurement.fromJoint}, To: ${measurement.toJoint}`);
  console.log(`  Radians: ${measurement.radians.toFixed(3)}`);
}
```

### Setting Constraints

```typescript
// Knee angle: 0-180°
angleDetector.setConstraint('knee_r', 0, 180);
angleDetector.setConstraint('knee_l', 0, 180);

// Elbow angle: 15-170°
angleDetector.setConstraint('elbow_r', 15, 170);
angleDetector.setConstraint('elbow_l', 15, 170);

// Shoulder angle: 0-180°
angleDetector.setConstraint('shoulder_r', 0, 180);
angleDetector.setConstraint('shoulder_l', 0, 180);
```

### Constraint Validation

```typescript
const measurements = angleDetector.detectAngles(pose, rig);

for (const measurement of measurements) {
  const constraint = angleDetector.checkConstraint(measurement.jointId, measurement.angle);
  
  if (!constraint.valid) {
    console.warn(`Constraint violation: ${constraint.message}`);
  }
}
```

### Angle History

```typescript
// Get history for specific angle
const history = angleDetector.getHistory('knee_r', 'hip_r', 'ankle_r');

if (history) {
  console.log(`Knee range: ${history.minAngle.toFixed(1)}° - ${history.maxAngle.toFixed(1)}°`);
  console.log(`Average: ${history.avgAngle.toFixed(1)}°`);
}

// Get all angles for a joint
const kneeHistory = angleDetector.getHistory('knee_r');
if (kneeHistory) {
  console.log(`Total measurements: ${kneeHistory.angles.length}`);
}
```

### Configuration

```typescript
// Keep ~5 seconds of history at 60 FPS
angleDetector.setMaxHistorySize(300);

// Clear history
angleDetector.clearHistory();

// Get summary
console.log(angleDetector.getSummary());
// Output:
// knee_r:ankle_r-hip_r: 25.3° - 150.2° (avg 87.5°)
// elbow_r:wrist_r-shoulder_r: 15.1° - 175.8° (avg 95.2°)
```

---

## 4. Muscle Activation Visualizer

### Overview

Tracks muscle motion intensity and provides heatmap visualization data.

### Setup

```typescript
import { MuscleActivationVisualizer } from 'posev';

const visualizer = new MuscleActivationVisualizer();

// Define muscles
visualizer.defineMuscle('biceps_r', ['shoulder_r-elbow_r']);
visualizer.defineMuscle('quad_r', ['hip_r-knee_r']);
visualizer.defineMuscle('hamstring_r', ['knee_r-ankle_r']);
```

### Detecting Activation

```typescript
engine.onFrameUpdate(({ pose, currentTime }) => {
  const activations = visualizer.detectActivations(pose, rig, currentTime);
  
  for (const activation of activations) {
    console.log(`${activation.muscleId}:`);
    console.log(`  Activation: ${(activation.activation * 100).toFixed(1)}%`);
    console.log(`  Velocity: ${activation.velocity.toFixed(2)} units/s`);
    console.log(`  Acceleration: ${activation.acceleration.toFixed(3)}`);
    console.log(`  Active: ${activation.isActive ? 'YES' : 'NO'}`);
  }
});
```

### Heatmap Visualization

```typescript
const activations = visualizer.detectActivations(pose, rig);
const heatmap = visualizer.getHeatmap(activations);

for (const entry of heatmap) {
  console.log(`${entry.boneId}: ${entry.color} (${(entry.activation * 100).toFixed(1)}%)`);
}

// Use in renderer
renderer.highlightMuscle('biceps_r', heatmapEntry.color);
```

### Configuration

```typescript
// Activation threshold (0-1)
visualizer.setActivationThreshold(0.1); // 10% = active

// Clear history
visualizer.clearHistory();

// Get statistics
console.log(`Peak biceps activation: ${visualizer.getPeakActivation('biceps_r') * 100}%`);
console.log(`Avg quad activation: ${visualizer.getAverageActivation('quad_r') * 100}%`);

// Get summary
console.log(visualizer.getSummary());
// Output:
// biceps_r: peak=87.3%, avg=45.2%
// quad_r: peak=92.1%, avg=62.5%
```

### Activation Levels

- **Blue** (0-25%) — Low/no activation
- **Cyan** (25-50%) — Light activation
- **Yellow** (50-75%) — Moderate activation
- **Red** (75-100%) — High activation

---

## 5. Frame Stepper

### Overview

Frame-by-frame animation control with slow-motion and stepping modes.

### Setup

```typescript
import { FrameStepper } from 'posev';

const stepper = new FrameStepper(engine);
```

### Stepping Mode

```typescript
// Enable frame-by-frame mode
stepper.enableSteppingMode();

// Step forward
stepper.stepForward();

// Step backward
stepper.stepBackward();

// Go to start/end
stepper.goToStart();
stepper.goToEnd();

// Disable stepping (resume normal playback)
stepper.disableSteppingMode();
```

### Jumping to Specific Frames

```typescript
// Jump to absolute time (ms)
stepper.jumpToTime(1500);

// Jump to progress (0-1)
stepper.jumpToProgress(0.5); // Go to 50%
```

### Slow-Motion Playback

```typescript
// Play at 0.5x speed
stepper.enableSlowMotion(0.5);

// Resume normal speed
stepper.resumeNormalSpeed();
```

### Auto-Stepping

```typescript
// Auto-step forward every 100ms
stepper.startAutoStep('forward');

// Auto-step backward
stepper.startAutoStep('backward');

// Adjust speed
stepper.setAutoStepDelay(50); // Faster

// Stop auto-stepping
stepper.stopAutoStep();
```

### Configuration

```typescript
// Set stepping mode
stepper.setStepMode('time');  // or 'frame'

// Set step size (for time mode)
stepper.setStepTimeSize(16.67); // ~60 FPS

// Set step size (for frame mode)
stepper.setStepFrameSize(1);
```

### State Queries

```typescript
const state = stepper.getState();
console.log(state);
// {
//   steppingMode: true,
//   autoStepping: false,
//   mode: 'time',
//   currentTime: 1500,
//   progress: 0.5,
//   playing: false
// }
```

### Cleanup

```typescript
stepper.dispose();
```

---

## Complete Example

```typescript
import {
  PoseVCore,
  Canvas2DRenderer,
  DebugOverlay,
  BoneValidator,
  JointAngleDetector,
  MuscleActivationVisualizer,
  FrameStepper,
} from 'posev';

const pose = new PoseVCore();
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const renderer = new Canvas2DRenderer(canvas);

// Debug tools
const overlay = new DebugOverlay();
const validator = new BoneValidator();
const angleDetector = new JointAngleDetector();
const muscleViz = new MuscleActivationVisualizer();
const stepper = new FrameStepper(engine);

// Setup
await pose.use(renderer);
overlay.setEnabled(true);

validator.setTolerance(0.15);
validator.setBaseline(baselinePose, rig);

angleDetector.setConstraint('knee_r', 0, 180);
angleDetector.setConstraint('elbow_r', 15, 170);

muscleViz.defineMuscle('biceps_r', ['shoulder_r-elbow_r']);
muscleViz.defineMuscle('quad_r', ['hip_r-knee_r']);

// Animation loop
await pose.load('squat');
await pose.play();

engine.onFrameUpdate(({ pose: currentPose, currentTime }) => {
  // Validation
  const boneReport = validator.validate(currentPose, rig);
  const angles = angleDetector.detectAngles(currentPose, rig);
  const activations = muscleViz.detectActivations(currentPose, rig, currentTime);

  // Visualization
  const heatmap = muscleViz.getHeatmap(activations);
  for (const entry of heatmap) {
    renderer.highlightMuscle(entry.boneId, entry.color);
  }

  // Overlay
  overlay.updateStats({
    fps: 60,
    progress: engine.getProgress(),
    state: 'playing',
    bonesRendered: renderer.getStats().bonesRendered,
  });

  // Check for issues
  if (!boneReport.valid) {
    console.warn(`Bone issues: ${boneReport.issueCount}`);
  }

  for (const angle of angles) {
    const constraint = angleDetector.checkConstraint(
      angle.jointId,
      angle.angle
    );
    if (!constraint.valid) {
      console.warn(`${constraint.message}`);
    }
  }
});

// Frame control (optional)
document.addEventListener('keydown', (e) => {
  if (e.key === ' ') stepper.enableSteppingMode();
  if (e.key === 'ArrowRight') stepper.stepForward();
  if (e.key === 'ArrowLeft') stepper.stepBackward();
});
```

---

## Production Safety

All debug features are **completely optional** and **production-safe**:

✅ **Opt-in Only** — Nothing loads unless explicitly used  
✅ **Tree-Shakeable** — Unused debug code can be eliminated by bundlers  
✅ **No Performance Impact** — Zero overhead if not enabled  
✅ **No Side Effects** — Debug tools don't modify core engine behavior  
✅ **Can Be Disabled** — All features can be toggled at runtime  

### Excluding Debug from Production Build

```typescript
// Conditional import
const isDebug = process.env.NODE_ENV === 'development';

if (isDebug) {
  import('posev/debug').then(debug => {
    // Use debug tools
  });
}
```

---

## Summary

The debug system provides essential development tools without compromising production safety:

- 📊 **Overlay** — Real-time metrics
- 🦴 **Validator** — Anatomical checks
- 📐 **Angles** — Range tracking
- 💪 **Activation** — Motion intensity
- 🎬 **Stepper** — Frame control

All tools are optional, lightweight, and production-safe.
