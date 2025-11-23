/**
 * Memory Leak Prevention and Resource Management
 *
 * Tracks resource allocation and prevents common memory leak patterns
 */

/**
 * Resource types that can be tracked
 */
export enum ResourceType {
  EVENT_LISTENER = 'eventListener',
  TIMER = 'timer',
  ANIMATION_FRAME = 'animationFrame',
  CANVAS_CONTEXT = 'canvasContext',
  BUFFER = 'buffer',
  PLUGIN = 'plugin',
  ASSET = 'asset',
}

/**
 * Resource allocation record
 */
interface ResourceRecord {
  id: string;
  type: ResourceType;
  size: number;
  created: number;
  disposed: boolean;
  stackTrace?: string;
}

/**
 * Memory leak detector and resource tracker
 */
export class ResourceManager {
  private resources = new Map<string, ResourceRecord>();
  private timers = new Map<string, NodeJS.Timeout>();
  private animationFrames = new Map<string, number>();
  private eventListeners = new Map<
    string,
    { target: EventTarget; event: string; handler: EventListener }[]
  >();
  private readonly maxResourcesPerType = 10000;
  private readonly maxTotalSize = 100 * 1024 * 1024; // 100 MB

  /**
   * Register a resource
   */
  allocate(
    id: string,
    type: ResourceType,
    size: number = 0,
    captureStack: boolean = false
  ): void {
    if (this.resources.has(id)) {
      console.warn(`Resource ${id} already allocated`);
      return;
    }

    const record: ResourceRecord = {
      id,
      type,
      size,
      created: Date.now(),
      disposed: false,
      stackTrace: captureStack ? this.captureStack() : undefined,
    };

    this.resources.set(id, record);

    // Check limits
    this.enforceResourceLimits();
  }

  /**
   * Deallocate a resource
   */
  deallocate(id: string): void {
    const record = this.resources.get(id);
    if (!record) {
      console.warn(`Resource ${id} not found for deallocation`);
      return;
    }

    record.disposed = true;
    this.resources.delete(id);

    // Clean up timers/frames associated with this resource
    this.timers.delete(id);
    this.animationFrames.delete(id);
  }

  /**
   * Track a timer
   */
  addTimer(
    id: string,
    timeout: NodeJS.Timeout,
    size: number = 100
  ): void {
    this.allocate(id, ResourceType.TIMER, size);
    this.timers.set(id, timeout);
  }

  /**
   * Clear a timer
   */
  clearTimer(id: string): void {
    const timeout = this.timers.get(id);
    if (timeout) {
      clearTimeout(timeout);
      this.timers.delete(id);
      this.deallocate(id);
    }
  }

  /**
   * Track an animation frame
   */
  addAnimationFrame(
    id: string,
    frameId: number,
    size: number = 100
  ): void {
    this.allocate(id, ResourceType.ANIMATION_FRAME, size);
    this.animationFrames.set(id, frameId);
  }

  /**
   * Cancel an animation frame
   */
  cancelAnimationFrame(id: string): void {
    const frameId = this.animationFrames.get(id);
    if (frameId !== undefined) {
      cancelAnimationFrame(frameId);
      this.animationFrames.delete(id);
      this.deallocate(id);
    }
  }

  /**
   * Track an event listener
   */
  addEventListener(
    id: string,
    target: EventTarget,
    event: string,
    handler: EventListener,
    size: number = 200
  ): void {
    this.allocate(id, ResourceType.EVENT_LISTENER, size);

    if (!this.eventListeners.has(id)) {
      this.eventListeners.set(id, []);
    }

    const listeners = this.eventListeners.get(id)!;
    listeners.push({ target, event, handler });

    target.addEventListener(event, handler);
  }

  /**
   * Remove event listeners
   */
  removeEventListener(id: string): void {
    const listeners = this.eventListeners.get(id);
    if (listeners) {
      listeners.forEach(({ target, event, handler }) => {
        target.removeEventListener(event, handler);
      });
      this.eventListeners.delete(id);
      this.deallocate(id);
    }
  }

  /**
   * Enforce resource limits
   */
  private enforceResourceLimits(): void {
    // Count resources by type
    const typeCounts = new Map<ResourceType, number>();
    let totalSize = 0;

    this.resources.forEach((record) => {
      const count = typeCounts.get(record.type) || 0;
      typeCounts.set(record.type, count + 1);
      totalSize += record.size;
    });

    // Check limits
    typeCounts.forEach((count, type) => {
      if (count > this.maxResourcesPerType) {
        console.warn(
          `Resource limit exceeded for ${type}: ${count} > ${this.maxResourcesPerType}`
        );
      }
    });

    if (totalSize > this.maxTotalSize) {
      console.warn(
        `Total resource size exceeded: ${totalSize} > ${this.maxTotalSize}`
      );
    }
  }

  /**
   * Detect potential memory leaks
   */
  detectLeaks(): Array<{
    id: string;
    type: ResourceType;
    ageMs: number;
    size: number;
    risk: 'high' | 'medium' | 'low';
  }> {
    const now = Date.now();
    const leaks: Array<{
      id: string;
      type: ResourceType;
      ageMs: number;
      size: number;
      risk: 'high' | 'medium' | 'low';
    }> = [];

    this.resources.forEach((record) => {
      const ageMs = now - record.created;

      // Flag old undisposed resources
      if (!record.disposed) {
        let risk: 'high' | 'medium' | 'low' = 'low';

        // High risk: timers/listeners older than 1 minute
        if (ageMs > 60000) {
          if (
            record.type === ResourceType.TIMER ||
            record.type === ResourceType.EVENT_LISTENER
          ) {
            risk = 'high';
          } else if (
            record.type === ResourceType.ANIMATION_FRAME ||
            record.type === ResourceType.BUFFER
          ) {
            risk = 'medium';
          }
        }

        // Medium risk: old large allocations
        if (record.size > 1024 * 1024 && ageMs > 300000) {
          // 300KB+, 5 min old
          risk = 'medium';
        }

        if (risk !== 'low') {
          leaks.push({
            id: record.id,
            type: record.type,
            ageMs,
            size: record.size,
            risk,
          });
        }
      }
    });

    return leaks;
  }

  /**
   * Get resource summary
   */
  getSummary(): {
    total: number;
    byType: Record<string, number>;
    totalSize: number;
    potentialLeaks: number;
  } {
    const byType: Record<string, number> = {};
    let totalSize = 0;

    this.resources.forEach((record) => {
      const typeName = record.type;
      byType[typeName] = (byType[typeName] || 0) + 1;
      totalSize += record.size;
    });

    const leaks = this.detectLeaks();

    return {
      total: this.resources.size,
      byType,
      totalSize,
      potentialLeaks: leaks.length,
    };
  }

  /**
   * Generate report
   */
  getReport(): string {
    const summary = this.getSummary();
    const leaks = this.detectLeaks();

    return `
Resource Manager Report
=======================
Total Resources:    ${summary.total}
Total Memory:       ${(summary.totalSize / 1024).toFixed(1)} KB
Potential Leaks:    ${summary.potentialLeaks}

By Type:
${Object.entries(summary.byType)
  .map(([type, count]) => `  ${type}: ${count}`)
  .join('\n')}

${leaks.length > 0 ? `High-Risk Leaks:\n${leaks.filter((l) => l.risk === 'high').map((l) => `  ${l.id} (${l.type}, ${(l.ageMs / 1000).toFixed(1)}s old)`).join('\n')}\n` : ''}
    `.trim();
  }

  /**
   * Clear all resources (cleanup)
   */
  cleanup(): void {
    // Clear timers
    this.timers.forEach((timeout) => clearTimeout(timeout));
    this.timers.clear();

    // Cancel animation frames
    this.animationFrames.forEach((frameId) => cancelAnimationFrame(frameId));
    this.animationFrames.clear();

    // Remove event listeners
    this.eventListeners.forEach((listeners) => {
      listeners.forEach(({ target, event, handler }) => {
        target.removeEventListener(event, handler);
      });
    });
    this.eventListeners.clear();

    // Clear resources
    this.resources.clear();
  }

  /**
   * Capture current stack trace
   */
  private captureStack(): string {
    if (typeof Error.captureStackTrace === 'function') {
      const err: Record<string, unknown> = {};
      Error.captureStackTrace(err as unknown as Error, this.captureStack);
      return (err.stack as string) || '';
    }
    return '';
  }
}
