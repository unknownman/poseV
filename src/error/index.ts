/**
 * Error Catalog and Error Handler
 *
 * Centralized error definitions with codes, categories, and messages
 * Format: P-XYYY where X = category (1=Loader, 2=Biomech, 3=Renderer, 4=Plugin, 5=Core)
 */

/**
 * Error categories and their code ranges
 */
export enum ErrorCategory {
  LOADER = 1000,      // P-1xxx: Asset loading, parsing
  BIOMECH = 2000,     // P-2xxx: Biomechanical validation
  RENDERER = 3000,    // P-3xxx: Rendering and canvas
  PLUGIN = 4000,      // P-4xxx: Plugin management
  CORE = 5000,        // P-5xxx: Core engine
  STATE_MACHINE = 6000, // P-6xxx: State machine violations
}

/**
 * Complete error catalog with codes and descriptions
 */
export const ERROR_CATALOG = {
  // LOADER ERRORS (1000-1999)
  'P-1001': {
    category: 'Loader',
    message: 'Failed to parse JSON',
    severity: 'error',
    retryable: true,
    suggestion: 'Verify JSON syntax and schema compliance',
  },
  'P-1002': {
    category: 'Loader',
    message: 'Asset fetch timeout',
    severity: 'error',
    retryable: true,
    suggestion: 'Check network connection and asset URL',
  },
  'P-1003': {
    category: 'Loader',
    message: 'Invalid asset ID',
    severity: 'error',
    retryable: false,
    suggestion: 'Asset ID does not match preloaded assets',
  },
  'P-1004': {
    category: 'Loader',
    message: 'Asset size exceeds limit',
    severity: 'error',
    retryable: false,
    suggestion: 'Asset exceeds maximum allowed size (5MB)',
  },
  'P-1005': {
    category: 'Loader',
    message: 'Schema version mismatch',
    severity: 'warning',
    retryable: false,
    suggestion: 'Movement JSON schema version differs from SDK version',
  },
  'P-1006': {
    category: 'Loader',
    message: 'Unsupported rig ID',
    severity: 'error',
    retryable: false,
    suggestion: 'Rig ID not found in loaded rigs',
  },

  // BIOMECH ERRORS (2000-2999)
  'P-2001': {
    category: 'Biomech',
    message: 'Missing joint in keyframe',
    severity: 'warning',
    retryable: false,
    suggestion: 'Keyframe missing joint required by rig definition',
  },
  'P-2002': {
    category: 'Biomech',
    message: 'Bone length variance exceeds threshold',
    severity: 'warning',
    retryable: false,
    suggestion: 'Bone length variance >15%, possible data corruption',
  },
  'P-2003': {
    category: 'Biomech',
    message: 'Invalid joint coordinates',
    severity: 'warning',
    retryable: false,
    suggestion: 'Joint coordinates contain NaN or Infinity',
  },
  'P-2004': {
    category: 'Biomech',
    message: 'Joint angle constraint violated',
    severity: 'warning',
    retryable: false,
    suggestion: 'Joint angle exceeds anatomical constraint limits',
  },
  'P-2005': {
    category: 'Biomech',
    message: 'Invalid movement duration',
    severity: 'error',
    retryable: false,
    suggestion: 'Movement duration must be > 0 and <= 3600000ms',
  },
  'P-2006': {
    category: 'Biomech',
    message: 'Keyframe count exceeds limit',
    severity: 'error',
    retryable: false,
    suggestion: 'Maximum 10,000 keyframes per movement',
  },

  // RENDERER ERRORS (3000-3999)
  'P-3001': {
    category: 'Renderer',
    message: 'Canvas context unavailable',
    severity: 'error',
    retryable: true,
    suggestion: 'Ensure canvas element exists and WebGL/2D context available',
  },
  'P-3002': {
    category: 'Renderer',
    message: 'Canvas context lost',
    severity: 'error',
    retryable: true,
    suggestion: 'WebGL context lost, may recover or require re-initialization',
  },
  'P-3003': {
    category: 'Renderer',
    message: 'Unsupported renderer type',
    severity: 'error',
    retryable: false,
    suggestion: 'Renderer type must be "canvas2d" or "webgl"',
  },
  'P-3004': {
    category: 'Renderer',
    message: 'Render dimensions invalid',
    severity: 'error',
    retryable: false,
    suggestion: 'Canvas dimensions must be > 0',
  },

  // PLUGIN ERRORS (4000-4999)
  'P-4001': {
    category: 'Plugin',
    message: 'Plugin installation failed',
    severity: 'error',
    retryable: true,
    suggestion: 'Check plugin compatibility and dependencies',
  },
  'P-4002': {
    category: 'Plugin',
    message: 'Plugin ID conflict',
    severity: 'error',
    retryable: false,
    suggestion: 'Plugin with this ID already installed',
  },
  'P-4003': {
    category: 'Plugin',
    message: 'Plugin not found',
    severity: 'error',
    retryable: false,
    suggestion: 'Plugin has not been installed',
  },
  'P-4004': {
    category: 'Plugin',
    message: 'Plugin dependency missing',
    severity: 'error',
    retryable: false,
    suggestion: 'Plugin requires another plugin to be installed first',
  },

  // CORE ERRORS (5000-5999)
  'P-5001': {
    category: 'Core',
    message: 'No timeline loaded',
    severity: 'error',
    retryable: false,
    suggestion: 'Load a movement before calling play()',
  },
  'P-5002': {
    category: 'Core',
    message: 'Engine disposed',
    severity: 'error',
    retryable: false,
    suggestion: 'Cannot call methods on disposed engine',
  },
  'P-5003': {
    category: 'Core',
    message: 'Memory limit exceeded',
    severity: 'error',
    retryable: false,
    suggestion: 'Engine memory usage exceeded budget',
  },
  'P-5004': {
    category: 'Core',
    message: 'Performance budget exceeded',
    severity: 'warning',
    retryable: false,
    suggestion: 'Frame rendering exceeded budget',
  },

  // STATE MACHINE ERRORS (6000-6999)
  'P-6001': {
    category: 'State Machine',
    message: 'Invalid state transition',
    severity: 'error',
    retryable: false,
    suggestion: 'Transition not allowed from current state',
  },
  'P-6002': {
    category: 'State Machine',
    message: 'Transition already in progress',
    severity: 'error',
    retryable: false,
    suggestion: 'Wait for current transition to complete',
  },
  'P-6003': {
    category: 'State Machine',
    message: 'State guard validation failed',
    severity: 'error',
    retryable: true,
    suggestion: 'Preconditions for transition not met',
  },
} as const;

/**
 * PoseV Error class
 */
export class PoseVError extends Error {
  public readonly code: string;
  public readonly category: string;
  public readonly severity: 'error' | 'warning';
  public readonly retryable: boolean;
  public readonly suggestion: string;
  public readonly timestamp: number;

  constructor(
    code: string,
    message?: string,
    public readonly details?: Record<string, unknown>
  ) {
    const catalogEntry = ERROR_CATALOG[code as keyof typeof ERROR_CATALOG];

    const finalMessage = message || catalogEntry?.message || 'Unknown error';
    super(`[${code}] ${finalMessage}`);

    this.code = code;
    this.category = catalogEntry?.category || 'Unknown';
    this.severity = catalogEntry?.severity || 'error';
    this.retryable = catalogEntry?.retryable ?? false;
    this.suggestion = catalogEntry?.suggestion || 'Check documentation';
    this.timestamp = Date.now();
    this.name = 'PoseVError';

    // Maintain proper prototype chain
    Object.setPrototypeOf(this, PoseVError.prototype);
  }

  /**
   * Get human-readable error report
   */
  getReport(): string {
    return `
PoseV Error Report
==================
Code:      ${this.code}
Category:  ${this.category}
Severity:  ${this.severity}
Retryable: ${this.retryable}
Message:   ${this.message}
Suggestion: ${this.suggestion}
Timestamp: ${new Date(this.timestamp).toISOString()}
${this.details ? `\nDetails:\n${JSON.stringify(this.details, null, 2)}` : ''}
    `.trim();
  }

  /**
   * Serialize error for logging
   */
  toJSON(): Record<string, unknown> {
    return {
      code: this.code,
      category: this.category,
      message: this.message,
      severity: this.severity,
      retryable: this.retryable,
      suggestion: this.suggestion,
      timestamp: this.timestamp,
      details: this.details,
    };
  }
}

/**
 * Error handler with metrics
 */
export class ErrorHandler {
  private errorCounts = new Map<string, number>();
  private lastErrors: PoseVError[] = [];
  private readonly maxHistory = 100;

  /**
   * Handle and log error
   */
  handle(error: PoseVError | Error): PoseVError {
    const poseError =
      error instanceof PoseVError
        ? error
        : new PoseVError('P-5001', error.message, { originalError: error.toString() });

    // Track error
    const count = this.errorCounts.get(poseError.code) || 0;
    this.errorCounts.set(poseError.code, count + 1);

    // Maintain history
    this.lastErrors.push(poseError);
    if (this.lastErrors.length > this.maxHistory) {
      this.lastErrors.shift();
    }

    // Log to console in development
    if (process.env.NODE_ENV !== 'production') {
      console.error(poseError.getReport());
    }

    return poseError;
  }

  /**
   * Get error statistics
   */
  getStats(): Record<string, number> {
    return Object.fromEntries(this.errorCounts);
  }

  /**
   * Get error history
   */
  getHistory(): PoseVError[] {
    return [...this.lastErrors];
  }

  /**
   * Clear error history
   */
  clear(): void {
    this.errorCounts.clear();
    this.lastErrors = [];
  }
}
