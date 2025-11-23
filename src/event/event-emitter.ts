/**
 * Event Bus / Event Emitter
 * Typed event system for all engine lifecycle events
 */

/**
 * All possible event types in PoseV
 */
export type EventType =
  | 'stateChange'
  | 'frameUpdate'
  | 'movementStart'
  | 'movementEnd'
  | 'movementLoop'
  | 'pluginInstalled'
  | 'pluginDestroyed'
  | 'error'
  | 'metrics'
  | 'assetLoaded'
  | 'assetFailed';

/**
 * Event payload mapping
 * Each event type maps to its payload structure
 */
export interface EventPayloadMap {
  stateChange: {
    fromState: string;
    toState: string;
  };
  frameUpdate: {
    currentTime: number;
    duration: number;
    progress: number;  // 0-1
  };
  movementStart: {
    movementId: string;
    duration: number;
  };
  movementEnd: {
    movementId: string;
  };
  movementLoop: {
    movementId: string;
    loopCount: number;
  };
  pluginInstalled: {
    pluginId: string;
    version: string;
  };
  pluginDestroyed: {
    pluginId: string;
  };
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  metrics: {
    fps: number;
    cpuTime: number;
    renderTime: number;
    droppedFrames: number;
    timestamp: number;
  };
  assetLoaded: {
    assetId: string;
    type: 'movement' | 'rig';
  };
  assetFailed: {
    assetId: string;
    error: string;
  };
}

type EventListener<T extends EventType> = (
  payload: EventPayloadMap[T]
) => void;

/**
 * Typed Event Emitter
 * Ensures type safety for all event subscriptions
 */
export class EventEmitter {
  private listeners: Map<EventType, Set<(...args: unknown[]) => void>> = new Map();

  /**
   * Subscribe to an event
   * Returns unsubscribe function for easy cleanup
   */
  on<T extends EventType>(
    event: T,
    listener: EventListener<T>
  ): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    const listenerSet = this.listeners.get(event)!;
    listenerSet.add(listener as (...args: unknown[]) => void);

    // Return unsubscribe function
    return () => {
      listenerSet.delete(listener as (...args: unknown[]) => void);
      if (listenerSet.size === 0) {
        this.listeners.delete(event);
      }
    };
  }

  /**
   * Subscribe to event once, then auto-unsubscribe
   */
  once<T extends EventType>(
    event: T,
    listener: EventListener<T>
  ): () => void {
    const unsubscribe = this.on(event, (payload: unknown) => {
      listener(payload as EventPayloadMap[T]);
      unsubscribe();
    });
    return unsubscribe;
  }

  /**
   * Unsubscribe from an event
   */
  off<T extends EventType>(
    event: T,
    listener: EventListener<T>
  ): void {
    const listenerSet = this.listeners.get(event);
    if (listenerSet) {
      listenerSet.delete(listener as (...args: unknown[]) => void);
      if (listenerSet.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  /**
   * Emit an event to all subscribers
   * Catches errors in listeners to prevent cascade failures
   */
  emit<T extends EventType>(
    event: T,
    payload: EventPayloadMap[T]
  ): void {
    const listenerSet = this.listeners.get(event);
    if (!listenerSet) return;

    listenerSet.forEach(listener => {
      try {
        (listener as EventListener<T>)(payload);
      } catch (error) {
        console.error(`Error in ${event} listener:`, error);
      }
    });
  }

  /**
   * Get count of listeners for an event
   * Useful for debugging
   */
  listenerCount(event: EventType): number {
    return this.listeners.get(event)?.size ?? 0;
  }

  /**
   * Remove all listeners for an event (or all if event not specified)
   */
  removeAllListeners(event?: EventType): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}
