/**
 * Performance Budget and Monitoring
 *
 * Enforces performance limits and tracks metrics against budgets
 */

/**
 * Performance budget thresholds
 */
export interface PerformanceBudget {
  // Timing budgets (milliseconds)
  frameTime: number;           // Max milliseconds per frame
  totalLoadTime: number;       // Max milliseconds for full load
  interpolationTime: number;   // Max milliseconds for interpolation
  pluginInitTime: number;      // Max milliseconds for plugin init

  // Resource budgets
  maxMemory: number;           // Max heap memory in MB
  maxKeyframes: number;        // Max keyframes per movement
  maxJoints: number;           // Max joints in rig
  maxAssetSize: number;        // Max asset size in MB

  // Rendering budgets
  targetFPS: number;           // Target frames per second
  maxDroppedFrames: number;    // Max consecutive dropped frames before warning
}

/**
 * Default performance budget (conservative, suitable for mobile)
 */
export const DEFAULT_BUDGET: PerformanceBudget = {
  frameTime: 16.67,            // 60 FPS
  totalLoadTime: 5000,         // 5 seconds
  interpolationTime: 2,        // 2ms per interpolation
  pluginInitTime: 1000,        // 1 second

  maxMemory: 50,               // 50 MB
  maxKeyframes: 10000,
  maxJoints: 100,
  maxAssetSize: 5,             // 5 MB

  targetFPS: 60,
  maxDroppedFrames: 5,
};

/**
 * Performance metrics recorded during runtime
 */
export interface PerformanceMetrics {
  fps: number;
  frameTime: number;
  cpuTime: number;
  renderTime: number;
  interpolationTime: number;
  eventTime: number;
  memoryUsage: number;
  droppedFrames: number;
  totalFrames: number;
  timestamp: number;
}

/**
 * Performance monitoring and budget enforcement
 */
export class PerformanceMonitor {
  private budget: PerformanceBudget;
  private metrics: PerformanceMetrics[] = [];
  private violations: Array<{
    metric: string;
    value: number;
    budget: number;
    timestamp: number;
  }> = [];
  private readonly maxMetricsHistory = 500;
  private droppedFrameStreak = 0;

  constructor(budget: PerformanceBudget = DEFAULT_BUDGET) {
    this.budget = budget;
  }

  /**
   * Record a frame's metrics
   */
  recordMetric(metric: PerformanceMetrics): void {
    this.metrics.push({ ...metric, timestamp: Date.now() });

    // Trim history
    if (this.metrics.length > this.maxMetricsHistory) {
      this.metrics.shift();
    }

    // Check budget violations
    this.checkViolations(metric);

    // Track dropped frames
    if (metric.frameTime > this.budget.frameTime) {
      this.droppedFrameStreak++;
    } else {
      this.droppedFrameStreak = 0;
    }
  }

  /**
   * Check if any budgets are violated
   */
  private checkViolations(metric: PerformanceMetrics): void {
    const violations = [];

    if (metric.frameTime > this.budget.frameTime) {
      violations.push({
        metric: 'frameTime',
        value: metric.frameTime,
        budget: this.budget.frameTime,
      });
    }

    if (metric.interpolationTime > this.budget.interpolationTime) {
      violations.push({
        metric: 'interpolationTime',
        value: metric.interpolationTime,
        budget: this.budget.interpolationTime,
      });
    }

    if (metric.memoryUsage > this.budget.maxMemory) {
      violations.push({
        metric: 'memoryUsage',
        value: metric.memoryUsage,
        budget: this.budget.maxMemory,
      });
    }

    if (metric.fps < this.budget.targetFPS * 0.9) {
      violations.push({
        metric: 'fps',
        value: metric.fps,
        budget: this.budget.targetFPS,
      });
    }

    // Record violations
    violations.forEach((v) => {
      this.violations.push({
        ...v,
        timestamp: metric.timestamp,
      });
    });
  }

  /**
   * Get average metrics over time window
   */
  getAverageMetrics(windowMs: number = 1000): Partial<PerformanceMetrics> {
    const now = Date.now();
    const windowMetrics = this.metrics.filter(
      (m) => now - m.timestamp <= windowMs
    );

    if (windowMetrics.length === 0) {
      return {};
    }

    const sum = windowMetrics.reduce(
      (acc, m) => ({
        fps: acc.fps + m.fps,
        frameTime: acc.frameTime + m.frameTime,
        cpuTime: acc.cpuTime + m.cpuTime,
        memoryUsage: acc.memoryUsage + m.memoryUsage,
        droppedFrames: acc.droppedFrames + m.droppedFrames,
      }),
      {
        fps: 0,
        frameTime: 0,
        cpuTime: 0,
        memoryUsage: 0,
        droppedFrames: 0,
      }
    );

    const count = windowMetrics.length;
    return {
      fps: sum.fps / count,
      frameTime: sum.frameTime / count,
      cpuTime: sum.cpuTime / count,
      memoryUsage: sum.memoryUsage / count,
      droppedFrames: sum.droppedFrames / count,
    };
  }

  /**
   * Get budget status
   */
  getBudgetStatus(): {
    compliant: boolean;
    violations: number;
    warnings: string[];
  } {
    const warnings: string[] = [];

    if (this.droppedFrameStreak >= this.budget.maxDroppedFrames) {
      warnings.push(
        `${this.droppedFrameStreak} consecutive dropped frames (budget: ${this.budget.maxDroppedFrames})`
      );
    }

    const avg = this.getAverageMetrics(1000);
    if (avg.fps && avg.fps < this.budget.targetFPS * 0.8) {
      warnings.push(
        `Average FPS ${avg.fps.toFixed(1)} below 80% of target ${this.budget.targetFPS}`
      );
    }

    return {
      compliant: this.violations.length === 0 && warnings.length === 0,
      violations: this.violations.length,
      warnings,
    };
  }

  /**
   * Get violation history
   */
  getViolations() {
    return [...this.violations];
  }

  /**
   * Get detailed report
   */
  getReport(): string {
    const avg = this.getAverageMetrics(1000);
    const status = this.getBudgetStatus();

    return `
Performance Monitor Report
==========================
Status:          ${status.compliant ? '✓ COMPLIANT' : '✗ NON-COMPLIANT'}
Violations:      ${status.violations}
Warnings:        ${status.warnings.length}

Metrics (1s avg):
  FPS:           ${avg.fps?.toFixed(1) ?? 'N/A'} (target: ${this.budget.targetFPS})
  Frame Time:    ${avg.frameTime?.toFixed(2) ?? 'N/A'}ms (budget: ${this.budget.frameTime}ms)
  CPU Time:      ${avg.cpuTime?.toFixed(2) ?? 'N/A'}ms
  Memory:        ${avg.memoryUsage?.toFixed(1) ?? 'N/A'}MB (budget: ${this.budget.maxMemory}MB)
  Dropped:       ${avg.droppedFrames?.toFixed(0) ?? 'N/A'} (streak: ${this.droppedFrameStreak})

${status.warnings.length > 0 ? `Warnings:\n${status.warnings.map((w) => `  • ${w}`).join('\n')}\n` : ''}
Recorded Frames: ${this.metrics.length}/${this.maxMetricsHistory}
    `.trim();
  }

  /**
   * Reset monitor
   */
  reset(): void {
    this.metrics = [];
    this.violations = [];
    this.droppedFrameStreak = 0;
  }
}
