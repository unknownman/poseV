# PoseV Examples Directory

A comprehensive collection of 10 distinct biomechanical animations demonstrating the capabilities of the PoseV engine.

## 📂 Structure

```
examples/
├── index.html                      # Dashboard & navigation
├── STANDARD_RIG_REFERENCE.js       # Standard rig definition and helpers
├── 01-standing-pose.html           # Static reference pose
├── 02-walking.html                 # Cyclical locomotion
├── 03-squat.html                   # Vertical leg compression
├── 04-jumping.html                 # Takeoff, flight, landing
├── 05-reaching.html                # Arm extension with torso
├── 06-throwing.html                # Complex coordinated throw
├── 07-bending.html                 # Torso flexion
├── 08-turning.html                 # Rotational movement
├── 09-climbing.html                # Sequential limb coordination
└── 10-dancing.html                 # Rhythmic full-body movement
```

## 🎯 Quick Start

### View the Dashboard
```bash
# Start a local server
python3 -m http.server 9000

# Open in browser
http://localhost:9000/examples/index.html
```

### Key Files

**`index.html`** - Main dashboard with links to all 10 examples

**`STANDARD_RIG_REFERENCE.js`** - Contains:
- `StandardRig` - 15-joint skeleton definition
- `StandingPose` - Neutral reference position
- Helper functions for animation and rendering
- Common pose variations
- Animation template structure

## 🔧 Using the Standard Rig

All examples use the same 15-joint skeleton:

```
        head (1)
        ↓
neck (1) ← shoulder_l (1) ← shoulder_r (1)
        ↓
      spine (1)
        ↓
hip (1) ← hip_l (1) ← hip_r (1)
   ↓         ↓
 ...       ...
```

**Total: 15 joints, 16 bones**

### Joint Structure

**Core (4 joints):**
- `hip` - Root joint
- `spine` - Torso center
- `neck` - Head connection
- `head` - Top of skeleton

**Arms (6 joints):**
- `shoulder_l`, `elbow_l`, `hand_l`
- `shoulder_r`, `elbow_r`, `hand_r`

**Legs (6 joints):**
- `hip_l`, `knee_l`, `ankle_l`
- `hip_r`, `knee_r`, `ankle_r`

## 📝 Animation Definition

Each example follows this structure:

```javascript
const MyAnimation = {
  id: "movement-name",
  rigId: "standard-human",
  duration: 2000,  // milliseconds
  keyframes: [
    { time: 0, pose: StandingPose },
    { time: 1000, pose: CustomPose },
    { time: 2000, pose: StandingPose }
  ]
};
```

## 🎨 Rendering

Standard canvas rendering function:

```javascript
function drawSkeleton(ctx, pose, rig, centerX, centerY, scale = 1.3) {
  // Draws skeleton from pose data
  // - White lines for bones
  // - Green circles for joints
}
```

## 📚 10 Examples Overview

| # | Name | Type | Duration | Complexity |
|---|------|------|----------|-----------|
| 1 | Standing Pose | Static | - | Basic |
| 2 | Walking | Locomotion | 2s | Basic |
| 3 | Squat | Leg Motion | 2s | Basic |
| 4 | Jumping | Impulse | 1.5s | Basic |
| 5 | Reaching | Arm Motion | 1s | Intermediate |
| 6 | Throwing | Coordinated | 0.8s | Intermediate |
| 7 | Bending | Torso | 1.5s | Intermediate |
| 8 | Turning | Rotational | 2s | Intermediate |
| 9 | Climbing | Sequential | 2.5s | Advanced |
| 10 | Dancing | Full-Body | 4s | Advanced |

## 🔄 Creating a New Example

1. **Copy this template:**

```html
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>PoseV - Your Movement</title>
    <style>
        body { background: #1a1a1a; color: #eee; }
        canvas { border: 2px solid #2ecc71; background: #0a0a0a; }
        button { padding: 10px 20px; background: #2ecc71; cursor: pointer; }
    </style>
</head>
<body>
    <h1>Your Movement</h1>
    <canvas id="canvas" width="600" height="500"></canvas>
    <button onclick="toggle()">Play</button>

    <script>
        // Copy StandardRig and StandingPose from STANDARD_RIG_REFERENCE.js
        const StandardRig = { /* ... */ };
        const StandingPose = { /* ... */ };

        // Define your custom poses
        const CustomPose = { /* ... */ };

        // Define your animation
        const MyAnimation = {
            id: "your-movement",
            rigId: "standard-human",
            duration: 2000,
            keyframes: [
                { time: 0, pose: StandingPose },
                { time: 1000, pose: CustomPose },
                { time: 2000, pose: StandingPose }
            ]
        };

        // Setup animation loop
        const canvas = document.getElementById('canvas');
        const ctx = canvas.getContext('2d');
        let isPlaying = false;
        let startTime = 0;

        function animate() {
            if (isPlaying) {
                const elapsed = Date.now() - startTime;
                const progress = (elapsed % MyAnimation.duration) / MyAnimation.duration;
                // Get interpolated pose for current progress
                // Draw skeleton
            }
            requestAnimationFrame(animate);
        }

        function toggle() {
            if (!isPlaying) {
                isPlaying = true;
                startTime = Date.now();
            } else {
                isPlaying = false;
            }
        }

        animate();
    </script>
</body>
</html>
```

2. **Define your poses** - Modify joint positions from `StandingPose`

3. **Create keyframes** - Add time points and interpolate between poses

4. **Add to index.html** - Link it from the dashboard

## 📐 Coordinate System

```
Y-axis: Up (+)
  ↑
  │
  ├─→ X-axis: Right (+)
  │
  └─→ Z-axis: Forward (+)

Center (0,0,0) at hip joint
```

## 🎬 Useful Patterns

### Lerp Between Two Poses
```javascript
function getPoseForProgress(progress) {
    if (progress < 0.5) {
        return interpolatePose(poseA, poseB, progress * 2);
    } else {
        return interpolatePose(poseB, poseA, (progress - 0.5) * 2);
    }
}
```

### Keyframe Interpolation
```javascript
function getPoseAtTime(time) {
    const prevFrame = keyframes.find(kf => kf.time <= time);
    const nextFrame = keyframes.find(kf => kf.time > time);
    
    if (!nextFrame) return prevFrame.pose;
    
    const frameDuration = nextFrame.time - prevFrame.time;
    const frameProgress = (time - prevFrame.time) / frameDuration;
    
    return interpolatePose(prevFrame.pose, nextFrame.pose, frameProgress);
}
```

### Modify Single Joint
```javascript
const modified = modifyPose(StandingPose, {
    elbow_l: { y: 50 }  // Move left elbow down 50 units
});
```

## 📊 Animation Statistics

- **Skeleton Complexity**: 15 joints, 16 bones
- **Rendering Method**: 2D Canvas (scalable to 3D)
- **Interpolation**: Linear pose interpolation
- **Performance**: 60fps capable on modern browsers

## 🚀 Advanced Features

### Physics Considerations
- Gravity effects (jumping example)
- Momentum in throws
- Balance in standing transitions

### Realism Factors
- Joint constraints
- Limb length preservation
- Smooth interpolation

### Extension Ideas
- Add inverse kinematics (IK)
- Blend multiple animations
- Motion capture blending
- Procedural animation

## 📖 Documentation

Full API documentation: [npm.js.com/package/posev](https://www.npmjs.com/package/posev)

## ⚙️ Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

Requires HTML5 Canvas and ES2020 JavaScript support.

## 📄 License

Part of PoseV v1.1.0 • MIT License

---

**Happy animating! 🎬**
