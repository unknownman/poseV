/**
 * Rig Manager
 * Registry and management of skeleton rigs
 */

import type { SkeletonRig, RigValidationResult } from './types.js';
import { validateRig } from './validator.js';
import { StandardHumanRig, CompactHumanRig } from './standard-rigs.js';

/**
 * Rig Manager
 * Manages rig registration, validation, and lookup
 */
export class RigManager {
  private rigs: Map<string, SkeletonRig> = new Map();

  constructor() {
    // Register standard rigs by default
    this.registerRig(StandardHumanRig);
    this.registerRig(CompactHumanRig);
  }

  /**
   * Register a new rig
   * Validates rig before registration
   * @throws {Error} If rig is invalid or already registered
   */
  registerRig(rig: SkeletonRig): void {
    const validation = validateRig(rig);
    if (!validation.valid) {
      throw new Error(`Cannot register invalid rig: ${validation.errors.join('; ')}`);
    }

    if (this.rigs.has(rig.id)) {
      throw new Error(`Rig "${rig.id}" is already registered`);
    }

    this.rigs.set(rig.id, rig);
  }

  /**
   * Get a registered rig by ID
   */
  getRig(rigId: string): SkeletonRig | undefined {
    return this.rigs.get(rigId);
  }

  /**
   * Check if a rig is registered
   */
  hasRig(rigId: string): boolean {
    return this.rigs.has(rigId);
  }

  /**
   * Get all registered rigs
   */
  getRigs(): SkeletonRig[] {
    return Array.from(this.rigs.values());
  }

  /**
   * Get all registered rig IDs
   */
  getRigIds(): string[] {
    return Array.from(this.rigs.keys());
  }

  /**
   * Unregister a rig
   */
  unregisterRig(rigId: string): void {
    this.rigs.delete(rigId);
  }

  /**
   * Update a registered rig
   * @throws {Error} If rig is invalid
   */
  updateRig(rig: SkeletonRig): void {
    const validation = validateRig(rig);
    if (!validation.valid) {
      throw new Error(`Cannot update with invalid rig: ${validation.errors.join('; ')}`);
    }

    this.rigs.set(rig.id, rig);
  }

  /**
   * Validate a rig
   */
  validateRig(rig: unknown): RigValidationResult {
    return validateRig(rig);
  }

  /**
   * Get rig count
   */
  getRigCount(): number {
    return this.rigs.size;
  }

  /**
   * Clear all registered rigs
   */
  clear(): void {
    this.rigs.clear();
  }

  /**
   * Reset to default rigs
   */
  resetToDefaults(): void {
    this.clear();
    this.registerRig(StandardHumanRig);
    this.registerRig(CompactHumanRig);
  }

  /**
   * Find rigs by tag
   */
  findByTag(tag: string): SkeletonRig[] {
    return Array.from(this.rigs.values()).filter(
      (rig) => rig.metadata?.tags?.includes(tag)
    );
  }

  /**
   * Export rig as JSON
   */
  exportRig(rigId: string): string {
    const rig = this.getRig(rigId);
    if (!rig) {
      throw new Error(`Rig "${rigId}" not found`);
    }
    return JSON.stringify(rig, null, 2);
  }

  /**
   * Import rig from JSON
   */
  importRig(json: string): SkeletonRig {
    const rig = JSON.parse(json) as SkeletonRig;
    this.registerRig(rig);
    return rig;
  }
}
