/**
 * Vue 3 Integration for PoseV
 * Framework wrapper with Composition API support
 */

export { default as PoseV } from './components/PoseV.vue.js';
export type { PoseVProps, PoseVEmits } from './components/PoseV.vue.js';

export { usePoseV } from './composables/usePoseV.js';
export type { PoseVState } from './composables/usePoseV.js';
