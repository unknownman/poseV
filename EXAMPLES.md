# PoseV Examples

This directory contains working examples of PoseV library usage.

## 📂 Files

### 1. **quick-start.html** ⭐ START HERE
A comprehensive guide with live demo showing:
- Basic setup and configuration
- How to create skeletons (rigs)
- How to define poses
- How to create animations
- Live interactive demo with play/pause controls

**Best for:** Learning the basics and understanding the API

### 2. **squat-demo.html** 
A complete working squat animation example featuring:
- Full skeleton with all joints (head, arms, legs)
- Realistic squat motion
- Interactive play/pause/reset controls
- Real-time progress display

**Best for:** Seeing a complete functional example

### 3. **squat-sample.html**
Another variant of the squat animation with alternative implementation.

### 4. **test-bundle.html**
Testing bundle to verify all exports are correctly available.

## 🚀 How to Run

1. **Start a local server:**
   ```bash
   python3 -m http.server 8000
   ```

2. **Open in browser:**
   - http://localhost:8000/quick-start.html (Recommended for learning)
   - http://localhost:8000/squat-demo.html (Complete example)

## 🎯 Quick Examples

### Creating a Simple Rig
```javascript
const myRig = {
    id: "human",
    rootJoint: "hip",
    joints: [
        { id: "hip" },
        { id: "knee" },
        { id: "ankle" }
    ],
    bones: [
        ["hip", "knee"],
        ["knee", "ankle"]
    ]
};
```

### Creating a Pose
```javascript
const standingPose = {
    hip: { x: 0, y: 0, z: 0 },
    knee: { x: 0, y: 100, z: 0 },
    ankle: { x: 0, y: 200, z: 0 }
};
```

### Creating an Animation
```javascript
const squatAnimation = {
    id: "squat",
    rigId: "human",
    duration: 2000, // milliseconds
    keyframes: [
        { time: 0, pose: standingPose },
        { time: 1000, pose: squattingPose },
        { time: 2000, pose: standingPose }
    ]
};
```

## 📚 Using with NPM

If you're using PoseV via npm:

```bash
npm install posev
```

Then in your JavaScript:
```javascript
import { PoseVCore, Canvas2DRenderer } from 'posev';

const engine = new PoseVCore();
const renderer = new Canvas2DRenderer(canvas);
```

## 🔗 Full Documentation

- **npm:** https://www.npmjs.com/package/posev
- **GitHub:** Check the main repository for full API docs

## ⚠️ Browser Compatibility

- All modern browsers (Chrome, Firefox, Safari, Edge)
- Requires HTML5 Canvas support
- ES2020+ JavaScript support recommended

## 💡 Tips

1. **Start with quick-start.html** - it has all the basics
2. **Use console (F12)** to see debug messages
3. **Inspect the skeleton** - adjust coordinates to see changes
4. **Create simple rigs first** - then scale up to complex skeletons
5. **Test poses** - make sure joint positions make sense visually

## 🐛 Troubleshooting

**Canvas is blank?**
- Check browser console for errors
- Verify dist/posev.umd.js is accessible
- Ensure canvas element exists in HTML

**Animation jumpy?**
- Check keyframe times don't overlap incorrectly
- Verify all joints exist in all poses
- Ensure coordinate system is consistent

**Button doesn't work?**
- Check browser console for JavaScript errors
- Verify onclick handlers are defined
- Check requestAnimationFrame is available

---

**Happy animating! 🎬**
