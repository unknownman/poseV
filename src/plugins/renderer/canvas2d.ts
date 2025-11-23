/**
 * Canvas 2D Renderer Plugin
 * High-performance 2D skeletal animation rendering with object pooling
 */

import type { Pose } from '../../movement/types.js';
import type { SkeletonRig } from '../../rig/types.js';
import type { PluginContext } from '../../plugin/plugin-manager.js';
import type {
  BoneSegment,
  JointMarker,
  MuscleGroup,
  RenderConfig,
  Renderer,
  ObjectPool,
} from './types.js';

/**
 * Simple object pool implementation
 */
class SimpleObjectPool<T> implements ObjectPool<T> {
  private available: T[] = [];
  private inUse: Set<T> = new Set();
  private factory: () => T;

  constructor(factory: () => T, initialSize: number = 0) {
    this.factory = factory;
    for (let i = 0; i < initialSize; i++) {
      this.available.push(factory());
    }
  }

  acquire(): T {
    const item = this.available.length > 0 ? this.available.pop()! : this.factory();
    this.inUse.add(item);
    return item;
  }

  release(item: T): void {
    this.inUse.delete(item);
    this.available.push(item);
  }

  clear(): void {
    this.available.length = 0;
    this.inUse.clear();
  }

  size(): number {
    return this.inUse.size + this.available.length;
  }
}

/**
 * Canvas 2D Skeletal Animation Renderer
 */
export class Canvas2DRenderer implements Renderer {
  // Plugin metadata
  readonly id = 'renderer-canvas2d';
  readonly version = '1.0.0';

  // Canvas and context
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpiScale: number = 1;

  // Configuration
  private config: RenderConfig = {
    canvasWidth: 800,
    canvasHeight: 600,
    dpiScale: 1,
    backgroundColor: '#ffffff',
    boneColor: '#333333',
    boneWidth: 3,
    jointRadius: 5,
    jointColor: '#666666',
    muscleHighlightColor: '#ff6b6b',
    muscleHighlightAlpha: 0.6,
    originX: 400,
    originY: 300,
    scale: 1,
  };

  // Rendering data
  private bones: Map<string, BoneSegment> = new Map();
  private joints: Map<string, JointMarker> = new Map();
  private muscles: Map<string, MuscleGroup> = new Map();
  private highlightedMuscles: Set<string> = new Set();

  // Object pools
  private bonePool: ObjectPool<BoneSegment>;
  private jointPool: ObjectPool<JointMarker>;

  // Frame state
  private currentRig: SkeletonRig | null = null;
  private isDirty: boolean = true;
  private frameCount: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    if (!this.ctx) {
      throw new Error('Failed to get 2D context from canvas');
    }

    // Initialize object pools
    this.bonePool = new SimpleObjectPool(
      () => ({
        id: '',
        fromJoint: '',
        toJoint: '',
        fromPos: [0, 0],
        toPos: [0, 0],
        length: 0,
        angle: 0,
        isDirty: true,
        highlighted: false,
      }),
      100
    );

    this.jointPool = new SimpleObjectPool(
      () => ({
        id: '',
        pos: [0, 0],
        radius: 0,
        isDirty: true,
        highlighted: false,
      }),
      150
    );

    // Initialize default muscles
    this.initializeDefaultMuscles();

    // Setup DPI scaling
    this.handleDPIScale();

    // Initial render
    this.clear();
  }

  /**
   * Plugin install hook
   */
  install(context: PluginContext): void {
    const { events } = context;

    // Subscribe to frame updates from animation engine
    events.on('frameUpdate', (update: unknown) => {
      const frameData = update as Record<string, unknown>;
      if (frameData.pose && this.currentRig) {
        this.updateFromPose(frameData.pose as Pose, this.currentRig);
        this.render();
      }
    });
  }

  /**
   * Handle high-DPI displays
   */
  private handleDPIScale(): void {
    const dpi = window.devicePixelRatio || 1;
    this.dpiScale = dpi;

    const rect = this.canvas.getBoundingClientRect();
    const logicalWidth = rect.width || this.config.canvasWidth;
    const logicalHeight = rect.height || this.config.canvasHeight;

    // Set physical canvas size
    this.canvas.width = Math.round(logicalWidth * dpi);
    this.canvas.height = Math.round(logicalHeight * dpi);

    // Update config
    this.config.dpiScale = dpi;
    this.config.canvasWidth = logicalWidth;
    this.config.canvasHeight = logicalHeight;

    // Scale context
    this.ctx.scale(dpi, dpi);
  }

  /**
   * Set canvas size (with DPI handling)
   */
  setSize(width: number, height: number): void {
    this.config.canvasWidth = width;
    this.config.canvasHeight = height;

    const scaled = this.dpiScale;
    this.canvas.width = Math.round(width * scaled);
    this.canvas.height = Math.round(height * scaled);

    this.ctx.scale(scaled, scaled);
    this.isDirty = true;
  }

  /**
   * Update render configuration
   */
  setConfig(config: Partial<RenderConfig>): void {
    Object.assign(this.config, config);
    this.isDirty = true;
  }

  /**
   * Initialize default muscle groups
   */
  private initializeDefaultMuscles(): void {
    const defaultMuscles: MuscleGroup[] = [
      {
        id: 'biceps_r',
        name: 'Right Biceps',
        bones: ['shoulder_r-elbow_r'],
      },
      {
        id: 'biceps_l',
        name: 'Left Biceps',
        bones: ['shoulder_l-elbow_l'],
      },
      {
        id: 'triceps_r',
        name: 'Right Triceps',
        bones: ['elbow_r-wrist_r'],
      },
      {
        id: 'triceps_l',
        name: 'Left Triceps',
        bones: ['elbow_l-wrist_l'],
      },
      {
        id: 'quad_r',
        name: 'Right Quadriceps',
        bones: ['hip_r-knee_r'],
      },
      {
        id: 'quad_l',
        name: 'Left Quadriceps',
        bones: ['hip_l-knee_l'],
      },
      {
        id: 'hamstring_r',
        name: 'Right Hamstring',
        bones: ['knee_r-ankle_r'],
      },
      {
        id: 'hamstring_l',
        name: 'Left Hamstring',
        bones: ['knee_l-ankle_l'],
      },
      {
        id: 'pecs',
        name: 'Pectorals',
        bones: ['shoulder_r-chest', 'shoulder_l-chest'],
      },
      {
        id: 'lats',
        name: 'Latissimus Dorsi',
        bones: ['shoulder_r-hip_r', 'shoulder_l-hip_l'],
      },
    ];

    for (const muscle of defaultMuscles) {
      this.muscles.set(muscle.id, muscle);
    }
  }

  /**
   * Update bone and joint positions from pose data
   */
  updateFromPose(pose: Pose, rig: SkeletonRig): void {
    this.currentRig = rig;

    // Update joint positions
    for (const jointDef of rig.joints) {
      const jointId = typeof jointDef === 'string' ? jointDef : jointDef.id;
      const pos = pose[jointId];

      if (!pos) continue;

      let marker = this.joints.get(jointId);
      if (!marker) {
        marker = this.jointPool.acquire();
        marker.id = jointId;
        marker.radius = this.config.jointRadius;
        this.joints.set(jointId, marker);
      }

      // Convert world coords to screen coords
      const screenX = this.config.originX + pos.x * this.config.scale;
      const screenY = this.config.originY + pos.y * this.config.scale;

      if (marker.pos[0] !== screenX || marker.pos[1] !== screenY) {
        marker.pos[0] = screenX;
        marker.pos[1] = screenY;
        marker.isDirty = true;
      }

      // Propagate dirty flag to connected bones
      for (const [fromId, toId] of rig.bones) {
        if (fromId === jointId || toId === jointId) {
          const boneId = `${fromId}-${toId}`;
          const bone = this.bones.get(boneId);
          if (bone) {
            bone.isDirty = true;
          }
        }
      }
    }

    // Update bones
    for (const [fromId, toId] of rig.bones) {
      const fromPos = pose[fromId];
      const toPos = pose[toId];

      if (!fromPos || !toPos) continue;

      const boneId = `${fromId}-${toId}`;
      let bone = this.bones.get(boneId);

      if (!bone) {
        bone = this.bonePool.acquire();
        bone.id = boneId;
        bone.fromJoint = fromId;
        bone.toJoint = toId;
        this.bones.set(boneId, bone);
      }

      // Convert to screen coords
      const fromScreenX = this.config.originX + fromPos.x * this.config.scale;
      const fromScreenY = this.config.originY + fromPos.y * this.config.scale;
      const toScreenX = this.config.originX + toPos.x * this.config.scale;
      const toScreenY = this.config.originY + toPos.y * this.config.scale;

      // Calculate bone properties
      const dx = toScreenX - fromScreenX;
      const dy = toScreenY - fromScreenY;
      const length = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      // Mark dirty if changed
      if (
        bone.fromPos[0] !== fromScreenX ||
        bone.fromPos[1] !== fromScreenY ||
        bone.toPos[0] !== toScreenX ||
        bone.toPos[1] !== toScreenY
      ) {
        bone.fromPos[0] = fromScreenX;
        bone.fromPos[1] = fromScreenY;
        bone.toPos[0] = toScreenX;
        bone.toPos[1] = toScreenY;
        bone.length = length;
        bone.angle = angle;
        bone.isDirty = true;
        this.isDirty = true;
      }

      // Check muscle highlight status
      bone.highlighted = this.isBoneHighlighted(boneId);
    }
  }

  /**
   * Draw a single bone segment
   */
  private drawBone(bone: BoneSegment): void {
    if (!this.isDirty && !bone.isDirty) return;

    const [fromX, fromY] = bone.fromPos;
    const [toX, toY] = bone.toPos;

    this.ctx.save();

    if (bone.highlighted) {
      this.ctx.strokeStyle = this.config.muscleHighlightColor;
      this.ctx.globalAlpha = this.config.muscleHighlightAlpha;
      this.ctx.lineWidth = this.config.boneWidth + 2; // Thicker highlight
    } else {
      this.ctx.strokeStyle = this.config.boneColor;
      this.ctx.globalAlpha = 1;
      this.ctx.lineWidth = this.config.boneWidth;
    }

    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    this.ctx.beginPath();
    this.ctx.moveTo(fromX, fromY);
    this.ctx.lineTo(toX, toY);
    this.ctx.stroke();

    this.ctx.restore();
    bone.isDirty = false;
  }

  /**
   * Draw a single joint marker
   */
  private drawJoint(joint: JointMarker): void {
    if (!this.isDirty && !joint.isDirty) return;

    const [x, y] = joint.pos;

    this.ctx.save();

    if (joint.highlighted) {
      this.ctx.fillStyle = this.config.muscleHighlightColor;
      this.ctx.globalAlpha = this.config.muscleHighlightAlpha;
    } else {
      this.ctx.fillStyle = this.config.jointColor;
      this.ctx.globalAlpha = 1;
    }

    this.ctx.beginPath();
    this.ctx.arc(x, y, joint.radius, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.restore();
    joint.isDirty = false;
  }

  /**
   * Check if bone is highlighted (part of highlighted muscle)
   */
  private isBoneHighlighted(boneId: string): boolean {
    for (const muscleId of this.highlightedMuscles) {
      const muscle = this.muscles.get(muscleId);
      if (muscle && muscle.bones.includes(boneId)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Highlight a muscle group
   */
  highlightMuscle(muscleId: string, color?: string): void {
    this.highlightedMuscles.add(muscleId);

    if (color) {
      const muscle = this.muscles.get(muscleId);
      if (muscle) {
        muscle.color = color;
      }
    }

    // Mark affected bones as dirty
    const muscle = this.muscles.get(muscleId);
    if (muscle) {
      for (const boneId of muscle.bones) {
        const bone = this.bones.get(boneId);
        if (bone) {
          bone.isDirty = true;
          bone.highlighted = true;
        }
      }
    }

    this.isDirty = true;
  }

  /**
   * Clear all highlights
   */
  clearHighlights(): void {
    this.highlightedMuscles.clear();

    // Mark all bones as dirty
    for (const bone of this.bones.values()) {
      bone.highlighted = false;
      bone.isDirty = true;
    }

    // Mark all joints as dirty
    for (const joint of this.joints.values()) {
      joint.highlighted = false;
      joint.isDirty = true;
    }

    this.isDirty = true;
  }

  /**
   * Get list of available muscle groups
   */
  getMuscleGroups(): MuscleGroup[] {
    return Array.from(this.muscles.values());
  }

  /**
   * Render current frame
   */
  render(): void {
    // Clear canvas
    if (this.isDirty) {
      this.ctx.fillStyle = this.config.backgroundColor;
      this.ctx.fillRect(
        0,
        0,
        this.config.canvasWidth,
        this.config.canvasHeight
      );
    }

    // Draw bones (back to front for proper layering)
    for (const bone of this.bones.values()) {
      if (!bone.highlighted) {
        this.drawBone(bone);
      }
    }

    // Draw highlighted bones on top
    for (const bone of this.bones.values()) {
      if (bone.highlighted) {
        this.drawBone(bone);
      }
    }

    // Draw joints
    for (const joint of this.joints.values()) {
      this.drawJoint(joint);
    }

    this.isDirty = false;
    this.frameCount++;
  }

  /**
   * Clear all rendered content
   */
  clear(): void {
    this.ctx.fillStyle = this.config.backgroundColor;
    this.ctx.fillRect(
      0,
      0,
      this.config.canvasWidth,
      this.config.canvasHeight
    );

    // Optional: deep clean
    this.bones.clear();
    this.joints.clear();
    this.bonePool.clear();
    this.jointPool.clear();
    this.highlightedMuscles.clear();

    this.isDirty = true;
    this.currentRig = null;
  }

  /**
   * Dispose and cleanup
   */
  dispose(): void {
    this.clear();
    this.bones.clear();
    this.joints.clear();
    this.highlightedMuscles.clear();
    this.bonePool.clear();
    this.jointPool.clear();
  }

  /**
   * Get renderer statistics
   */
  getStats() {
    return {
      frameCount: this.frameCount,
      bonesRendered: this.bones.size,
      jointsRendered: this.joints.size,
      poolSize: {
        bones: this.bonePool.size(),
        joints: this.jointPool.size(),
      },
    };
  }
}
