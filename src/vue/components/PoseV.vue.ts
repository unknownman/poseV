/**
 * PoseV Vue 3 Component
 * Framework wrapper for PoseVCore with full Composition API support
 * Manages lifecycle, reactivity, and plugin integration
 */

import {
  defineComponent,
  h,
  ref,
  computed,
  onMounted,
  onUnmounted,
  watch,
  PropType,
} from 'vue';
import type { PoseVCore } from '../../core/engine.js';
import type { PoseVPlugin } from '../../plugin/plugin-manager.js';
import { EngineState } from '../../core/types.js';
import { usePoseV } from '../composables/usePoseV.js';

/**
 * Props interface for PoseV component
 */
export interface PoseVProps {
  /**
   * Movement ID to load
   * Must be preloaded via assets manager
   * @example "squat"
   */
  movement: string;

  /**
   * PoseVCore instance (passed from parent/setup)
   * If not provided, creates a new instance
   */
  core?: PoseVCore;

  /**
   * Array of plugins to install on mount
   * @example [new Canvas2DRenderer({ canvas })]
   */
  plugins?: PoseVPlugin[];

  /**
   * Renderer plugin configuration
   * Used if you want automatic renderer setup
   */
  renderer?: {
    type: 'canvas2d' | 'webgl' | 'custom';
    config?: Record<string, unknown>;
  };

  /**
   * Enable debug overlay
   * Shows FPS, frame time, state, progress
   */
  debug?: boolean;

  /**
   * Auto-play on mount
   * @default false
   */
  autoplay?: boolean;

  /**
   * Initial playback speed
   * @default 1 (1x speed)
   */
  speed?: number;

  /**
   * Loop animation when it ends
   * @default false
   */
  loop?: boolean;

  /**
   * Enable strict biomechanical validation
   * @default true
   */
  strictValidation?: boolean;

  /**
   * CSS class for container
   * @example "posev-player"
   */
  class?: string;

  /**
   * Inline styles for container
   */
  style?: Record<string, string>;
}

/**
 * Emits interface
 * All events emitted by the component
 */
export type PoseVEmits = {
  /**
   * Frame update during playback
   * Emitted on every animation frame
   */
  frame: [
    {
      currentTime: number;
      duration: number;
      progress: number;
    }
  ];

  /**
   * Engine state changed
   * @example 'idle' -> 'loading' -> 'ready' -> 'playing'
   */
  stateChange: [
    {
      fromState: EngineState;
      toState: EngineState;
    }
  ];

  /**
   * Error occurred
   */
  error: [
    {
      code: string;
      message: string;
      details?: unknown;
    }
  ];

  /**
   * Animation reached the end
   */
  complete: [];

  /**
   * Core instance is ready
   * Emitted when engine transitions to READY state
   */
  ready: [
    {
      core: PoseVCore;
    }
  ];

  /**
   * Playback started
   */
  play: [];

  /**
   * Playback paused
   */
  pause: [];

  /**
   * Playback stopped and reset
   */
  stop: [];
};

/**
 * Main PoseV Vue 3 Component
 * Provides lifecycle management, reactivity, and event forwarding
 */
export default defineComponent({
  name: 'PoseV',

  props: {
    movement: {
      type: String,
      required: true,
    },
    core: {
      type: Object as PropType<PoseVCore>,
      required: false,
    },
    plugins: {
      type: Array as PropType<PoseVPlugin[]>,
      required: false,
      default: () => [],
    },
    renderer: {
      type: Object as PropType<{
        type: 'canvas2d' | 'webgl' | 'custom';
        config?: Record<string, unknown>;
      }>,
      required: false,
    },
    debug: {
      type: Boolean,
      default: false,
    },
    autoplay: {
      type: Boolean,
      default: false,
    },
    speed: {
      type: Number,
      default: 1,
    },
    loop: {
      type: Boolean,
      default: false,
    },
    strictValidation: {
      type: Boolean,
      default: true,
    },
    class: {
      type: String,
      required: false,
    },
    style: {
      type: Object as PropType<Record<string, string>>,
      required: false,
    },
  } as Record<keyof PoseVProps, any>, // eslint-disable-line @typescript-eslint/no-explicit-any

  emits: {
    frame: null,
    stateChange: null,
    error: null,
    complete: null,
    ready: null,
    play: null,
    pause: null,
    stop: null,
  } as Record<keyof PoseVEmits, any>, // eslint-disable-line @typescript-eslint/no-explicit-any

  setup(props: any, { emit, expose }: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
    // Core instance ref (either from props or created)
    const coreInstance = ref<PoseVCore | null>(props.core ?? null);

    // Container ref for DOM access
    const containerRef = ref<HTMLDivElement | null>(null);

    // Composable for state management
    let poseV: ReturnType<typeof usePoseV> | null = null;

    // Whether initialization is complete
    const isInitialized = ref<boolean>(false);

    /**
     * Initialize core instance
     * Creates new instance if not provided, configures plugins
     */
    const initializeCore = async (): Promise<PoseVCore> => {
      try {
        let core = coreInstance.value;

        // Create new instance if not provided
        if (!core) {
          const { PoseVCore: CoreClass } = await import('../../core/engine.js');
          const newCore = new CoreClass({
            playbackSpeed: props.speed,
            loop: props.loop,
            strictValidation: props.strictValidation,
            profiling: props.debug,
          });
          coreInstance.value = newCore;
          core = newCore;
        }

        return core as PoseVCore;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        emit('error', {
          code: 'P-INIT-001',
          message: 'Failed to initialize PoseVCore',
          details: error.message,
        });
        throw error;
      }
    };

    /**
     * Install plugins
     */
    const installPlugins = async (core: PoseVCore): Promise<void> => {
      try {
        // Install user-provided plugins
        for (const plugin of props.plugins ?? []) {
          await core.use(plugin);
        }

        // Install renderer if specified
        if (props.renderer?.type === 'canvas2d') {
          // Lazy import to avoid dependency bloat
          const { Canvas2DRenderer } = await import(
            '../../plugins/renderer/canvas2d.js'
          );
          const rendererConfig = {
            canvas: containerRef.value?.querySelector('canvas'),
            ...props.renderer.config,
          };
          const renderer = new Canvas2DRenderer(rendererConfig);
          await core.use(renderer);
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        emit('error', {
          code: 'P-PLUGIN-001',
          message: 'Failed to install plugins',
          details: error.message,
        });
        throw error;
      }
    };

    // Unsubscribers to store for cleanup
    let eventUnsubscribers: Array<() => void> = [];

    /**
     * Load movement and setup reactivity
     */
    const loadMovement = async (core: PoseVCore): Promise<void> => {
      try {
        // Initialize composable
        poseV = usePoseV(core);
        poseV.init();

        // Load movement
        await core.load(props.movement);

        // Subscribe to core events and forward to Vue emits
        const unsubStateChange = core.events.on('stateChange', (payload) => {
          const { toState } = payload;
          emit('stateChange', {
            fromState: poseV!.state.value.state,
            toState: toState as EngineState,
          });

          // Emit ready when transitioning to READY
          if (toState === EngineState.READY) {
            emit('ready', { core });
            isInitialized.value = true;
          }
        });

        const unsubFrameUpdate = core.events.on('frameUpdate', (payload) => {
          emit('frame', {
            currentTime: payload.currentTime,
            duration: payload.duration,
            progress: payload.progress,
          });
        });

        const unsubMovementEnd = core.events.on('movementEnd', () => {
          emit('complete');
        });

        const unsubError = core.events.on('error', (payload) => {
          emit('error', payload);
        });

        // Store unsubscribers for cleanup
        const unsubscribers = [
          unsubStateChange,
          unsubFrameUpdate,
          unsubMovementEnd,
          unsubError,
        ];

        // Auto-play if enabled
        if (props.autoplay && core.getState() === EngineState.READY) {
          await core.play();
          emit('play');
        }

        // Save for cleanup on unmount
        eventUnsubscribers = unsubscribers;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        emit('error', {
          code: 'P-LOAD-001',
          message: `Failed to load movement "${props.movement}"`,
          details: error.message,
        });
        throw error;
      }
    };

    /**
     * Mount hook: initialize everything
     */
    onMounted(async () => {
      try {
        const core = await initializeCore();
        await installPlugins(core);
        await loadMovement(core);
      } catch {
        // Error already emitted in sub-functions
      }
    });

    /**
     * Unmount hook: cleanup and dispose
     */
    onUnmounted(async () => {
      try {
        // Unsubscribe from all events
        eventUnsubscribers.forEach((unsub) => unsub());
        eventUnsubscribers = [];

        if (poseV) {
          poseV.cleanup();
        }

        if (coreInstance.value) {
          await coreInstance.value.dispose();
          coreInstance.value = null;
        }
      } catch (err) {
        console.error('Error during PoseV cleanup:', err);
      }
    });

    /**
     * Watch for movement prop changes
     * Reload if movement ID changes
     */
    watch(
      () => props.movement,
      async (newMovement, oldMovement) => {
        if (newMovement !== oldMovement && coreInstance.value) {
          try {
            await coreInstance.value.load(newMovement);
          } catch (err) {
            const error = err instanceof Error ? err : new Error(String(err));
            emit('error', {
              code: 'P-LOAD-002',
              message: `Failed to reload movement "${newMovement}"`,
              details: error.message,
            });
          }
        }
      }
    );

    /**
     * Watch for speed prop changes
     */
    watch(
      () => props.speed,
      (newSpeed) => {
        if (coreInstance.value && newSpeed > 0) {
          coreInstance.value.setPlaybackSpeed(newSpeed);
          if (poseV) {
            poseV.speed.value = newSpeed;
          }
        }
      }
    );

    /**
     * Expose methods for parent components
     */
    expose({
      // Playback control
      play: async () => {
        if (coreInstance.value) {
          await coreInstance.value.play();
          emit('play');
        }
      },
      pause: async () => {
        if (coreInstance.value) {
          coreInstance.value.pause();
          emit('pause');
        }
      },
      stop: async () => {
        if (coreInstance.value) {
          coreInstance.value.stop();
          emit('stop');
        }
      },
      seek: async (timeMs: number) => {
        if (coreInstance.value) {
          coreInstance.value.seek(timeMs);
        }
      },
      togglePlayPause: async () => {
        if (poseV) {
          await poseV.togglePlayPause();
        }
      },

      // Getters
      getCore: () => coreInstance.value,
      getState: () => poseV?.state.value,
      isReady: () => isInitialized.value,

      // Container access
      getContainer: () => containerRef.value,
    });

    /**
     * Computed: player class names
     */
    const playerClasses = computed(() => {
      return {
        'posev-player': true,
        [props.class || '']: !!props.class,
        'posev-playing': poseV?.state.value.isPlaying ?? false,
        'posev-paused': !poseV?.state.value.isPlaying && poseV?.state.value.state !== EngineState.IDLE,
        'posev-debug': props.debug,
        'posev-ready': isInitialized.value,
        'posev-error': poseV?.state.value.error ?? null,
      };
    });

    /**
     * Render function
     * Returns a container div with optional children slot
     */
    return () =>
      h(
        'div',
        {
          ref: containerRef,
          class: playerClasses.value,
          style: props.style,
          'data-state': poseV?.state.value.state,
          'data-progress': `${(poseV?.state.value.progress ?? 0) * 100}%`,
        },
        [
          // Container for renderer plugins (canvas, etc.)
          h('div', { class: 'posev-viewport' }),

          // Error display
          poseV?.state.value.error
            ? h('div', { class: 'posev-error' }, [
                h('strong', {}, 'Error: '),
                h('span', {}, poseV.state.value.error.message),
              ])
            : null,
        ]
      );
  },
});
