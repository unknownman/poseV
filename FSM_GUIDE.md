# PoseV Engine Finite State Machine (FSM)

## Overview

The PoseV Engine uses a **strict Finite State Machine** to prevent race conditions and ensure valid state sequences. All state transitions must follow predefined rules, with optional guard validation, lifecycle hooks, and error recovery mechanisms.

---

## State Definitions

### Seven Core States

| State | Purpose | Can Transition To |
| --- | --- | --- |
| **IDLE** | Initial state, ready for operations | LOADING, ERROR, DISPOSED |
| **LOADING** | Fetching/validating assets | READY, ERROR, DISPOSED |
| **READY** | Assets loaded, ready to play | PLAYING, LOADING, ERROR, DISPOSED |
| **PLAYING** | Animation loop active | PAUSED, READY, ERROR, DISPOSED |
| **PAUSED** | Animation frozen at current frame | PLAYING, READY, ERROR, DISPOSED |
| **ERROR** | Critical failure occurred | IDLE, DISPOSED |
| **DISPOSED** | Instance destroyed (terminal state) | *(none)* |

### State Diagram

```
IDLE
├─ → LOADING
│  ├─ → READY
│  │  ├─ → PLAYING
│  │  │  ├─ → PAUSED
│  │  │  │  ├─ → PLAYING
│  │  │  │  └─ → READY
│  │  │  └─ → READY (stop)
│  │  └─ → LOADING (reload)
│  ├─ → ERROR
│  └─ → DISPOSED
├─ → ERROR
│  ├─ → IDLE (recovery)
│  └─ → DISPOSED
└─ → DISPOSED
```

---

## Transition Table

### Valid Transitions

```typescript
const VALID_TRANSITIONS: Record<EngineState, EngineState[]> = {
  IDLE: [LOADING, ERROR, DISPOSED],
  LOADING: [READY, ERROR, DISPOSED],
  READY: [PLAYING, LOADING, ERROR, DISPOSED],
  PLAYING: [PAUSED, READY, ERROR, DISPOSED],
  PAUSED: [PLAYING, READY, ERROR, DISPOSED],
  ERROR: [IDLE, DISPOSED],
  DISPOSED: [],  // Terminal state
};
```

### Invalid Transitions (Prevented)

| From → To | Reason |
| --- | --- |
| IDLE → READY | Must load first |
| IDLE → PLAYING | Must load then be ready |
| LOADING → IDLE | Can't go back |
| READY → IDLE | Must error first |
| PLAYING → IDLE | Must pause/stop first |
| PAUSED → IDLE | Must ready first |
| ERROR → PLAYING | Must recover to IDLE first |
| DISPOSED → * | Terminal state |

---

## Core API

### State Queries

```typescript
// Get current state
const state = fsm.getState();  // EngineState

// Check state conditions
fsm.isDisposed();                // boolean - Terminal state?
fsm.isInError();                 // boolean - Error state?
fsm.isOperational();             // boolean - Can accept operations?
fsm.isReadyForPlayback();        // boolean - Ready to play?
fsm.isTransitioning();           // boolean - Mid-transition?
```

### Transition Control

```typescript
// Attempt transition with guards and hooks (async)
await fsm.transitionTo(EngineState.PLAYING, 'user-play-clicked');

// Immediate transition (sync, no guards/hooks)
fsm.transitionToSync(EngineState.IDLE, 'reset');

// Check if transition is valid
fsm.canTransitionTo(EngineState.READY);  // boolean

// Get available next states
const nextStates = fsm.getValidNextStates();  // EngineState[]
```

### Error Handling

```typescript
// Trigger error state with recovery
await fsm.handleError(new Error('Asset load failed'), 'asset-manager');

// Attempt recovery from error
const recovered = await fsm.recover();  // boolean

// Get last error
const error = fsm.getLastError();  // Error | null
```

### Event Subscription

```typescript
// Subscribe to all state changes
const unsubscribe = fsm.onStateChange((event: StateChangeEvent) => {
  console.log(`${event.previousState} → ${event.currentState}`);
  console.log(`Reason: ${event.reason}`);
  console.log(`Timestamp: ${event.timestamp}`);
});

// Unsubscribe
unsubscribe();
```

### Debug & History

```typescript
// Get transition history (last 100 transitions)
const all = fsm.getTransitionHistory();
const recent = fsm.getTransitionHistory(10);

// Each transition includes metadata
transitions.forEach((t: StateTransition) => {
  console.log(`${t.from} → ${t.to} at ${new Date(t.timestamp)}`);
  console.log(`Reason: ${t.reason}`);
});
```

---

## Guard Functions

Guards are pre-transition validators that can prevent invalid transitions based on runtime conditions.

### Registering a Guard

```typescript
fsm.registerGuard(
  EngineState.LOADING,
  EngineState.READY,
  async (fromState, toState) => {
    // Validation logic
    const assetsReady = await checkAssets();
    return assetsReady;  // true = proceed, false = block
  }
);
```

### Guard Examples

**Example 1: Validate assets are loaded**
```typescript
fsm.registerGuard(
  EngineState.LOADING,
  EngineState.READY,
  async (from, to) => {
    const movement = await getLoadedMovement();
    const rig = await getLoadedRig();
    return movement !== null && rig !== null;
  }
);
```

**Example 2: Prevent play without permission**
```typescript
fsm.registerGuard(
  EngineState.READY,
  EngineState.PLAYING,
  async (from, to) => {
    const userAllowed = await checkUserPermissions();
    return userAllowed;
  }
);
```

**Example 3: Sync guard (no async)**
```typescript
fsm.registerGuard(
  EngineState.PAUSED,
  EngineState.PLAYING,
  (from, to) => {
    // Simple synchronous check
    return hasCurrentMovement();
  }
);
```

### Guard Behavior

- **Returns true**: Transition proceeds
- **Returns false**: Transition blocked, error thrown
- **Throws error**: Error message propagated to caller
- **Async support**: Guards can be async functions

---

## Lifecycle Hooks

Hooks execute at state entry/exit, allowing cleanup and setup logic.

### Registering Hooks

```typescript
// On exit from PLAYING
fsm.registerOnExit(EngineState.PLAYING, async (nextState) => {
  console.log(`Leaving PLAYING, going to ${nextState}`);
  await stopAnimation();
  await savePlaybackState();
});

// On enter to PLAYING
fsm.registerOnEnter(EngineState.PLAYING, async (fromState) => {
  console.log(`Entered PLAYING from ${fromState}`);
  await startAnimation();
  await resumeMetrics();
});
```

### Hook Examples

**Example 1: Cleanup on disposal**
```typescript
fsm.registerOnExit(EngineState.DISPOSED, async (nextState) => {
  await cancelAnimationFrame();
  await clearAssets();
  await unsubscribeAllListeners();
});
```

**Example 2: Validate on ready**
```typescript
fsm.registerOnEnter(EngineState.READY, async (fromState) => {
  const movement = getLoadedMovement();
  const rig = getLoadedRig();
  
  if (!movement || !rig) {
    throw new Error('Missing movement or rig');
  }
});
```

---

## Error Recovery

### Automatic Recovery

```typescript
// Register recovery handler
fsm.setErrorRecoveryHandler((error: Error, fromState: EngineState) => {
  if (error.message.includes('network')) {
    return EngineState.IDLE;  // Retry from idle
  }
  if (error.message.includes('parse')) {
    return null;  // Can't recover, stay in error
  }
  return EngineState.IDLE;  // Default recovery
});

// Trigger error
await fsm.handleError(new Error('Network timeout'), 'asset-loader');

// Attempt recovery
const recovered = await fsm.recover();
if (recovered) {
  console.log(`Recovered to ${fsm.getState()}`);
}
```

### Recovery Strategies

**Network Error Recovery**
```typescript
fsm.setErrorRecoveryHandler((error, from) => {
  if (error.message.includes('timeout') || error.message.includes('network')) {
    return EngineState.IDLE;  // Can retry from idle
  }
  return null;  // Unrecoverable
});
```

**Validation Error Recovery**
```typescript
fsm.setErrorRecoveryHandler((error, from) => {
  if (error.message.includes('validation')) {
    return EngineState.READY;  // Already have data, just try again
  }
  return EngineState.IDLE;  // Default
});
```

**Resource Exhaustion Recovery**
```typescript
fsm.setErrorRecoveryHandler((error, from) => {
  if (error.message.includes('memory')) {
    // Unload assets and try again
    clearCache();
    return EngineState.IDLE;
  }
  return null;
});
```

---

## Event Types

### StateChangeEvent

```typescript
interface StateChangeEvent {
  previousState: EngineState;      // Where we came from
  currentState: EngineState;       // Where we are now
  timestamp: number;                // When transition occurred
  reason?: string;                  // Why transition happened
}
```

### StateTransition

```typescript
interface StateTransition {
  from: EngineState;               // Source state
  to: EngineState;                 // Target state
  timestamp: number;                // When transition occurred
  reason?: string;                  // Optional context
}
```

### Listener Type

```typescript
type StateChangeListener = (event: StateChangeEvent) => void;
```

---

## Common Workflows

### Loading a Movement

```typescript
// IDLE → LOADING
await fsm.transitionTo(EngineState.LOADING, 'user-load');
try {
  await loadAssets();
  // LOADING → READY
  await fsm.transitionTo(EngineState.READY, 'assets-loaded');
} catch (error) {
  // LOADING → ERROR
  await fsm.handleError(error, 'asset-load-failed');
}
```

### Playing an Animation

```typescript
// READY → PLAYING
await fsm.transitionTo(EngineState.PLAYING, 'user-play');
while (fsm.getState() === EngineState.PLAYING) {
  await updateFrame();
}

// PLAYING → PAUSED (pause button)
if (fsm.canTransitionTo(EngineState.PAUSED)) {
  await fsm.transitionTo(EngineState.PAUSED, 'user-pause');
}

// PAUSED → PLAYING (resume button)
if (fsm.canTransitionTo(EngineState.PLAYING)) {
  await fsm.transitionTo(EngineState.PLAYING, 'user-resume');
}
```

### Handling Errors

```typescript
fsm.onStateChange((event) => {
  if (event.currentState === EngineState.ERROR) {
    const error = fsm.getLastError();
    
    // Try to recover
    const recovered = await fsm.recover();
    if (recovered) {
      console.log(`Recovered: ${fsm.getState()}`);
    } else {
      // Show error UI
      showErrorDialog(error);
    }
  }
});
```

### Cleanup on Dispose

```typescript
async function shutdown() {
  // Stop current playback
  if (fsm.getState() === EngineState.PLAYING) {
    await fsm.transitionTo(EngineState.PAUSED, 'shutdown');
  }
  
  // Return to ready
  if (!fsm.isDisposed()) {
    await fsm.transitionTo(EngineState.READY, 'pre-dispose');
  }
  
  // Final cleanup
  await fsm.transitionTo(EngineState.DISPOSED, 'shutdown-complete');
}
```

---

## Implementation Details

### Transition Atomicity

Transitions are atomic (all-or-nothing):
1. Validate transition is legal
2. Run guards (can be async)
3. Run exit hooks (can be async)
4. Update state (sync)
5. Run enter hooks (can be async)
6. Notify listeners (sync)

If any step fails, error is thrown and state remains unchanged.

### Concurrent Transition Prevention

Only one transition can occur at a time. Attempting concurrent transitions throws:

```typescript
// This will throw "Transition already in progress"
const p1 = fsm.transitionTo(EngineState.PLAYING);
const p2 = fsm.transitionTo(EngineState.PAUSED);  // Error!

// Correct: await first transition
await p1;
await p2;
```

### History Tracking

Last 100 transitions are kept for debugging:

```typescript
const history = fsm.getTransitionHistory();
console.table(history);
// Output:
// | from   | to      | timestamp         | reason           |
// | IDLE   | LOADING | 1700000000000     | user-load        |
// | LOADING| READY   | 1700000001000     | assets-loaded    |
// | READY  | PLAYING | 1700000002000     | user-play        |
```

---

## Testing the FSM

### Unit Test Example

```typescript
import { StateMachine } from 'posev';
import { EngineState } from 'posev';

describe('StateMachine', () => {
  let fsm: StateMachine;

  beforeEach(() => {
    fsm = new StateMachine();
  });

  test('IDLE → LOADING is valid', async () => {
    expect(fsm.canTransitionTo(EngineState.LOADING)).toBe(true);
    await fsm.transitionTo(EngineState.LOADING);
    expect(fsm.getState()).toBe(EngineState.LOADING);
  });

  test('IDLE → PLAYING is invalid', () => {
    expect(fsm.canTransitionTo(EngineState.PLAYING)).toBe(false);
    expect(() => fsm.transitionToSync(EngineState.PLAYING)).toThrow();
  });

  test('Guard can block transition', async () => {
    fsm.registerGuard(
      EngineState.LOADING,
      EngineState.READY,
      () => false  // Always fail
    );

    await fsm.transitionTo(EngineState.LOADING);
    expect(fsm.canTransitionTo(EngineState.READY)).toBe(true);
    
    // Transition should fail due to guard
    await expect(fsm.transitionTo(EngineState.READY)).rejects.toThrow();
    expect(fsm.getState()).toBe(EngineState.LOADING);
  });

  test('Error recovery works', async () => {
    fsm.setErrorRecoveryHandler(() => EngineState.IDLE);

    await fsm.transitionTo(EngineState.LOADING);
    await fsm.handleError(new Error('Test error'));
    expect(fsm.isInError()).toBe(true);

    const recovered = await fsm.recover();
    expect(recovered).toBe(true);
    expect(fsm.getState()).toBe(EngineState.IDLE);
  });

  test('Listeners are notified', async () => {
    const events: StateChangeEvent[] = [];
    fsm.onStateChange((event) => events.push(event));

    await fsm.transitionTo(EngineState.LOADING);
    await fsm.transitionTo(EngineState.READY);

    expect(events).toHaveLength(2);
    expect(events[0].previousState).toBe(EngineState.IDLE);
    expect(events[0].currentState).toBe(EngineState.LOADING);
  });
});
```

---

## Best Practices

1. **Always check state before operations**
   ```typescript
   if (fsm.isReadyForPlayback()) {
     await play();
   }
   ```

2. **Handle errors with recovery**
   ```typescript
   try {
     await fsm.transitionTo(nextState);
   } catch (error) {
     await fsm.handleError(error);
   }
   ```

3. **Use transitions with reasons for debugging**
   ```typescript
   await fsm.transitionTo(EngineState.PLAYING, 'user-clicked-play-button');
   ```

4. **Subscribe to state changes for UI updates**
   ```typescript
   fsm.onStateChange((event) => {
     updateUI(event.currentState);
   });
   ```

5. **Always dispose when done**
   ```typescript
   await fsm.transitionTo(EngineState.DISPOSED);
   ```

---

## Integration with PoseVCore

The FSM is used internally by PoseVCore to prevent invalid API calls:

```typescript
const pose = new PoseVCore();

// Automatically manages FSM transitions
await pose.load('squat');        // IDLE → LOADING → READY
await pose.play();                // READY → PLAYING
await pose.pause();               // PLAYING → PAUSED
await pose.play();                // PAUSED → PLAYING
pose.stop();                       // PLAYING → READY
await pose.dispose();              // → DISPOSED

// Can't do this (will throw)
// await pose.play();  // Error: DISPOSED
```

---

## Summary

The FSM enforces:
- ✅ Valid state sequences only
- ✅ No concurrent transitions
- ✅ Guard validation before transitions
- ✅ Lifecycle hooks at state boundaries
- ✅ Error recovery mechanisms
- ✅ Transition history for debugging
- ✅ Type-safe event notifications
