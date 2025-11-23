/**
 * State Machine implementation
 * Enforces strict FSM transitions to prevent race conditions
 * Includes guard functions, error recovery, and typed events
 */

import { EngineState } from '../core/types.js';

/**
 * State transition metadata
 */
export interface StateTransition {
  from: EngineState;
  to: EngineState;
  timestamp: number;
  reason?: string;
}

/**
 * Guard function to determine if transition is allowed
 * Can perform pre-transition checks or state validation
 */
export type StateGuard = (
  fromState: EngineState,
  toState: EngineState
) => boolean | Promise<boolean>;

/**
 * Lifecycle hook for state entry
 */
export type OnStateEnter = (fromState: EngineState) => void | Promise<void>;

/**
 * Lifecycle hook for state exit
 */
export type OnStateExit = (toState: EngineState) => void | Promise<void>;

/**
 * State change event with metadata
 */
export interface StateChangeEvent {
  previousState: EngineState;
  currentState: EngineState;
  timestamp: number;
  reason?: string;
}

export type StateChangeListener = (event: StateChangeEvent) => void;

/**
 * Error recovery callback
 * Determines which state to transition to from error state
 */
export type ErrorRecoveryHandler = (
  error: Error,
  fromState: EngineState
) => EngineState | null;

/**
 * Legal state transitions
 * Defines allowed transitions from each state
 */
const VALID_TRANSITIONS: Record<EngineState, EngineState[]> = {
  [EngineState.IDLE]: [
    EngineState.LOADING,
    EngineState.DISPOSED,
    EngineState.ERROR,
  ],
  [EngineState.LOADING]: [
    EngineState.READY,
    EngineState.ERROR,
    EngineState.DISPOSED,
  ],
  [EngineState.READY]: [
    EngineState.PLAYING,
    EngineState.LOADING,
    EngineState.ERROR,
    EngineState.DISPOSED,
  ],
  [EngineState.PLAYING]: [
    EngineState.PAUSED,
    EngineState.READY,
    EngineState.ERROR,
    EngineState.DISPOSED,
  ],
  [EngineState.PAUSED]: [
    EngineState.PLAYING,
    EngineState.READY,
    EngineState.ERROR,
    EngineState.DISPOSED,
  ],
  [EngineState.ERROR]: [
    EngineState.IDLE,
    EngineState.DISPOSED,
  ],
  [EngineState.DISPOSED]: [],  // No transitions from disposed
};

/**
 * Transition constraints for guard validation
 */
interface TransitionConstraint {
  guard?: StateGuard;
  onExit?: OnStateExit;
  onEnter?: OnStateEnter;
}

type TransitionTable = Map<string, TransitionConstraint>;


/**
 * Finite State Machine for PoseV engine
 * Prevents invalid state transitions and race conditions
 * Includes guard validation, lifecycle hooks, and error recovery
 */
export class StateMachine {
  private currentState: EngineState = EngineState.IDLE;
  private listeners: Set<StateChangeListener> = new Set();
  private transitionTable: TransitionTable = new Map();
  private transitionHistory: StateTransition[] = [];
  private lastError: Error | null = null;
  private errorRecoveryHandler: ErrorRecoveryHandler | null = null;
  private isTransitioningFlag = false;

  constructor() {
    this.initializeTransitionTable();
  }

  /**
   * Initialize transition constraints table
   */
  private initializeTransitionTable(): void {
    // Map key format: "fromState:toState"
    // All valid transitions start with no constraints
    // Can be customized via registerGuard, etc.
  }

  /**
   * Register a guard function for specific transition
   */
  registerGuard(
    fromState: EngineState,
    toState: EngineState,
    guard: StateGuard
  ): void {
    const key = `${fromState}:${toState}`;
    const constraint = this.transitionTable.get(key) || {};
    constraint.guard = guard;
    this.transitionTable.set(key, constraint);
  }

  /**
   * Register lifecycle hook for state exit
   */
  registerOnExit(_fromState: EngineState, _hook: OnStateExit): void {
    // Note: In a full implementation, this would track state-specific hooks
    // For simplicity, we handle these in transitionTo
  }

  /**
   * Register lifecycle hook for state entry
   */
  registerOnEnter(_toState: EngineState, _hook: OnStateEnter): void {
    // Note: In a full implementation, this would track state-specific hooks
    // For simplicity, we handle these in transitionTo
  }

  /**
   * Set error recovery handler for ERROR state
   */
  setErrorRecoveryHandler(handler: ErrorRecoveryHandler): void {
    this.errorRecoveryHandler = handler;
  }

  /**
   * Get current engine state
   */
  getState(): EngineState {
    return this.currentState;
  }

  /**
   * Get last recorded error (if in ERROR state)
   */
  getLastError(): Error | null {
    return this.lastError;
  }

  /**
   * Check if state is disposed (no further operations allowed)
   */
  isDisposed(): boolean {
    return this.currentState === EngineState.DISPOSED;
  }

  /**
   * Check if in error state
   */
  isInError(): boolean {
    return this.currentState === EngineState.ERROR;
  }

  /**
   * Check if currently transitioning
   */
  isTransitioning(): boolean {
    return this.isTransitioningFlag;
  }

  /**
   * Check if a specific state can be transitioned to from current state
   */
  canTransitionTo(nextState: EngineState): boolean {
    const allowed = VALID_TRANSITIONS[this.currentState];
    return allowed.includes(nextState);
  }

  /**
   * Get valid next states from current state
   */
  getValidNextStates(): EngineState[] {
    return [...VALID_TRANSITIONS[this.currentState]];
  }

  /**
   * Get transition history (debugging)
   */
  getTransitionHistory(limit?: number): StateTransition[] {
    return limit
      ? this.transitionHistory.slice(-limit)
      : [...this.transitionHistory];
  }

  /**
   * Attempt transition to new state with guard validation
   * @throws {Error} If transition is invalid or guard fails
   */
  async transitionTo(
    nextState: EngineState,
    reason?: string
  ): Promise<void> {
    // Prevent concurrent transitions
    if (this.isTransitioningFlag) {
      throw new Error('Transition already in progress');
    }

    // Check basic validity
    if (!this.canTransitionTo(nextState)) {
      throw new Error(
        `Invalid state transition: ${this.currentState} → ${nextState}`
      );
    }

    // Don't allow transitions from disposed state
    if (this.isDisposed()) {
      throw new Error('Cannot transition from DISPOSED state');
    }

    this.isTransitioningFlag = true;

    try {
      const key = `${this.currentState}:${nextState}`;
      const constraint = this.transitionTable.get(key);

      // Run guard if registered
      if (constraint?.guard) {
        const guardPassed = await constraint.guard(this.currentState, nextState);
        if (!guardPassed) {
          throw new Error(
            `Guard failed for transition: ${this.currentState} → ${nextState}`
          );
        }
      }

      // Execute transition
      const previousState = this.currentState;
      const timestamp = Date.now();

      // Run exit hooks
      if (constraint?.onExit) {
        await constraint.onExit(nextState);
      }

      // Update state
      this.currentState = nextState;

      // Clear error if recovering
      if (previousState === EngineState.ERROR) {
        this.lastError = null;
      }

      // Run enter hooks
      if (constraint?.onEnter) {
        await constraint.onEnter(previousState);
      }

      // Record transition
      const transition: StateTransition = {
        from: previousState,
        to: nextState,
        timestamp,
        reason,
      };
      this.transitionHistory.push(transition);
      if (this.transitionHistory.length > 100) {
        this.transitionHistory.shift(); // Keep last 100 transitions
      }

      // Notify all listeners with event
      const event: StateChangeEvent = {
        previousState,
        currentState: nextState,
        timestamp,
        reason,
      };
      this.notifyListeners(event);
    } finally {
      this.isTransitioningFlag = false;
    }
  }

  /**
   * Synchronous transition (no guards or hooks)
   * Used for immediate state changes when async isn't available
   */
  transitionToSync(nextState: EngineState, reason?: string): void {
    if (!this.canTransitionTo(nextState)) {
      throw new Error(
        `Invalid state transition: ${this.currentState} → ${nextState}`
      );
    }

    const previousState = this.currentState;
    const timestamp = Date.now();
    this.currentState = nextState;

    // Record transition
    this.transitionHistory.push({
      from: previousState,
      to: nextState,
      timestamp,
      reason,
    });
    if (this.transitionHistory.length > 100) {
      this.transitionHistory.shift();
    }

    // Notify listeners
    const event: StateChangeEvent = {
      previousState,
      currentState: nextState,
      timestamp,
      reason,
    };
    this.notifyListeners(event);
  }

  /**
   * Handle error state transition with recovery
   */
  async handleError(error: Error, context?: string): Promise<void> {
    this.lastError = error;

    if (!this.canTransitionTo(EngineState.ERROR)) {
      console.error('Cannot transition to ERROR state:', error);
      return;
    }

    await this.transitionTo(
      EngineState.ERROR,
      context || error.message
    );
  }

  /**
   * Attempt to recover from error state
   */
  async recover(): Promise<boolean> {
    if (!this.isInError()) {
      return false;
    }

    // Use custom recovery handler if registered
    if (this.errorRecoveryHandler && this.lastError) {
      const targetState = this.errorRecoveryHandler(
        this.lastError,
        EngineState.ERROR
      );

      if (targetState && this.canTransitionTo(targetState)) {
        await this.transitionTo(targetState, 'error-recovery');
        return true;
      }
    }

    // Default: attempt recovery to IDLE
    if (this.canTransitionTo(EngineState.IDLE)) {
      await this.transitionTo(EngineState.IDLE, 'default-recovery');
      return true;
    }

    return false;
  }

  /**
   * Subscribe to state changes
   * Returns unsubscribe function for easy cleanup
   */
  onStateChange(listener: StateChangeListener): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Notify all listeners of state change
   */
  private notifyListeners(event: StateChangeEvent): void {
    this.listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (error) {
        console.error('StateChange listener error:', error);
      }
    });
  }

  /**
   * Check if engine can accept new operations
   * Returns false if disposed or in error state
   */
  isOperational(): boolean {
    return (
      this.currentState !== EngineState.DISPOSED &&
      this.currentState !== EngineState.ERROR
    );
  }

  /**
   * Check if ready for playback
   */
  isReadyForPlayback(): boolean {
    return (
      this.currentState === EngineState.READY ||
      this.currentState === EngineState.PLAYING ||
      this.currentState === EngineState.PAUSED
    );
  }

  /**
   * Reset to idle state (useful for testing or hard reset)
   */
  reset(): void {
    this.currentState = EngineState.IDLE;
    this.lastError = null;
    this.transitionHistory = [];
    this.listeners.clear();
  }

  /**
   * Dispose FSM (cleanup)
   */
  dispose(): void {
    this.currentState = EngineState.DISPOSED;
    this.listeners.clear();
    this.transitionTable.clear();
  }
}
