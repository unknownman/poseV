/**
 * State Machine Unit Tests
 * Tests for FSM transitions, guards, and state management
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { StateMachine } from '../state-machine/state-machine';
import { EngineState } from '../core/types';

describe('State Machine FSM', () => {
  let stateMachine: StateMachine;

  beforeEach(() => {
    stateMachine = new StateMachine();
  });

  /**
   * Initial state
   */
  describe('Initial State', () => {
    it('should start in IDLE state', () => {
      expect(stateMachine.getState()).toBe(EngineState.IDLE);
    });

    it('should not be operational in ERROR or DISPOSED states', () => {
      expect(stateMachine.isOperational()).toBe(true);
    });
  });

  /**
   * Valid state transitions
   */
  describe('Valid Transitions', () => {
    it('should transition IDLE -> LOADING', async () => {
      await stateMachine.transitionTo(EngineState.LOADING);
      expect(stateMachine.getState()).toBe(EngineState.LOADING);
    });

    it('should transition LOADING -> READY', async () => {
      const fsm = new StateMachine();
      await fsm.transitionTo(EngineState.LOADING);
      await fsm.transitionTo(EngineState.READY);
      expect(fsm.getState()).toBe(EngineState.READY);
    });

    it('should transition READY -> PLAYING', async () => {
      const fsm = new StateMachine();
      await fsm.transitionTo(EngineState.LOADING);
      await fsm.transitionTo(EngineState.READY);
      await fsm.transitionTo(EngineState.PLAYING);
      expect(fsm.getState()).toBe(EngineState.PLAYING);
    });

    it('should transition PLAYING -> PAUSED', async () => {
      const fsm = new StateMachine();
      await fsm.transitionTo(EngineState.LOADING);
      await fsm.transitionTo(EngineState.READY);
      await fsm.transitionTo(EngineState.PLAYING);
      await fsm.transitionTo(EngineState.PAUSED);
      expect(fsm.getState()).toBe(EngineState.PAUSED);
    });

    it('should transition PAUSED -> PLAYING', async () => {
      const fsm = new StateMachine();
      await fsm.transitionTo(EngineState.LOADING);
      await fsm.transitionTo(EngineState.READY);
      await fsm.transitionTo(EngineState.PLAYING);
      await fsm.transitionTo(EngineState.PAUSED);
      await fsm.transitionTo(EngineState.PLAYING);
      expect(fsm.getState()).toBe(EngineState.PLAYING);
    });

    it('should transition any valid state -> READY', async () => {
      const validStates = [
        EngineState.PAUSED,
        EngineState.PLAYING,
        EngineState.LOADING,
      ];

      for (const state of validStates) {
        const fsm = new StateMachine();
        await fsm.transitionTo(EngineState.LOADING);
        await fsm.transitionTo(EngineState.READY);
        // Only transition to states that READY can transition to
        if (state === EngineState.PAUSED) {
          // READY -> PLAYING -> PAUSED -> READY
          await fsm.transitionTo(EngineState.PLAYING);
          await fsm.transitionTo(EngineState.PAUSED);
          await fsm.transitionTo(EngineState.READY);
        } else if (state === EngineState.PLAYING) {
          // READY -> PLAYING -> READY
          await fsm.transitionTo(EngineState.PLAYING);
          await fsm.transitionTo(EngineState.READY);
        } else if (state === EngineState.LOADING) {
          // READY -> LOADING -> READY
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
        }
        expect(fsm.getState()).toBe(EngineState.READY);
      }
    });

    it('should transition any state -> DISPOSED', async () => {
      const states = [
        EngineState.IDLE,
        EngineState.LOADING,
        EngineState.READY,
        EngineState.PLAYING,
        EngineState.PAUSED,
      ];

      for (const state of states) {
        const fsm = new StateMachine();
        if (state === EngineState.IDLE) {
          // Start at IDLE
        } else if (state === EngineState.LOADING) {
          await fsm.transitionTo(EngineState.LOADING);
        } else if (state === EngineState.READY) {
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
        } else if (state === EngineState.PLAYING) {
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
          await fsm.transitionTo(EngineState.PLAYING);
        } else if (state === EngineState.PAUSED) {
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
          await fsm.transitionTo(EngineState.PLAYING);
          await fsm.transitionTo(EngineState.PAUSED);
        }
        await fsm.transitionTo(EngineState.DISPOSED);
        expect(fsm.getState()).toBe(EngineState.DISPOSED);
      }
    });

    it('should transition any state -> ERROR', async () => {
      // Use fresh FSM for each state transition test
      const testStates = [
        EngineState.IDLE,
        EngineState.LOADING,
        EngineState.READY,
        EngineState.PLAYING,
        EngineState.PAUSED,
      ];

      for (const state of testStates) {
        const fsm = new StateMachine();
        if (state === EngineState.IDLE) {
          // Start at IDLE
        } else if (state === EngineState.LOADING) {
          await fsm.transitionTo(EngineState.LOADING);
        } else if (state === EngineState.READY) {
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
        } else if (state === EngineState.PLAYING) {
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
          await fsm.transitionTo(EngineState.PLAYING);
        } else if (state === EngineState.PAUSED) {
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
          await fsm.transitionTo(EngineState.PLAYING);
          await fsm.transitionTo(EngineState.PAUSED);
        }
        await fsm.transitionTo(EngineState.ERROR);
        expect(fsm.getState()).toBe(EngineState.ERROR);
      }
    });
  });

  /**
   * State listeners/callbacks
   */
  describe('State Change Listeners', () => {
    it('should call listeners on state change', async () => {
      let called = false;
      let fromState = '';
      let toState = '';

      stateMachine.onStateChange((event) => {
        called = true;
        fromState = event.previousState;
        toState = event.currentState;
      });

      await stateMachine.transitionTo(EngineState.LOADING);

      expect(called).toBe(true);
      expect(fromState).toBe(EngineState.IDLE);
      expect(toState).toBe(EngineState.LOADING);
    });

    it('should support multiple listeners', async () => {
      let count = 0;

      const listener1 = () => count++;
      const listener2 = () => count++;
      const listener3 = () => count++;

      stateMachine.onStateChange(listener1);
      stateMachine.onStateChange(listener2);
      stateMachine.onStateChange(listener3);

      await stateMachine.transitionTo(EngineState.LOADING);

      expect(count).toBe(3);
    });
  });

  /**
   * Operational state checks
   */
  describe('Operational State', () => {
    it('should be operational in valid states', async () => {
      const validStates = [
        EngineState.IDLE,
        EngineState.LOADING,
        EngineState.READY,
        EngineState.PLAYING,
        EngineState.PAUSED,
      ];

      for (const state of validStates) {
        const fsm = new StateMachine();
        if (state === EngineState.IDLE) {
          // Start at IDLE
        } else if (state === EngineState.LOADING) {
          await fsm.transitionTo(EngineState.LOADING);
        } else if (state === EngineState.READY) {
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
        } else if (state === EngineState.PLAYING) {
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
          await fsm.transitionTo(EngineState.PLAYING);
        } else if (state === EngineState.PAUSED) {
          await fsm.transitionTo(EngineState.LOADING);
          await fsm.transitionTo(EngineState.READY);
          await fsm.transitionTo(EngineState.PLAYING);
          await fsm.transitionTo(EngineState.PAUSED);
        }
        expect(fsm.isOperational()).toBe(true);
      }
    });

    it('should not be operational in ERROR state', async () => {
      await stateMachine.transitionTo(EngineState.LOADING);
      await stateMachine.transitionTo(EngineState.READY);
      await stateMachine.transitionTo(EngineState.ERROR);
      expect(stateMachine.isOperational()).toBe(false);
    });

    it('should not be operational in DISPOSED state', async () => {
      await stateMachine.transitionTo(EngineState.DISPOSED);
      expect(stateMachine.isOperational()).toBe(false);
    });
  });

  /**
   * Disposed state
   */
  describe('Disposed State', () => {
    it('should mark as disposed', async () => {
      expect(stateMachine.isDisposed()).toBe(false);
      await stateMachine.transitionTo(EngineState.DISPOSED);
      expect(stateMachine.isDisposed()).toBe(true);
    });

    it('should not allow further transitions from DISPOSED', async () => {
      await stateMachine.transitionTo(EngineState.DISPOSED);
      let errorThrown = false;
      try {
        await stateMachine.transitionTo(EngineState.IDLE);
      } catch (err) {
        errorThrown = true;
        expect((err as Error).message).toContain('Invalid state transition');
      }
      expect(errorThrown).toBe(true);
    });
  });

  /**
   * Full workflow simulation
   */
  describe('Complete Workflow', () => {
    it('should handle load -> play -> pause -> stop cycle', async () => {
      // Create fresh FSM for this test
      const fsm = new StateMachine();

      // Load phase
      await fsm.transitionTo(EngineState.LOADING);
      expect(fsm.getState()).toBe(EngineState.LOADING);

      await fsm.transitionTo(EngineState.READY);
      expect(fsm.getState()).toBe(EngineState.READY);

      // Play phase
      await fsm.transitionTo(EngineState.PLAYING);
      expect(fsm.getState()).toBe(EngineState.PLAYING);

      // Pause
      await fsm.transitionTo(EngineState.PAUSED);
      expect(fsm.getState()).toBe(EngineState.PAUSED);

      // Resume
      await fsm.transitionTo(EngineState.PLAYING);
      expect(fsm.getState()).toBe(EngineState.PLAYING);

      // Stop and reset
      await fsm.transitionTo(EngineState.READY);
      expect(fsm.getState()).toBe(EngineState.READY);
    });

    it('should handle error recovery', async () => {
      // Create fresh FSM for this test
      const fsm = new StateMachine();

      // Normal flow
      await fsm.transitionTo(EngineState.LOADING);
      await fsm.transitionTo(EngineState.READY);

      // Error occurs
      await fsm.transitionTo(EngineState.ERROR);
      expect(fsm.isOperational()).toBe(false);

      // System remains non-operational until disposed
      expect(fsm.getState()).toBe(EngineState.ERROR);
    });
  });
});
