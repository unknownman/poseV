import {
  ref,
  reactive,
  computed,
} from 'vue';
import type { PoseVCore } from '../../core/engine.js';
import { EngineState } from '../../core/types.js';

/**
 * State object for PoseV reactivity
 */
export interface PoseVState {
  state: EngineState;
  progress: number; // 0-1
  isPlaying: boolean;
  currentTime: number; // ms
  duration: number; // ms
  error: Error | null;
}

/**
 * Composable for managing PoseV Core instance with Vue 3 reactivity
 * Handles initialization, cleanup, event subscription, and state synchronization
 */
export function usePoseV(coreInstance: PoseVCore) {
  // State refs
  const state = reactive<PoseVState>({
    state: EngineState.IDLE,
    progress: 0,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    error: null,
  });

  // Playback control refs
  const speed = ref<number>(1);
  const volume = ref<number>(1);

  // Unsubscribe functions stored for cleanup
  const unsubscribers: Array<() => void> = [];

  /**
   * Subscribe to core events and sync with reactive state
   */
  const subscribeToEvents = () => {
    // State change event
    const unsubStateChange = coreInstance.events.on('stateChange', (payload) => {
      const { toState } = payload;
      state.state = toState as EngineState;
      state.isPlaying = toState === EngineState.PLAYING;

      if (toState === EngineState.ERROR) {
        state.error = new Error(`Engine entered ERROR state`);
      }
    });

    // Frame update event (sync progress and time)
    const unsubFrameUpdate = coreInstance.events.on('frameUpdate', (payload) => {
      state.currentTime = payload.currentTime;
      state.progress = payload.progress;
      state.duration = payload.duration;
    });

    // Movement end event
    const unsubMovementEnd = coreInstance.events.on('movementEnd', () => {
      state.isPlaying = false;
      state.progress = 1;
    });

    // Error event
    const unsubError = coreInstance.events.on('error', (payload) => {
      state.error = new Error(`${payload.code}: ${payload.message}`);
      state.state = EngineState.ERROR;
    });

    // Store unsubscribers for cleanup
    unsubscribers.push(unsubStateChange, unsubFrameUpdate, unsubMovementEnd, unsubError);
  };

  /**
   * Unsubscribe from all events
   */
  const unsubscribeFromEvents = () => {
    unsubscribers.forEach((unsub) => unsub());
    unsubscribers.length = 0;
  };

  /**
   * Initialize duration from loaded movement
   */
  const initializeDuration = () => {
    try {
      const duration = coreInstance.getDuration();
      if (duration > 0) {
        state.duration = duration;
      }
    } catch {
      // Silently fail if movement not available
    }
  };

  /**
   * Play animation
   */
  const play = async (): Promise<void> => {
    try {
      await coreInstance.play();
      state.error = null;
    } catch (err) {
      state.error = err instanceof Error ? err : new Error(String(err));
    }
  };

  /**
   * Pause animation
   */
  const pause = async (): Promise<void> => {
    try {
      await coreInstance.pause();
      state.error = null;
    } catch (err) {
      state.error = err instanceof Error ? err : new Error(String(err));
    }
  };

  /**
   * Stop animation and reset
   */
  const stop = async (): Promise<void> => {
    try {
      await coreInstance.stop();
      state.error = null;
    } catch (err) {
      state.error = err instanceof Error ? err : new Error(String(err));
    }
  };

  /**
   * Seek to specific time (ms)
   */
  const seek = async (timeMs: number): Promise<void> => {
    try {
      await coreInstance.seek(timeMs);
      state.currentTime = timeMs;
      state.progress = state.duration > 0 ? timeMs / state.duration : 0;
      state.error = null;
    } catch (err) {
      state.error = err instanceof Error ? err : new Error(String(err));
    }
  };

  /**
   * Seek to progress (0-1)
   */
  const seekToProgress = async (progress: number): Promise<void> => {
    const timeMs = progress * state.duration;
    await seek(timeMs);
  };

  /**
   * Set playback speed
   */
  const setSpeed = (factor: number): void => {
    speed.value = Math.max(0.1, Math.min(factor, 2));
    coreInstance.setPlaybackSpeed(speed.value);
  };

  /**
   * Toggle play/pause
   */
  const togglePlayPause = async (): Promise<void> => {
    if (state.isPlaying) {
      await pause();
    } else {
      await play();
    }
  };

  /**
   * Computed: formatted current time as MM:SS
   */
  const formattedTime = computed<string>(() => {
    const totalSeconds = Math.floor(state.currentTime / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds
      .toString()
      .padStart(2, '0')}`;
  });

  /**
   * Computed: formatted duration as MM:SS
   */
  const formattedDuration = computed<string>(() => {
    const totalSeconds = Math.floor(state.duration / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds
      .toString()
      .padStart(2, '0')}`;
  });

  /**
   * Computed: whether animation is seekable
   */
  const isSeekable = computed<boolean>(() => {
    return (
      state.state === EngineState.READY ||
      state.state === EngineState.PLAYING ||
      state.state === EngineState.PAUSED
    );
  });

  /**
   * Computed: whether animation can be played
   */
  const canPlay = computed<boolean>(() => {
    return (
      state.state === EngineState.READY || state.state === EngineState.PAUSED
    );
  });

  /**
   * Initialize: subscribe to events
   */
  const init = () => {
    subscribeToEvents();
    initializeDuration();
  };

  /**
   * Cleanup: unsubscribe from all events
   */
  const cleanup = () => {
    unsubscribeFromEvents();
  };

  return {
    // State
    state: computed(() => state),

    // Refs
    speed,
    volume,

    // Computed
    formattedTime,
    formattedDuration,
    isSeekable,
    canPlay,

    // Methods
    play,
    pause,
    stop,
    seek,
    seekToProgress,
    setSpeed,
    togglePlayPause,
    init,
    cleanup,
  };
}
