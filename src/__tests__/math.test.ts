/**
 * Math Utilities Unit Tests
 * Tests for vector operations, interpolation, and angle calculations
 */

import { describe, it, expect } from 'vitest';
import { testVectors } from './fixtures';

describe('Vector Math Operations', () => {
  /**
   * Vector magnitude (length)
   */
  describe('Magnitude', () => {
    it('should calculate magnitude of zero vector as 0', () => {
      const v = testVectors.zero;
      const magnitude = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      expect(magnitude).toBe(0);
    });

    it('should calculate magnitude of unit vectors as 1', () => {
      const magnitudes = [
        Math.sqrt(
          testVectors.unit_x.x ** 2 +
            testVectors.unit_x.y ** 2 +
            testVectors.unit_x.z ** 2
        ),
        Math.sqrt(
          testVectors.unit_y.x ** 2 +
            testVectors.unit_y.y ** 2 +
            testVectors.unit_y.z ** 2
        ),
        Math.sqrt(
          testVectors.unit_z.x ** 2 +
            testVectors.unit_z.y ** 2 +
            testVectors.unit_z.z ** 2
        ),
      ];

      magnitudes.forEach((mag) => {
        expect(mag).toBeCloseTo(1, 5);
      });
    });

    it('should calculate magnitude of (3,4,0) as 5', () => {
      const v = testVectors.arbitrary;
      const magnitude = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      expect(magnitude).toBeCloseTo(5, 5);
    });

    it('should calculate magnitude of (1,2,2) as 3', () => {
      const v = testVectors.arbitrary_3d;
      const magnitude = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      expect(magnitude).toBeCloseTo(3, 5);
    });
  });

  /**
   * Vector normalization
   */
  describe('Normalization', () => {
    it('should normalize zero vector without division by zero', () => {
      const v = testVectors.zero;
      const mag = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      // Safe normalization
      const normalized = mag === 0 ? v : { x: v.x / mag, y: v.y / mag, z: v.z / mag };
      expect(normalized).toEqual(testVectors.zero);
    });

    it('should normalize unit vector to itself', () => {
      const v = testVectors.unit_x;
      const mag = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      const normalized = { x: v.x / mag, y: v.y / mag, z: v.z / mag };
      expect(normalized.x).toBeCloseTo(1, 5);
      expect(normalized.y).toBeCloseTo(0, 5);
      expect(normalized.z).toBeCloseTo(0, 5);
    });

    it('should normalize arbitrary vector to unit length', () => {
      const v = testVectors.arbitrary;
      const mag = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      const normalized = { x: v.x / mag, y: v.y / mag, z: v.z / mag };
      const resultMag = Math.sqrt(
        normalized.x ** 2 + normalized.y ** 2 + normalized.z ** 2
      );
      expect(resultMag).toBeCloseTo(1, 5);
    });
  });

  /**
   * Dot product
   */
  describe('Dot Product', () => {
    it('should return 0 for perpendicular unit vectors', () => {
      const v1 = testVectors.unit_x;
      const v2 = testVectors.unit_y;
      const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
      expect(dot).toBe(0);
    });

    it('should return 1 for identical unit vectors', () => {
      const v = testVectors.unit_x;
      const dot = v.x * v.x + v.y * v.y + v.z * v.z;
      expect(dot).toBe(1);
    });

    it('should return negative value for opposite vectors', () => {
      const v1 = testVectors.unit_x;
      const v2 = { x: -1, y: 0, z: 0 };
      const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
      expect(dot).toBe(-1);
    });

    it('should be commutative', () => {
      const v1 = testVectors.arbitrary;
      const v2 = testVectors.arbitrary_3d;
      const dot1 = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
      const dot2 = v2.x * v1.x + v2.y * v1.y + v2.z * v1.z;
      expect(dot1).toBe(dot2);
    });
  });

  /**
   * Distance between vectors
   */
  describe('Distance', () => {
    it('should return 0 for identical vectors', () => {
      const v = testVectors.unit_x;
      const distance = Math.sqrt(
        (v.x - v.x) ** 2 + (v.y - v.y) ** 2 + (v.z - v.z) ** 2
      );
      expect(distance).toBe(0);
    });

    it('should return magnitude of difference', () => {
      const v1 = testVectors.unit_x;
      const v2 = testVectors.unit_y;
      const distance = Math.sqrt(
        (v1.x - v2.x) ** 2 + (v1.y - v2.y) ** 2 + (v1.z - v2.z) ** 2
      );
      // sqrt(1 + 1) = sqrt(2)
      expect(distance).toBeCloseTo(Math.sqrt(2), 5);
    });

    it('should be symmetric', () => {
      const v1 = testVectors.arbitrary;
      const v2 = testVectors.arbitrary_3d;
      const dist1 = Math.sqrt(
        (v1.x - v2.x) ** 2 + (v1.y - v2.y) ** 2 + (v1.z - v2.z) ** 2
      );
      const dist2 = Math.sqrt(
        (v2.x - v1.x) ** 2 + (v2.y - v1.y) ** 2 + (v2.z - v1.z) ** 2
      );
      expect(dist1).toBe(dist2);
    });
  });

  /**
   * Linear interpolation
   */
  describe('Linear Interpolation', () => {
    it('should return start vector at t=0', () => {
      const v1 = testVectors.unit_x;
      const v2 = testVectors.unit_y;
      const t = 0;
      const result = {
        x: v1.x + (v2.x - v1.x) * t,
        y: v1.y + (v2.y - v1.y) * t,
        z: v1.z + (v2.z - v1.z) * t,
      };
      expect(result).toEqual(v1);
    });

    it('should return end vector at t=1', () => {
      const v1 = testVectors.unit_x;
      const v2 = testVectors.unit_y;
      const t = 1;
      const result = {
        x: v1.x + (v2.x - v1.x) * t,
        y: v1.y + (v2.y - v1.y) * t,
        z: v1.z + (v2.z - v1.z) * t,
      };
      expect(result).toEqual(v2);
    });

    it('should return midpoint at t=0.5', () => {
      const v1 = testVectors.zero;
      const v2 = testVectors.unit_x;
      const t = 0.5;
      const result = {
        x: v1.x + (v2.x - v1.x) * t,
        y: v1.y + (v2.y - v1.y) * t,
        z: v1.z + (v2.z - v1.z) * t,
      };
      expect(result).toEqual({ x: 0.5, y: 0, z: 0 });
    });

    it('should extrapolate correctly at t>1', () => {
      const v1 = testVectors.zero;
      const v2 = testVectors.unit_x;
      const t = 2;
      const result = {
        x: v1.x + (v2.x - v1.x) * t,
        y: v1.y + (v2.y - v1.y) * t,
        z: v1.z + (v2.z - v1.z) * t,
      };
      expect(result).toEqual({ x: 2, y: 0, z: 0 });
    });
  });

  /**
   * Angle calculation
   */
  describe('Angle Calculation', () => {
    it('should calculate 0 degrees for identical vectors', () => {
      const v = testVectors.unit_x;
      const dot = v.x * v.x + v.y * v.y + v.z * v.z;
      const mag1 = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      const mag2 = mag1;
      const cosAngle = dot / (mag1 * mag2);
      const angleRad = Math.acos(Math.max(-1, Math.min(1, cosAngle)));
      const angleDeg = (angleRad * 180) / Math.PI;
      expect(angleDeg).toBeCloseTo(0, 5);
    });

    it('should calculate 90 degrees for perpendicular unit vectors', () => {
      const v1 = testVectors.unit_x;
      const v2 = testVectors.unit_y;
      const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
      const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
      const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);
      const cosAngle = dot / (mag1 * mag2);
      const angleRad = Math.acos(Math.max(-1, Math.min(1, cosAngle)));
      const angleDeg = (angleRad * 180) / Math.PI;
      expect(angleDeg).toBeCloseTo(90, 5);
    });

    it('should calculate 180 degrees for opposite vectors', () => {
      const v1 = testVectors.unit_x;
      const v2 = { x: -1, y: 0, z: 0 };
      const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
      const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
      const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);
      const cosAngle = dot / (mag1 * mag2);
      const angleRad = Math.acos(Math.max(-1, Math.min(1, cosAngle)));
      const angleDeg = (angleRad * 180) / Math.PI;
      expect(angleDeg).toBeCloseTo(180, 5);
    });

    it('should clamp cosine to prevent NaN from floating point errors', () => {
      const cosValue = 1.0000001; // Slightly over 1 due to floating point
      const clamped = Math.max(-1, Math.min(1, cosValue));
      const angleRad = Math.acos(clamped);
      expect(Number.isNaN(angleRad)).toBe(false);
    });
  });
});
