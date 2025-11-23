# PoseV Examples Suite - Complete

## 📊 Project Summary

A complete, professional examples directory showcasing the PoseV biomechanical animation engine with **10 distinct physical movements** ranging from basic to advanced complexity.

## 📁 Files Created (13 total)

### Core Files
- **`index.html`** - Professional dashboard with navigation to all 10 examples
- **`README.md`** - Comprehensive documentation and usage guide
- **`STANDARD_RIG_REFERENCE.js`** - Reusable skeleton definition and helper functions

### 10 Movement Examples

**BASIC (4 examples)**
1. **01-standing-pose.html** - Static reference pose (neutral position)
2. **02-walking.html** - Cyclical bipedal locomotion with arm swing (2s cycle)
3. **03-squat.html** - Vertical leg compression with hip descent (2s)
4. **04-jumping.html** - Explosive vertical motion with takeoff/flight/landing (1.5s)

**INTERMEDIATE (4 examples)**
5. **05-reaching.html** - Arm extension with shoulder coordination (1s)
6. **06-throwing.html** - Complex full-body throw with rotation (0.8s)
7. **07-bending.html** - Torso flexion with hip hinge (1.5s)
8. **08-turning.html** - 90° body rotation (2s)

**ADVANCED (2 examples)**
9. **09-climbing.html** - Sequential limb coordination climbing (2.5s)
10. **10-dancing.html** - Rhythmic full-body movement (4s)

## 🎯 Key Features

### StandardRig Specifications
- **15 joints** in consistent structure:
  - Core: hip, spine, neck, head
  - Arms: 6 joints (3 per side)
  - Legs: 6 joints (3 per side)
- **16 bone connections** forming complete skeleton
- Used in all examples for consistency

### Animation Framework
- HTML5 Canvas 2D rendering
- Keyframe-based interpolation system
- Play/Pause/Reset controls on each example
- Real-time progress display
- Responsive design for all screen sizes

### Developer-Friendly
- **Standalone HTML files** - No build step required
- Copy-paste ready code structure
- Consistent import patterns
- Well-documented coordinate system
- Helper functions for pose manipulation

## 🚀 Quick Start

### View Examples
```bash
# Start HTTP server
python3 -m http.server 9000

# Open dashboard
http://localhost:9000/examples/index.html
```

### Key Helper Functions (from STANDARD_RIG_REFERENCE.js)

```javascript
// Interpolate between two poses
interpolatePose(poseA, poseB, progress)

// Get current pose at animation time
getPoseAtTime(time)

// Render skeleton to canvas
drawSkeleton(ctx, pose, rig, centerX, centerY, scale)

// Modify specific joints
modifyPose(basePose, modifications)
```

## 📐 Coordinate System

```
Y+ (Up)
  ↑
  │
  ├─→ X+ (Right)
  │
  └─→ Z+ (Forward)

Center: Hip joint at (0, 0, 0)
Scale: 1.3x for visual enlargement
```

## 🎨 Styling

- **Theme**: Dark modern with green accents (#2ecc71)
- **Controls**: Consistent button styling across examples
- **Difficulty badges**: Color-coded (blue=Basic, yellow=Intermediate, red=Advanced)
- **Responsive**: Works on desktop, tablet, mobile

## 📊 Animation Statistics

| Property | Value |
|----------|-------|
| Total Examples | 10 |
| Total Joints | 15 per skeleton |
| Total Bones | 16 per skeleton |
| Animation Duration Range | 0.8s - 4s |
| Keyframes Per Example | 3-9 frames |
| Canvas Resolution | 600×500px |
| Framerate | 60 FPS capable |

## 🔧 Technical Stack

- **Language**: HTML5, vanilla JavaScript (ES6+)
- **Graphics**: Canvas 2D API
- **Structure**: Standalone files with inline code
- **Dependencies**: PoseV UMD bundle (v1.1.0+)
- **Browser Support**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

## 📚 Learning Path

**Beginner**: Start with 01-standing-pose.html and 02-walking.html
**Intermediate**: Progress to 05-reaching.html and 06-throwing.html
**Advanced**: Explore 09-climbing.html and 10-dancing.html

Each example includes:
- Clear animation overview
- Duration and complexity info
- Detailed keyframe information
- Visual rendering with progress display

## 🎬 Use Cases

1. **Education** - Learn biomechanical animation concepts
2. **Portfolio** - Showcase PoseV engine capabilities
3. **Testing** - Verify animation rendering pipeline
4. **Prototyping** - Base templates for custom animations
5. **Reference** - Standard rig and pose examples

## 📝 Next Steps

- Modify poses in JavaScript for custom movements
- Add sound/music synchronization
- Implement 3D rendering variants
- Blend multiple animations together
- Export animations for game engines

## 📄 License

Part of PoseV v1.1.0 • MIT License

---

**All 10 examples are production-ready and can be viewed immediately via local HTTP server.**
