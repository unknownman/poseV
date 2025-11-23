/**
 * Debug Overlay
 * Non-intrusive statistics and diagnostics display panel
 */

/**
 * Debug statistics to display
 */
export interface DebugStats {
  fps: number;
  frameTime: number;
  cpuTime: number;
  interpolationTime: number;
  eventTime: number;
  droppedFrames: number;
  currentTime: number;
  duration: number;
  progress: number;
  playbackSpeed: number;
  state: string;
  bonesRendered?: number;
  jointsRendered?: number;
  poolSize?: { bones: number; joints: number };
}

/**
 * Debug Overlay Panel
 * Renders statistics overlay on top of canvas
 */
export class DebugOverlay {
  private enabled: boolean = false;
  private container: HTMLDivElement;
  private statsPanel: HTMLDivElement;
  private opacity: number = 0.9;
  private fontSize: number = 12;
  private stats: DebugStats = {
    fps: 0,
    frameTime: 0,
    cpuTime: 0,
    interpolationTime: 0,
    eventTime: 0,
    droppedFrames: 0,
    currentTime: 0,
    duration: 0,
    progress: 0,
    playbackSpeed: 1,
    state: 'idle',
  };

  constructor(parentElement?: HTMLElement) {
    // Create container
    this.container = document.createElement('div');
    this.container.style.position = 'fixed';
    this.container.style.zIndex = '10000';
    this.container.style.fontFamily = 'monospace';
    this.container.style.fontSize = `${this.fontSize}px`;
    this.container.style.pointerEvents = 'none';
    this.setPosition('top-right');

    // Create stats panel
    this.statsPanel = document.createElement('div');
    this.statsPanel.style.display = 'none';
    this.statsPanel.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
    this.statsPanel.style.color = '#00ff00';
    this.statsPanel.style.padding = '12px';
    this.statsPanel.style.borderRadius = '4px';
    this.statsPanel.style.minWidth = '250px';
    this.statsPanel.style.lineHeight = '1.6';
    this.statsPanel.style.whiteSpace = 'nowrap';

    this.container.appendChild(this.statsPanel);

    // Add to DOM
    const target = parentElement || document.body;
    target.appendChild(this.container);
  }

  /**
   * Enable/disable debug overlay
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.statsPanel.style.display = enabled ? 'block' : 'none';
  }

  /**
   * Check if overlay is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Toggle debug overlay
   */
  toggle(): void {
    this.setEnabled(!this.enabled);
  }

  /**
   * Set overlay position
   */
  setPosition(position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'): void {
    this.container.style.top = position.includes('top') ? '10px' : 'auto';
    this.container.style.bottom = position.includes('bottom') ? '10px' : 'auto';
    this.container.style.left = position.includes('left') ? '10px' : 'auto';
    this.container.style.right = position.includes('right') ? '10px' : 'auto';
  }

  /**
   * Set overlay opacity
   */
  setOpacity(opacity: number): void {
    this.opacity = Math.max(0, Math.min(1, opacity));
    this.statsPanel.style.backgroundColor = `rgba(0, 0, 0, ${0.8 * this.opacity})`;
  }

  /**
   * Set font size
   */
  setFontSize(size: number): void {
    this.fontSize = size;
    this.container.style.fontSize = `${size}px`;
  }

  /**
   * Update statistics
   */
  updateStats(stats: Partial<DebugStats>): void {
    Object.assign(this.stats, stats);
    this.render();
  }

  /**
   * Render statistics panel
   */
  private render(): void {
    if (!this.enabled) return;

    const lines: string[] = [
      `═══ PoseV Debug ═══`,
      ``,
      `State: ${this.stats.state}`,
      `Progress: ${(this.stats.progress * 100).toFixed(1)}%`,
      `Time: ${this.stats.currentTime.toFixed(0)}ms / ${this.stats.duration.toFixed(0)}ms`,
      `Speed: ${this.stats.playbackSpeed.toFixed(2)}x`,
      ``,
      `FPS: ${this.stats.fps.toFixed(1)}`,
      `Frame: ${this.stats.frameTime.toFixed(2)}ms`,
      `CPU: ${this.stats.cpuTime.toFixed(2)}ms`,
      `Interp: ${this.stats.interpolationTime.toFixed(2)}ms`,
      `Events: ${this.stats.eventTime.toFixed(2)}ms`,
      `Dropped: ${this.stats.droppedFrames}`,
    ];

    if (this.stats.bonesRendered !== undefined) {
      lines.push('');
      lines.push(`Bones: ${this.stats.bonesRendered}`);
      lines.push(`Joints: ${this.stats.jointsRendered}`);
      if (this.stats.poolSize) {
        lines.push(`Pools: ${this.stats.poolSize.bones}/${this.stats.poolSize.joints}`);
      }
    }

    this.statsPanel.textContent = lines.join('\n');
  }

  /**
   * Dispose resources
   */
  dispose(): void {
    this.container.remove();
  }
}
