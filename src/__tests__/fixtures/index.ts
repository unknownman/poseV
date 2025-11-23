/**
 * Test fixtures - Mock data for testing
 */

import type { SkeletonRig as CoreSkeletonRig } from '../../rig/types.js';

/**
 * Standard human rig fixture
 */
export const mockHumanRig: CoreSkeletonRig = {
  id: 'human-test',
  joints: [
    { id: 'hip_center' },
    { id: 'hip_r', parent: 'hip_center' },
    { id: 'hip_l', parent: 'hip_center' },
    { id: 'knee_r', parent: 'hip_r' },
    { id: 'knee_l', parent: 'hip_l' },
    { id: 'ankle_r', parent: 'knee_r' },
    { id: 'ankle_l', parent: 'knee_l' },
    { id: 'spine', parent: 'hip_center' },
    { id: 'chest', parent: 'spine' },
    { id: 'neck', parent: 'chest' },
    { id: 'head', parent: 'neck' },
    { id: 'shoulder_r', parent: 'chest' },
    { id: 'shoulder_l', parent: 'chest' },
    { id: 'elbow_r', parent: 'shoulder_r' },
    { id: 'elbow_l', parent: 'shoulder_l' },
    { id: 'wrist_r', parent: 'elbow_r' },
    { id: 'wrist_l', parent: 'elbow_l' },
  ],
  bones: [
    ['hip_center', 'hip_r'],
    ['hip_center', 'hip_l'],
    ['hip_r', 'knee_r'],
    ['hip_l', 'knee_l'],
    ['knee_r', 'ankle_r'],
    ['knee_l', 'ankle_l'],
    ['hip_center', 'spine'],
    ['spine', 'chest'],
    ['chest', 'neck'],
    ['neck', 'head'],
    ['chest', 'shoulder_r'],
    ['chest', 'shoulder_l'],
    ['shoulder_r', 'elbow_r'],
    ['shoulder_l', 'elbow_l'],
    ['elbow_r', 'wrist_r'],
    ['elbow_l', 'wrist_l'],
  ],
  rootJoint: 'hip_center',
};

/**
 * Standing pose fixture
 */
export const standingPose = {
  time: 0,
  pose: {
    hip_center: { x: 0, y: 0, z: 0 },
    hip_r: { x: 0.1, y: -0.1, z: 0 },
    hip_l: { x: -0.1, y: -0.1, z: 0 },
    knee_r: { x: 0.1, y: -0.5, z: 0 },
    knee_l: { x: -0.1, y: -0.5, z: 0 },
    ankle_r: { x: 0.1, y: -1, z: 0 },
    ankle_l: { x: -0.1, y: -1, z: 0 },
    spine: { x: 0, y: 0.3, z: 0 },
    chest: { x: 0, y: 0.6, z: 0 },
    neck: { x: 0, y: 0.85, z: 0 },
    head: { x: 0, y: 1.1, z: 0 },
    shoulder_r: { x: 0.2, y: 0.7, z: 0 },
    shoulder_l: { x: -0.2, y: 0.7, z: 0 },
    elbow_r: { x: 0.3, y: 0.4, z: 0 },
    elbow_l: { x: -0.3, y: 0.4, z: 0 },
    wrist_r: { x: 0.4, y: 0.1, z: 0 },
    wrist_l: { x: -0.4, y: 0.1, z: 0 },
  },
};
export const squattingPose = {
  time: 500,
  pose: {
    hip_center: { x: 0, y: -0.3, z: 0 },
    hip_r: { x: 0.1, y: -0.2, z: 0 },
    hip_l: { x: -0.1, y: -0.2, z: 0 },
    knee_r: { x: 0.1, y: -0.4, z: 0 },
    knee_l: { x: -0.1, y: -0.4, z: 0 },
    ankle_r: { x: 0.1, y: -0.9, z: 0 },
    ankle_l: { x: -0.1, y: -0.9, z: 0 },
    spine: { x: 0, y: 0.1, z: 0 },
    chest: { x: 0, y: 0.4, z: 0 },
    neck: { x: 0, y: 0.65, z: 0 },
    head: { x: 0, y: 0.9, z: 0 },
    shoulder_r: { x: 0.2, y: 0.5, z: 0 },
    shoulder_l: { x: -0.2, y: 0.5, z: 0 },
    elbow_r: { x: 0.25, y: 0.2, z: 0 },
    elbow_l: { x: -0.25, y: 0.2, z: 0 },
    wrist_r: { x: 0.3, y: -0.1, z: 0 },
    wrist_l: { x: -0.3, y: -0.1, z: 0 },
  },
};

/**
 * Simple squat movement (2 keyframes)
 */
export const squatMovement = {
  id: 'squat-test',
  rigId: 'human-test',
  duration: 1000,
  keyframes: [
    { time: 0, pose: standingPose.pose },
    { time: 500, pose: squattingPose.pose },
    {
      time: 1000,
      pose: standingPose.pose,
    },
  ],
  metadata: {
    name: 'Test Squat',
    description: 'Simple test squat movement',
  },
};

/**
 * Test vectors for math operations
 */
export const testVectors = {
  zero: { x: 0, y: 0, z: 0 },
  unit_x: { x: 1, y: 0, z: 0 },
  unit_y: { x: 0, y: 1, z: 0 },
  unit_z: { x: 0, y: 0, z: 1 },
  arbitrary: { x: 3, y: 4, z: 0 }, // magnitude 5
  arbitrary_3d: { x: 1, y: 2, z: 2 }, // magnitude 3
};

/**
 * Test keyframes with various timestamps
 */
export const keyframeTimestamps = [0, 250, 500, 750, 1000];

/**
 * Test interpolation progress values
 */
export const interpolationProgress = [0, 0.25, 0.5, 0.75, 1.0];
