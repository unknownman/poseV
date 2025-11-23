/**
 * ============================================================================
 * POSEV STANDARD RIG & ANIMATION TEMPLATE REFERENCE
 * ============================================================================
 * 
 * Use these standardized structures in all example files to ensure consistency
 * and easy comparison between different movement types.
 * 
 * Total Joints: 15
 * - 1 Root (hip)
 * - 3 Spine (spine, neck, head)
 * - 6 Arms (2 shoulders, 2 elbows, 2 hands)
 * - 6 Legs (2 hips, 2 knees, 2 ankles)
 * 
 * ============================================================================
 */

// ============================================================================
// 1. STANDARD RIG DEFINITION
// ============================================================================

const StandardRig = {
  id: "standard-human",
  rootJoint: "hip",
  
  joints: [
    // Core (4 joints)
    { id: "hip" },
    { id: "spine" },
    { id: "neck" },
    { id: "head" },
    
    // Left Arm (3 joints)
    { id: "shoulder_l" },
    { id: "elbow_l" },
    { id: "hand_l" },
    
    // Right Arm (3 joints)
    { id: "shoulder_r" },
    { id: "elbow_r" },
    { id: "hand_r" },
    
    // Left Leg (3 joints)
    { id: "hip_l" },
    { id: "knee_l" },
    { id: "ankle_l" },
    
    // Right Leg (3 joints)
    { id: "hip_r" },
    { id: "knee_r" },
    { id: "ankle_r" }
  ],
  
  bones: [
    // Spine chain (3 bones)
    ["hip", "spine"],
    ["spine", "neck"],
    ["neck", "head"],
    
    // Left arm chain (3 bones)
    ["spine", "shoulder_l"],
    ["shoulder_l", "elbow_l"],
    ["elbow_l", "hand_l"],
    
    // Right arm chain (3 bones)
    ["spine", "shoulder_r"],
    ["shoulder_r", "elbow_r"],
    ["elbow_r", "hand_r"],
    
    // Left leg chain (3 bones)
    ["hip", "hip_l"],
    ["hip_l", "knee_l"],
    ["knee_l", "ankle_l"],
    
    // Right leg chain (3 bones)
    ["hip", "hip_r"],
    ["hip_r", "knee_r"],
    ["knee_r", "ankle_r"]
  ]
};

// ============================================================================
// 2. STANDING POSE (Neutral Reference)
// ============================================================================

const StandingPose = {
  // Root
  hip: { x: 0, y: 0, z: 0 },
  
  // Spine
  spine: { x: 0, y: -80, z: 0 },
  neck: { x: 0, y: -130, z: 0 },
  head: { x: 0, y: -160, z: 0 },
  
  // Left Arm
  shoulder_l: { x: -30, y: -120, z: 0 },
  elbow_l: { x: -40, y: -80, z: 0 },
  hand_l: { x: -40, y: -50, z: 0 },
  
  // Right Arm
  shoulder_r: { x: 30, y: -120, z: 0 },
  elbow_r: { x: 40, y: -80, z: 0 },
  hand_r: { x: 40, y: -50, z: 0 },
  
  // Left Leg
  hip_l: { x: -15, y: 0, z: 0 },
  knee_l: { x: -25, y: 100, z: 0 },
  ankle_l: { x: -25, y: 200, z: 0 },
  
  // Right Leg
  hip_r: { x: 15, y: 0, z: 0 },
  knee_r: { x: 25, y: 100, z: 0 },
  ankle_r: { x: 25, y: 200, z: 0 }
};

// ============================================================================
// 3. COORDINATE SYSTEM
// ============================================================================

/**
 * All positions use a 3D coordinate system:
 * 
 * X-axis: Left (-) to Right (+)
 * Y-axis: Down (-) to Up (+)
 * Z-axis: Back (-) to Front (+)
 * 
 * Default view: Looking at the skeleton from the front (positive Z)
 * 
 * Position (0, 0, 0) = Center at hip
 * Scale: 1 pixel = 1 unit in rendered space
 * 
 * Key measurements:
 * - Spine to neck: 50 units
 * - Neck to head: 30 units
 * - Hip to knee: 100 units
 * - Knee to ankle: 100 units
 */

// ============================================================================
// 4. ANIMATION TEMPLATE
// ============================================================================

const AnimationTemplate = {
  // Unique identifier
  id: "movement-name",
  
  // Reference to the rig
  rigId: "standard-human",
  
  // Duration in milliseconds
  duration: 2000,
  
  // Array of keyframes (minimum 2: start and end)
  keyframes: [
    { time: 0, pose: StandingPose },
    { time: 1000, pose: { /* custom pose */ } },
    { time: 2000, pose: StandingPose }
  ],
  
  // Optional: interpolation mode
  // interpolationMode: "linear" // default
};

// ============================================================================
// 5. POSE MODIFICATION HELPERS
// ============================================================================

/**
 * Helper function: Create pose with modifications from standing
 * 
 * Usage:
 *   const modified = modifyPose(StandingPose, {
 *     knee_l: { y: 50 },  // Move left knee down by 50 units
 *     shoulder_l: { x: -60 }  // Move left shoulder out by 30 units
 *   });
 */
function modifyPose(basePose, modifications) {
  const newPose = {};
  
  // Copy all from base
  for (let joint in basePose) {
    newPose[joint] = { ...basePose[joint] };
  }
  
  // Apply modifications
  for (let joint in modifications) {
    if (newPose[joint]) {
      newPose[joint] = {
        x: modifications[joint].x !== undefined ? modifications[joint].x : newPose[joint].x,
        y: modifications[joint].y !== undefined ? modifications[joint].y : newPose[joint].y,
        z: modifications[joint].z !== undefined ? modifications[joint].z : newPose[joint].z
      };
    }
  }
  
  return newPose;
}

// ============================================================================
// 6. POSE INTERPOLATION
// ============================================================================

/**
 * Interpolate between two poses at a given time progress (0-1)
 * 
 * Usage:
 *   const interpolated = interpolatePose(pose1, pose2, 0.5);  // 50% between
 */
function interpolatePose(poseA, poseB, t) {
  const result = {};
  
  for (let joint in poseA) {
    result[joint] = {
      x: poseA[joint].x + (poseB[joint].x - poseA[joint].x) * t,
      y: poseA[joint].y + (poseB[joint].y - poseA[joint].y) * t,
      z: poseA[joint].z + (poseB[joint].z - poseA[joint].z) * t
    };
  }
  
  return result;
}

// ============================================================================
// 7. RENDERING HELPERS
// ============================================================================

/**
 * Draw the skeleton on a 2D canvas
 * 
 * Usage:
 *   const canvas = document.getElementById('myCanvas');
 *   const ctx = canvas.getContext('2d');
 *   drawSkeleton(ctx, currentPose, StandardRig, 300, 250, 1.3);
 */
function drawSkeleton(ctx, pose, rig, centerX, centerY, scale = 1.3) {
  // Draw bones (lines connecting joints)
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  
  rig.bones.forEach(([fromId, toId]) => {
    const from = pose[fromId];
    const to = pose[toId];
    
    if (from && to) {
      ctx.beginPath();
      ctx.moveTo(
        centerX + from.x * scale,
        centerY + from.y * scale
      );
      ctx.lineTo(
        centerX + to.x * scale,
        centerY + to.y * scale
      );
      ctx.stroke();
    }
  });
  
  // Draw joints (circles at each joint)
  ctx.fillStyle = '#2ecc71';
  for (let jointId in pose) {
    const joint = pose[jointId];
    ctx.beginPath();
    ctx.arc(
      centerX + joint.x * scale,
      centerY + joint.y * scale,
      6,  // radius
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
}

/**
 * Clear canvas with background color
 */
function clearCanvas(ctx, width, height, bgColor = '#0a0a0a') {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Draw text information on canvas
 */
function drawInfo(ctx, text, x = 20, y = 30, color = '#aaa', font = '14px monospace') {
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.fillText(text, x, y);
}

// ============================================================================
// 8. ANIMATION LOOP TEMPLATE
// ============================================================================

/**
 * Standard animation loop for all examples
 * 
 * Usage in your HTML file:
 * 
 *   let isPlaying = false;
 *   let startTime = 0;
 *   const myAnimation = { id: "...", duration: 2000, keyframes: [...] };
 *   
 *   function animate() {
 *     if (isPlaying) {
 *       const elapsed = Date.now() - startTime;
 *       const progress = (elapsed % myAnimation.duration) / myAnimation.duration;
 *       const pose = getPoseForProgress(progress);
 *       
 *       clearCanvas(ctx, canvas.width, canvas.height);
 *       drawSkeleton(ctx, pose, StandardRig, centerX, centerY);
 *       drawInfo(ctx, `Progress: ${(progress * 100).toFixed(0)}%`);
 *     }
 *     requestAnimationFrame(animate);
 *   }
 *   
 *   function togglePlayback() {
 *     if (!isPlaying) {
 *       isPlaying = true;
 *       startTime = Date.now();
 *     } else {
 *       isPlaying = false;
 *     }
 *   }
 */

// ============================================================================
// 9. COMMON POSE MODIFICATIONS
// ============================================================================

/**
 * Collection of common pose variations based on StandingPose
 */

// Slightly bent knees (ready stance)
const ReadyStance = modifyPose(StandingPose, {
  knee_l: { y: 110 },
  knee_r: { y: 110 }
});

// Arms raised to shoulder height
const ArmsRaised = modifyPose(StandingPose, {
  shoulder_l: { y: -90 },
  elbow_l: { y: -50 },
  hand_l: { y: -20 },
  shoulder_r: { y: -90 },
  elbow_r: { y: -50 },
  hand_r: { y: -20 }
});

// One arm extended forward
const ArmExtended = modifyPose(StandingPose, {
  shoulder_l: { x: -40, y: -110 },
  elbow_l: { x: -80, y: -100 },
  hand_l: { x: -120, y: -90 }
});

// Crouched position
const Crouching = modifyPose(StandingPose, {
  spine: { y: 0 },
  neck: { y: -50 },
  head: { y: -80 },
  shoulder_l: { y: -40 },
  elbow_l: { y: 20 },
  hand_l: { y: 50 },
  shoulder_r: { y: -40 },
  elbow_r: { y: 20 },
  hand_r: { y: 50 },
  knee_l: { y: 50 },
  ankle_l: { y: 100 },
  knee_r: { y: 50 },
  ankle_r: { y: 100 }
});

// ============================================================================
// 10. EXPORT FOR USE IN EXAMPLES
// ============================================================================

/**
 * Copy this entire file or the specific functions/constants you need
 * into your example HTML files.
 * 
 * Example file structure:
 * 
 *   <!DOCTYPE html>
 *   <html>
 *   <head>...</head>
 *   <body>
 *     <canvas id="canvas"></canvas>
 *     <button onclick="toggle()">Play</button>
 *     
 *     <script>
 *       // Include StandardRig, StandingPose, helper functions here
 *       const StandardRig = { ... };
 *       const StandingPose = { ... };
 *       function drawSkeleton(...) { ... }
 *       
 *       // Your specific animation definition
 *       const MyAnimation = { ... };
 *       
 *       // Animation loop and controls
 *       function animate() { ... }
 *       function toggle() { ... }
 *     </script>
 *   </body>
 *   </html>
 */
