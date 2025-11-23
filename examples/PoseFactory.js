/**
 * PoseFactory - Forward Kinematics (FK) helper for PoseV
 * Generates realistic poses based on joint angles and fixed bone lengths
 */

class PoseFactory {
    constructor() {
        // Fixed bone lengths (in units)
        this.boneLengths = {
            spine: 80,
            neck: 30,
            headHeight: 30,
            shoulder_l: 40,
            upperArm_l: 40,
            forearm_l: 35,
            hand_l: 0,
            shoulder_r: 40,
            upperArm_r: 40,
            forearm_r: 35,
            hand_r: 0,
            hipOffset_l: 15,
            thigh_l: 50,
            shin_l: 50,
            hipOffset_r: 15,
            thigh_r: 50,
            shin_r: 50
        };
    }

    /**
     * Convert degrees to radians
     */
    toRad(degrees) {
        return degrees * Math.PI / 180;
    }

    /**
     * Calculate endpoint given starting point, angle (in degrees), and distance
     * Angle: 0° = right, 90° = up, 180° = left, 270° = down
     */
    calculateEndpoint(x, y, angleDegrees, distance) {
        const rad = this.toRad(angleDegrees);
        return {
            x: x + distance * Math.cos(rad),
            y: y + distance * Math.sin(rad)
        };
    }

    /**
     * Main pose calculation
     */
    calculatePose(params = {}) {
        const p = {
            spineAngle: params.spineAngle || 0,           // 0=upright, >0=forward lean
            shoulderRotation: params.shoulderRotation || 0, // Shoulder twist
            shoulderAngle_l: params.shoulderAngle_l || 0,   // Left arm raise
            shoulderAngle_r: params.shoulderAngle_r || 0,
            elbowAngle_l: params.elbowAngle_l || 0,         // Left elbow bend
            elbowAngle_r: params.elbowAngle_r || 0,
            hipFlexion_l: params.hipFlexion_l || 0,         // Left leg forward/back
            hipFlexion_r: params.hipFlexion_r || 0,
            kneeBend_l: params.kneeBend_l || 0,             // Left knee bend
            kneeBend_r: params.kneeBend_r || 0
        };

        const pose = {};
        const L = this.boneLengths;

        // ===== ROOT AND SPINE =====
        pose.hip = { x: 0, y: 0 };

        // Spine points upward (90°) and leans forward
        const spineAngle = 90 - p.spineAngle;  // 90°=straight up, <90°=lean forward
        const spineEnd = this.calculateEndpoint(pose.hip.x, pose.hip.y, spineAngle, L.spine);
        pose.spine = spineEnd;

        // ===== HEAD =====
        const neckAngle = spineAngle;
        const neckEnd = this.calculateEndpoint(pose.spine.x, pose.spine.y, neckAngle, L.neck);
        pose.neck = neckEnd;

        const headAngle = neckAngle;
        const headEnd = this.calculateEndpoint(pose.neck.x, pose.neck.y, headAngle, L.headHeight);
        pose.head = headEnd;

        // ===== LEFT ARM =====
        // Shoulder L is perpendicular to spine (left side)
        const shoulderL_angle = spineAngle + 90 - p.shoulderRotation;
        const shoulderL = this.calculateEndpoint(pose.spine.x, pose.spine.y, shoulderL_angle, L.shoulder_l);
        pose.shoulder_l = shoulderL;

        // Elbow L: arm angle is down from shoulder + raise angle
        const elbowL_angle = spineAngle - 90 + p.shoulderAngle_l;
        const elbowL = this.calculateEndpoint(pose.shoulder_l.x, pose.shoulder_l.y, elbowL_angle, L.upperArm_l);
        pose.elbow_l = elbowL;

        // Hand L: follow elbow bend
        const handL_angle = elbowL_angle - p.elbowAngle_l;
        const handL = this.calculateEndpoint(pose.elbow_l.x, pose.elbow_l.y, handL_angle, L.forearm_l);
        pose.hand_l = handL;

        // ===== RIGHT ARM =====
        // Shoulder R is perpendicular to spine (right side)
        const shoulderR_angle = spineAngle - 90 + p.shoulderRotation;
        const shoulderR = this.calculateEndpoint(pose.spine.x, pose.spine.y, shoulderR_angle, L.shoulder_r);
        pose.shoulder_r = shoulderR;

        // Elbow R
        const elbowR_angle = spineAngle - 90 + p.shoulderAngle_r;
        const elbowR = this.calculateEndpoint(pose.shoulder_r.x, pose.shoulder_r.y, elbowR_angle, L.upperArm_r);
        pose.elbow_r = elbowR;

        // Hand R
        const handR_angle = elbowR_angle - p.elbowAngle_r;
        const handR = this.calculateEndpoint(pose.elbow_r.x, pose.elbow_r.y, handR_angle, L.forearm_r);
        pose.hand_r = handR;

        // ===== LEFT LEG =====
        // Hip L is on the left side (180° points left)
        const hipL_angle = 180;
        const hipL = this.calculateEndpoint(pose.hip.x, pose.hip.y, hipL_angle, L.hipOffset_l);
        pose.hip_l = hipL;

        // Thigh L: points downward (270°) modified by hip flexion
        // hipFlexion_l > 0 = leg swings forward (increases angle toward 0°)
        const thighL_angle = 270 + p.hipFlexion_l;
        const kneeL = this.calculateEndpoint(pose.hip_l.x, pose.hip_l.y, thighL_angle, L.thigh_l);
        pose.knee_l = kneeL;

        // Shin L: continues from knee, bends at knee joint
        // kneeBend > 0 = knee bends (reduces downward angle)
        const shinL_angle = thighL_angle - p.kneeBend_l;
        const ankleL = this.calculateEndpoint(pose.knee_l.x, pose.knee_l.y, shinL_angle, L.shin_l);
        pose.ankle_l = ankleL;

        // ===== RIGHT LEG =====
        // Hip R is on the right side (0° points right)
        const hipR_angle = 0;
        const hipR = this.calculateEndpoint(pose.hip.x, pose.hip.y, hipR_angle, L.hipOffset_r);
        pose.hip_r = hipR;

        // Thigh R: points downward (270°) modified by hip flexion
        const thighR_angle = 270 + p.hipFlexion_r;
        const kneeR = this.calculateEndpoint(pose.hip_r.x, pose.hip_r.y, thighR_angle, L.thigh_r);
        pose.knee_r = kneeR;

        // Shin R: continues from knee, bends at knee joint
        const shinR_angle = thighR_angle - p.kneeBend_r;
        const ankleR = this.calculateEndpoint(pose.knee_r.x, pose.knee_r.y, shinR_angle, L.shin_r);
        pose.ankle_r = ankleR;

        return pose;
    }

    /**
     * Generate walking pose
     */
    generateWalkingPose(phase) {
        const p = phase % 1;

        let leftHipFlexion = 0, rightHipFlexion = 0;
        let leftKneeBend = 0, rightKneeBend = 0;

        // Gait cycle: 4 phases of walking
        if (p < 0.25) {
            // 0-25%: Right contact, left leg swinging forward
            const t = p / 0.25;
            leftHipFlexion = t * 40;
            leftKneeBend = 0;
            rightHipFlexion = 0;
            rightKneeBend = t * 20;
        } else if (p < 0.5) {
            // 25-50%: Left peak, right contact starting
            const t = (p - 0.25) / 0.25;
            leftHipFlexion = 40 - t * 40;
            leftKneeBend = t * 20;
            rightHipFlexion = 0;
            rightKneeBend = 20 - t * 20;
        } else if (p < 0.75) {
            // 50-75%: Left contact, right leg swinging forward
            const t = (p - 0.5) / 0.25;
            rightHipFlexion = t * 40;
            rightKneeBend = 0;
            leftHipFlexion = 0;
            leftKneeBend = t * 20;
        } else {
            // 75-100%: Right peak
            const t = (p - 0.75) / 0.25;
            rightHipFlexion = 40 - t * 40;
            rightKneeBend = t * 20;
            leftHipFlexion = 0;
            leftKneeBend = 20 - t * 20;
        }

        return this.calculatePose({
            spineAngle: 0,
            shoulderRotation: Math.sin(p * Math.PI * 2) * 10,
            shoulderAngle_l: Math.sin((p + 0.5) * Math.PI * 2) * 20,
            shoulderAngle_r: Math.sin(p * Math.PI * 2) * 20,
            hipFlexion_l: leftHipFlexion,
            hipFlexion_r: rightHipFlexion,
            kneeBend_l: leftKneeBend,
            kneeBend_r: rightKneeBend
        });
    }

    /**
     * Generate squat pose
     */
    generateSquatPose(depth) {
        const d = Math.max(0, Math.min(1, depth));

        return this.calculatePose({
            spineAngle: d * 20,           // Lean forward
            shoulderAngle_l: d * 15,      // Arms up slightly
            shoulderAngle_r: d * 15,
            hipFlexion_l: -d * 30,        // Hips back
            hipFlexion_r: -d * 30,
            kneeBend_l: d * 80,           // Knees bend
            kneeBend_r: d * 80
        });
    }

    /**
     * Generate turning pose
     */
    generateTurningPose(rotation) {
        const r = Math.max(0, Math.min(1, rotation));

        return this.calculatePose({
            spineAngle: 0,
            shoulderRotation: r * 90,     // Rotate shoulders
            shoulderAngle_l: 0,
            shoulderAngle_r: 0
        });
    }
}

// Export for use in HTML
if (typeof window !== 'undefined') {
    window.PoseFactory = PoseFactory;
}
