/**
 * Standard Human Rig Definition
 * 15-joint biomechanical skeleton for anatomically accurate movement
 */

import type { SkeletonRig } from './types.js';

/**
 * Standard 15-joint human skeleton
 * Covers major joints from neck to feet
 */
export const StandardHumanRig: SkeletonRig = {
  id: 'std-human-15',
  version: '1.0.0',
  rootJoint: 'hip_center',
  metadata: {
    name: 'Standard Human (15 Joint)',
    description: 'Anatomically-accurate 15-joint human skeleton',
    author: 'PoseV',
    createdAt: '2025-11-22',
    tags: ['human', 'biomechanics', 'standard'],
  },
  joints: [
    {
      id: 'hip_center',
      metadata: { anatomyName: 'Pelvis', index: 0 },
    },
    {
      id: 'hip_left',
      parent: 'hip_center',
      constraints: { minAngle: -45, maxAngle: 45 },
      metadata: { anatomyName: 'Left Hip', side: 'left', index: 1 },
    },
    {
      id: 'knee_left',
      parent: 'hip_left',
      constraints: { minAngle: 0, maxAngle: 135 },
      metadata: { anatomyName: 'Left Knee', side: 'left', index: 2 },
    },
    {
      id: 'ankle_left',
      parent: 'knee_left',
      constraints: { minAngle: -45, maxAngle: 45 },
      metadata: { anatomyName: 'Left Ankle', side: 'left', index: 3 },
    },
    {
      id: 'hip_right',
      parent: 'hip_center',
      constraints: { minAngle: -45, maxAngle: 45 },
      metadata: { anatomyName: 'Right Hip', side: 'right', index: 4 },
    },
    {
      id: 'knee_right',
      parent: 'hip_right',
      constraints: { minAngle: 0, maxAngle: 135 },
      metadata: { anatomyName: 'Right Knee', side: 'right', index: 5 },
    },
    {
      id: 'ankle_right',
      parent: 'knee_right',
      constraints: { minAngle: -45, maxAngle: 45 },
      metadata: { anatomyName: 'Right Ankle', side: 'right', index: 6 },
    },
    {
      id: 'spine_lower',
      parent: 'hip_center',
      constraints: { minAngle: -30, maxAngle: 30 },
      metadata: { anatomyName: 'Lower Spine', index: 7 },
    },
    {
      id: 'spine_upper',
      parent: 'spine_lower',
      constraints: { minAngle: -30, maxAngle: 30 },
      metadata: { anatomyName: 'Upper Spine', index: 8 },
    },
    {
      id: 'shoulder_left',
      parent: 'spine_upper',
      constraints: { minAngle: -90, maxAngle: 90 },
      metadata: { anatomyName: 'Left Shoulder', side: 'left', index: 9 },
    },
    {
      id: 'elbow_left',
      parent: 'shoulder_left',
      constraints: { minAngle: 0, maxAngle: 150 },
      metadata: { anatomyName: 'Left Elbow', side: 'left', index: 10 },
    },
    {
      id: 'wrist_left',
      parent: 'elbow_left',
      constraints: { minAngle: -45, maxAngle: 45 },
      metadata: { anatomyName: 'Left Wrist', side: 'left', index: 11 },
    },
    {
      id: 'shoulder_right',
      parent: 'spine_upper',
      constraints: { minAngle: -90, maxAngle: 90 },
      metadata: { anatomyName: 'Right Shoulder', side: 'right', index: 12 },
    },
    {
      id: 'elbow_right',
      parent: 'shoulder_right',
      constraints: { minAngle: 0, maxAngle: 150 },
      metadata: { anatomyName: 'Right Elbow', side: 'right', index: 13 },
    },
    {
      id: 'wrist_right',
      parent: 'elbow_right',
      constraints: { minAngle: -45, maxAngle: 45 },
      metadata: { anatomyName: 'Right Wrist', side: 'right', index: 14 },
    },
    {
      id: 'neck',
      parent: 'spine_upper',
      constraints: { minAngle: -45, maxAngle: 45 },
      metadata: { anatomyName: 'Neck', index: 15 },
    },
    {
      id: 'head',
      parent: 'neck',
      constraints: { minAngle: -60, maxAngle: 60 },
      metadata: { anatomyName: 'Head', index: 16 },
    },
  ],
  bones: [
    ['hip_center', 'hip_left'],
    ['hip_left', 'knee_left'],
    ['knee_left', 'ankle_left'],
    ['hip_center', 'hip_right'],
    ['hip_right', 'knee_right'],
    ['knee_right', 'ankle_right'],
    ['hip_center', 'spine_lower'],
    ['spine_lower', 'spine_upper'],
    ['spine_upper', 'shoulder_left'],
    ['shoulder_left', 'elbow_left'],
    ['elbow_left', 'wrist_left'],
    ['spine_upper', 'shoulder_right'],
    ['shoulder_right', 'elbow_right'],
    ['elbow_right', 'wrist_right'],
    ['spine_upper', 'neck'],
    ['neck', 'head'],
  ],
};

/**
 * Compact human rig (8 joints, minimal)
 * For lightweight applications
 */
export const CompactHumanRig: SkeletonRig = {
  id: 'compact-human-8',
  version: '1.0.0',
  rootJoint: 'hip_center',
  metadata: {
    name: 'Compact Human (8 Joint)',
    description: 'Minimal 8-joint human skeleton for performance',
    author: 'PoseV',
    tags: ['human', 'minimal', 'performance'],
  },
  joints: [
    { id: 'hip_center', metadata: { anatomyName: 'Pelvis' } },
    { id: 'hip_left', parent: 'hip_center', metadata: { anatomyName: 'Left Hip', side: 'left' } },
    { id: 'knee_left', parent: 'hip_left', metadata: { anatomyName: 'Left Knee', side: 'left' } },
    { id: 'hip_right', parent: 'hip_center', metadata: { anatomyName: 'Right Hip', side: 'right' } },
    { id: 'knee_right', parent: 'hip_right', metadata: { anatomyName: 'Right Knee', side: 'right' } },
    { id: 'spine', parent: 'hip_center', metadata: { anatomyName: 'Spine' } },
    { id: 'shoulder_left', parent: 'spine', metadata: { anatomyName: 'Left Shoulder', side: 'left' } },
    { id: 'shoulder_right', parent: 'spine', metadata: { anatomyName: 'Right Shoulder', side: 'right' } },
  ],
  bones: [
    ['hip_center', 'hip_left'],
    ['hip_left', 'knee_left'],
    ['hip_center', 'hip_right'],
    ['hip_right', 'knee_right'],
    ['hip_center', 'spine'],
    ['spine', 'shoulder_left'],
    ['spine', 'shoulder_right'],
  ],
};
