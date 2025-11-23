/**
 * PoseV Rollup Configuration
 * 
 * Builds 4 distribution formats optimized for different use cases:
 * - ESM (ES2020): Modern bundlers, tree-shaking friendly (primary)
 * - CJS (CommonJS): Node.js, legacy bundlers
 * - UMD: Browser global, CDN distribution
 * - UMD-Min: Minified UMD for production CDN
 *
 * @type {import('rollup').RollupOptions[]}
 */

import typescript from '@rollup/plugin-typescript';
import resolve from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';

const isDev = process.env.ROLLUP_WATCH === 'true';

/**
 * Bundle size thresholds (in bytes)
 * Enforced to prevent bloat and ensure distribution is optimized
 * Note: PoseV is a full-featured animation engine with Vue components and rendering
 */
const BUNDLE_SIZE_LIMITS = {
  esm: 220 * 1024,       // 220 KB - Full library with Vue + Three.js
  cjs: 230 * 1024,       // 230 KB - CommonJS version
  umd: 250 * 1024,       // 250 KB - Browser global (unminified)
  umdMin: 90 * 1024,     // 90 KB - Browser global (minified for CDN)
};

/**
 * Terser minification configuration
 * Aggressive compression for production builds
 */
const TERSER_CONFIG = {
  compress: {
    ecma: 2020,
    drop_console: true,
    drop_debugger: true,
    passes: 3,
    pure_funcs: ['console.log', 'console.debug', 'console.info'],
    pure_getters: true,
    unsafe: true,
    unsafe_comps: true,
    unsafe_math: true,
    unsafe_methods: true,
  },
  mangle: {
    toplevel: true,
    safari10: false,
  },
  format: {
    comments: false,
    ecma: 2020,
  },
};

/**
 * Bundle size check plugin
 * Warns if bundle exceeds size limit
 */
function checkBundleSize(file, limit) {
  return {
    name: 'bundle-size-check',
    generateBundle(options, bundle) {
      const generated = bundle[file];
      if (generated) {
        const size = generated.code.length;
        const sizeKb = (size / 1024).toFixed(2);
        const limitKb = (limit / 1024).toFixed(2);
        
        if (size > limit) {
          console.warn(
            `⚠️  Bundle size warning: ${file} is ${sizeKb}KB (limit: ${limitKb}KB)`
          );
        } else {
          console.log(
            `✓ Bundle size OK: ${file} is ${sizeKb}KB (limit: ${limitKb}KB)`
          );
        }
      }
    },
  };
}

/**
 * TypeScript plugin configuration
 * Shared across all builds
 */
const typescriptPlugin = (declaration = false) => typescript({
  tsconfig: './tsconfig.json',
  declaration,
  declarationDir: declaration ? 'dist' : undefined,
  tslib: false,
  exclude: [
    '**/__tests__/**',
    '**/*.test.ts',
    '**/*.spec.ts',
    '**/node_modules/**',
  ],
});

/**
 * Node resolution plugin configuration
 * Shared across all builds
 */
const resolvePlugin = resolve({
  preferBuiltins: false,
  extensions: ['.ts', '.js', '.json'],
});

export default [
  /**
   * ESM Build - Tree-shaking friendly, modern bundler compatible
   * Primary entry point for npm consumers with modern tooling
   */
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/posev.esm.js',
      format: 'es',
      sourcemap: true,
      sourcemapPathTransform: (relativeSourcePath) => {
        // Normalize source map paths for published packages
        return relativeSourcePath.replace(/^\.\.\//, '');
      },
    },
    external: [],
    plugins: [
      resolvePlugin,
      typescriptPlugin(true), // Generate .d.ts files
      checkBundleSize('posev.esm.js', BUNDLE_SIZE_LIMITS.esm),
    ],
    treeshake: {
      moduleSideEffects: false,
      propertyReadSideEffects: false,
      tryCatchDeoptimization: false,
    },
  },

  /**
   * CommonJS Build - Node.js and legacy bundler compatibility
   */
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/posev.cjs.js',
      format: 'cjs',
      sourcemap: true,
      exports: 'named',
      sourcemapPathTransform: (relativeSourcePath) => {
        return relativeSourcePath.replace(/^\.\.\//, '');
      },
    },
    external: [],
    plugins: [
      resolvePlugin,
      typescriptPlugin(false),
      checkBundleSize('posev.cjs.js', BUNDLE_SIZE_LIMITS.cjs),
    ],
  },

  /**
   * UMD Build (Unminified) - Browser global, development/debugging
   */
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/posev.umd.js',
      format: 'umd',
      name: 'PoseV',
      sourcemap: true,
      globals: {},
      sourcemapPathTransform: (relativeSourcePath) => {
        return relativeSourcePath.replace(/^\.\.\//, '');
      },
    },
    external: [],
    plugins: [
      resolvePlugin,
      typescriptPlugin(false),
      checkBundleSize('posev.umd.js', BUNDLE_SIZE_LIMITS.umd),
    ],
  },

  /**
   * UMD Build (Minified) - Browser global, production CDN
   * Applied with aggressive compression for CDN distribution
   */
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/posev.umd.min.js',
      format: 'umd',
      name: 'PoseV',
      sourcemap: true,
      globals: {},
      sourcemapPathTransform: (relativeSourcePath) => {
        return relativeSourcePath.replace(/^\.\.\//, '');
      },
    },
    external: [],
    plugins: [
      resolvePlugin,
      typescriptPlugin(false),
      !isDev && terser(TERSER_CONFIG),
      checkBundleSize('posev.umd.min.js', BUNDLE_SIZE_LIMITS.umdMin),
    ].filter(Boolean),
  },
].filter(Boolean);
