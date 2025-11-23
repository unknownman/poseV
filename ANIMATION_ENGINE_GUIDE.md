# Animation Engine Documentation

## Overview

The Animation Engine manages keyframe-based skeletal animation with timeline control, interpolation, playback management, and performance profiling.

---

## Core Concepts

### Timeline

A timeline is the container for a movement with its associated rig:

```typescript
interface Timeline {
  movement: Movement;           // Movement data
  rig: SkeletonRig;            // Target rig
  duration: number;            // Total duration (ms)
  keyframes: Keyframe[];       // Animation frames
  interpolationMode: InterpolationMode;  // linear | cubic
}
```

### Playback States

```typescript
enum PlaybackState {
  STOPPED = 'stopped',   // Not playing (at start)
  PLAYING = 'playing',   // Animation in progress
  PAUSED = 'paused',     // Frozen at current time
}
```

### Frame Updates

On each animation frame, a `FrameUpdate` event is emitted:

```typescript
interface FrameUpdate {
  currentTime: number;    // Current time (ms)
  duration: number;       // Total duration (ms)
  progress: number;       // 0-1 normalized progress
  frame: number;          // Current frame index
  pose: Pose;            // Current pose (interpolated)
  deltaTime: number;     // Time since last frame (ms)
  fps: number;           // Estimated FPS
}
```

---

## API Reference

### Loading a Timeline

```typescript
const engine = new AnimationEngine();

// Load movement for animation
engine.loadTimeline(movement, rig, 'linear');  // linear or cubic
```

### Playback Control

```typescript
// Play from current position
engine.play();

// Pause at current position
engine.pause();

// Stop and reset to beginning
engine.stop();

// Seek to specific time (ms)
engine.seek(1500);

// Seek to normalized progress (0-1)
engine.seekToProgress(0.5);  // Go to 50%

// Control playback speed
engine.setPlaybackSpeed(1.0);   // Normal
engine.setPlaybackSpeed(0.5);   // Half speed
engine.setPlaybackSpeed(2.0);   // Double speed
```

### State Queries

```typescript
engine.getPlaybackState();      // PlaybackState enum
engine.isPlaying();             // boolean
engine.getCurrentTime();        // number (ms)
engine.getProgress();           // number (0-1)
engine.getPlaybackSpeed();      // number
engine.getCurrentPose();        // Pose object
engine.getTimeline();           // Timeline | null
```

### Event Subscription

```typescript
// Listen to frame updates
const unsubscribe = engine.onFrameUpdate((update: FrameUpdate) => {
  console.log(`Time: ${update.currentTime}ms, Progress: ${(update.progress * 100).toFixed(1)}%`);
  console.log(`FPS: ${update.fps}`);
  
  // Use the interpolated pose
  renderFrame(update.pose);
});

// Unsubscribe when done
unsubscribe();
```

### Performance Profiling

```typescript
// Enable profiling
engine.enableProfiling(true);

// Get metrics
const metrics = engine.getMetrics();
console.log(`FPS: ${metrics.fps}`);
console.log(`Frame time: ${metrics.frameTime.toFixed(2)}ms`);
console.log(`CPU time: ${metrics.cpuTime.toFixed(2)}ms`);
console.log(`Interpolation time: ${metrics.interpolationTime.toFixed(2)}ms`);
console.log(`Event callback time: ${metrics.eventTime.toFixed(2)}ms`);
console.log(`Dropped frames: ${metrics.droppedFrames}`);

// Disable profiling when done
engine.enableProfiling(false);
```

### Cleanup

```typescript
engine.dispose();  // Stop and cleanup
```

---

## Timeline Management

### What is a Timeline?

A timeline binds a movement with a rig, establishing which skeleton the animation plays on.

```typescript
// Load movement for StandardHumanRig
const movement = assetManager.get('squat');
const rig = rigManager.getRig('std-human');

engine.loadTimeline(movement, rig, 'linear');
```

### Switching Timelines

```typescript
// Stop current animation
engine.stop();

// Load new timeline
engine.loadTimeline(newMovement, newRig);

// Continue playback
engine.play();
```

### Duration and Progress

```typescript
const timeline = engine.getTimeline();

// Get total duration
console.log(`Duration: ${timeline.duration}ms`);

// Get current progress
console.log(`Progress: ${(engine.getProgress() * 100).toFixed(1)}%`);

// Get current time
console.log(`Time: ${engine.getCurrentTime()}ms`);
```

---

## Interpolation Modes

### Linear Interpolation

Smoothly blends between keyframe positions using linear interpolation.

```typescript
engine.loadTimeline(movement, rig, 'linear');
```

**Characteristics:**
- Simple, fast interpolation
- Constant velocity between keyframes
- Good for stable, predictable motion
- No overshoot or undershoot

**Formula:**
```
interpolated = start + (end - start) * t
where t = (currentTime - startTime) / (endTime - startTime)
```

### Cubic Interpolation

Applies Catmull-Rom cubic interpolation with easing for smoother curves.

```typescript
engine.loadTimeline(movement, rig, 'cubic');
```

**Characteristics:**
- Smoother curves between keyframes
- Ease-in-out easing function
- Better for organic, natural motion
- Slightly higher computational cost

**Easing Function:**
```
easeCubicInOut(t) = t < 0.5 
  ? 4 * t³ 
  : 1 - (-2t + 2)³ / 2
```

### Comparison

| Aspect | Linear | Cubic |
| --- | --- | --- |
| Speed | Fast | Slower |
| Smoothness | Smooth | Smoother |
| Velocity | Constant | Variable |
| Use Case | General motion | Organic motion |

---

## Playback Control Details

### Play

Starts animation from current position:

```typescript
engine.play();
```

**Timeline:**
```
STOPPED/PAUSED → PLAYING → Updates every frame
```

**Internal:**
- Records start time using `performance.now()`
- Schedules animation frames with `requestAnimationFrame`
- Emits `FrameUpdate` for each frame

### Pause

Freezes animation at current position:

```typescript
engine.pause();
```

**Timeline:**
```
PLAYING → PAUSED → No updates until play() called
```

**Internal:**
- Saves current time
- Cancels pending animation frames
- Preserves state for resume

### Stop

Stops animation and resets to beginning:

```typescript
engine.stop();
```

**Timeline:**
```
PLAYING/PAUSED → STOPPED → currentTime = 0
```

**Internal:**
- Resets current time to 0
- Cancels animation frames
- Returns to initial state

### Seek

Moves to specific time:

```typescript
engine.seek(1500);        // Go to 1500ms
engine.seekToProgress(0.5);  // Go to 50%
```

**Features:**
- Clamps time to [0, duration]
- Maintains playback if already playing
- Emits frame update at seek position

**Internal:**
- Updates current time
- If playing, adjusts start time to maintain playback continuity
- Triggers immediate frame update

### Playback Speed

Changes animation speed:

```typescript
engine.setPlaybackSpeed(0.5);   // Half speed
engine.setPlaybackSpeed(1.0);   // Normal
engine.setPlaybackSpeed(2.0);   // Double speed
```

**Formula:**
```
displayedTime = (now - startTime) * playbackSpeed
```

**Valid Range:** speed > 0 (no negative or zero speeds)

---

## Frame Events

### How Frame Events Work

1. **requestAnimationFrame Loop**
   - Browser calls animation frame callback when ready
   - Typically 60 FPS on standard displays

2. **Time Update**
   - Current time calculated from elapsed time × playback speed
   - Clamped to [0, duration]

3. **Interpolation**
   - Find surrounding keyframes
   - Interpolate pose based on mode (linear/cubic)
   - Calculate current position for each joint

4. **Event Emission**
   - Create `FrameUpdate` with metadata
   - Notify all listeners
   - Track metrics if profiling enabled

5. **Completion Check**
   - If reached end, emit final update and stop

### FrameUpdate Metadata

```typescript
interface FrameUpdate {
  currentTime: number;    // Time since start (0 to duration)
  duration: number;       // Total animation duration
  progress: number;       // Normalized progress (0-1)
  frame: number;          // Frame count (0, 1, 2, ...)
  pose: Pose;            // Interpolated joint positions
  deltaTime: number;     // Time since last frame (ms)
  fps: number;           // Current estimated FPS
}
```

### Frame Event Example

```typescript
engine.onFrameUpdate((update: FrameUpdate) => {
  // Check animation progress
  if (update.progress === 1.0) {
    console.log('Animation complete!');
  }

  // Render current frame
  renderSkeleton(update.pose, engine.getTimeline()!.rig);

  // Monitor performance
  if (update.fps < 50) {
    console.warn('Low FPS:', update.fps);
  }
});

engine.play();
```

---

## Performance Profiling

### Enabling Profiling

```typescript
// Enable
engine.enableProfiling(true);

// Get metrics periodically
setInterval(() => {
  const metrics = engine.getMetrics();
  console.log(`FPS: ${metrics.fps}`);
}, 500);

// Disable when done
engine.enableProfiling(false);
```

### Metrics Available

```typescript
interface AnimationMetrics {
  fps: number;              // Frames per second
  frameTime: number;        // Time per frame (ms)
  cpuTime: number;          // CPU time per frame (ms)
  interpolationTime: number; // Time spent interpolating (ms)
  eventTime: number;        // Time in event callbacks (ms)
  droppedFrames: number;    // Number of dropped frames
}
```

### Performance Analysis

**Track FPS over time:**
```typescript
const fpsHistory: number[] = [];

engine.enableProfiling(true);

setInterval(() => {
  const metrics = engine.getMetrics();
  fpsHistory.push(metrics.fps);
  
  if (fpsHistory.length > 60) {
    const avg = fpsHistory.reduce((a, b) => a + b) / fpsHistory.length;
    console.log(`Average FPS: ${avg.toFixed(1)}`);
  }
}, 1000);
```

**Find bottlenecks:**
```typescript
const metrics = engine.getMetrics();

if (metrics.interpolationTime > 1) {
  console.warn('Interpolation is slow, consider fewer keyframes');
}

if (metrics.eventTime > 2) {
  console.warn('Listeners are taking too long, optimize callbacks');
}
```

**Monitor dropped frames:**
```typescript
engine.enableProfiling(true);

const unsubscribe = engine.onFrameUpdate((update) => {
  const metrics = engine.getMetrics();
  
  if (metrics.droppedFrames > 0) {
    console.warn(`Dropped ${metrics.droppedFrames} frames`);
  }
});
```

---

## Internal Tick Loop

### Architecture

```
play() called
  ↓
Set startTime = performance.now()
  ↓
scheduleNextFrame()
  ↓
requestAnimationFrame callback
  ↓
updateFrame()
  │
  ├─ Calculate currentTime = (now - startTime) × speed
  ├─ Check if animation ended
  ├─ Interpolate pose
  ├─ Emit frame event
  ├─ Update metrics (if profiling)
  │
  └─ scheduleNextFrame() (loop)
```

### Timing

**High-Resolution Timer:**
- Uses `performance.now()` (microsecond precision)
- Not affected by system time adjustments
- Maintains accuracy across long animations

**Frame Timing:**
```typescript
// deltaTime calculation
deltaTime = currentFrameTime - lastFrameTime;

// Used for metrics
frameTime = totalElapsedTime / frameCount;
fps = Math.round((frameCount * 1000) / totalElapsedTime);
```

**Playback Speed Calculation:**
```typescript
// Speed affects elapsed time
elapsed = (performance.now() - startTime) × playbackSpeed;
```

### Animation Loop Flow

```typescript
private updateFrame(): void {
  // 1. Check state
  if (!isPlaying()) return;

  // 2. Calculate time
  currentTime = (now - startTime) × speed;

  // 3. Clamp to duration
  if (currentTime >= duration) {
    currentTime = duration;
    emitFrameUpdate();
    stop();
    return;
  }

  // 4. Emit update
  emitFrameUpdate();

  // 5. Update metrics
  updateMetrics();

  // 6. Schedule next frame
  scheduleNextFrame();
}
```

---

## Usage Examples

### Basic Animation Playback

```typescript
import { AnimationEngine } from 'posev';

const engine = new AnimationEngine();

// Load movement
engine.loadTimeline(movement, rig, 'linear');

// Play
engine.play();

// Listen to updates
engine.onFrameUpdate((update) => {
  console.log(`Progress: ${(update.progress * 100).toFixed(1)}%`);
  renderFrame(update.pose);
});
```

### With Playback Control

```typescript
// Start
engine.play();

// Pause at 2 seconds
setTimeout(() => engine.pause(), 2000);

// Resume after 1 second
setTimeout(() => engine.play(), 3000);

// Skip to end
engine.seekToProgress(0.9);

// Double speed
engine.setPlaybackSpeed(2.0);

// Stop and reset
engine.stop();
```

### Performance Monitoring

```typescript
engine.enableProfiling(true);

const unsubscribe = engine.onFrameUpdate((update) => {
  if (update.frame % 10 === 0) {  // Every 10 frames
    const metrics = engine.getMetrics();
    console.log(`FPS: ${metrics.fps}, CPU: ${metrics.cpuTime.toFixed(2)}ms`);
  }
});
```

### Multiple Listeners

```typescript
// Renderer
engine.onFrameUpdate((update) => {
  renderer.drawFrame(update.pose);
});

// Analytics
engine.onFrameUpdate((update) => {
  analytics.recordFrame(update.currentTime, update.progress);
});

// UI
engine.onFrameUpdate((update) => {
  updateProgressBar(update.progress);
  updateTimeDisplay(update.currentTime);
});
```

---

## Best Practices

1. **Always dispose when done**
   ```typescript
   engine.dispose();
   ```

2. **Use appropriate interpolation mode**
   ```typescript
   // Natural motion
   engine.loadTimeline(movement, rig, 'cubic');
   
   // Performance critical
   engine.loadTimeline(movement, rig, 'linear');
   ```

3. **Unsubscribe from listeners**
   ```typescript
   const unsubscribe = engine.onFrameUpdate(callback);
   // Later...
   unsubscribe();
   ```

4. **Profile in production**
   ```typescript
   engine.enableProfiling(true);
   if (metrics.fps < 30) {
     // Reduce quality or frame rate
   }
   ```

5. **Handle errors in listeners**
   ```typescript
   engine.onFrameUpdate((update) => {
     try {
       processFrame(update);
     } catch (error) {
       console.error('Frame processing error:', error);
     }
   });
   ```

---

## Summary

The Animation Engine provides:
- ✅ Timeline management for movements
- ✅ Linear and cubic interpolation
- ✅ Full playback control (play, pause, stop, seek, speed)
- ✅ High-resolution timing with performance.now()
- ✅ Frame events with rich metadata
- ✅ Performance profiling hooks
- ✅ Memory efficient implementation
- ✅ Type-safe TypeScript API
