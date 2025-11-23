#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { gzipSync } from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DIST_DIR = path.join(__dirname, '..', 'dist');

// Bundle configurations to analyze
const bundles = [
  {
    name: 'ESM (Tree-shakeable)',
    file: 'posev.esm.js',
    target: 50 * 1024, // 50 KB raw, ~25 KB gzipped
  },
  {
    name: 'CommonJS',
    file: 'posev.cjs.js',
    target: 55 * 1024, // 55 KB raw, ~27 KB gzipped
  },
  {
    name: 'UMD (Development)',
    file: 'posev.umd.js',
    target: 70 * 1024, // 70 KB raw, ~30 KB gzipped
  },
  {
    name: 'UMD (Minified)',
    file: 'posev.umd.min.js',
    target: 45 * 1024, // 45 KB raw, ~15 KB gzipped
  },
];

console.log('\n📦 PoseV Bundle Analysis\n');
console.log('═'.repeat(80));

let allPassing = true;

bundles.forEach((bundle) => {
  const filePath = path.join(DIST_DIR, bundle.file);

  if (!fs.existsSync(filePath)) {
    console.log(`\n❌ ${bundle.name}: FILE NOT FOUND`);
    allPassing = false;
    return;
  }

  const rawContent = fs.readFileSync(filePath, 'utf-8');
  const rawSize = Buffer.byteLength(rawContent);
  const gzippedSize = gzipSync(rawContent).length;

  const rawKB = (rawSize / 1024).toFixed(2);
  const gzipKB = (gzippedSize / 1024).toFixed(2);
  const targetKB = (bundle.target / 1024).toFixed(2);

  const rawStatus = rawSize <= bundle.target ? '✅' : '⚠️ ';
  const gzipStatus = gzippedSize <= bundle.target * 0.5 ? '✅' : '⚠️ '; // Expect ~50% compression

  console.log(`\n${bundle.name}:`);
  console.log(`  Raw size:      ${rawStatus} ${rawKB} KB (target: ${targetKB} KB)`);
  console.log(`  Gzipped size:  ${gzipStatus} ${gzipKB} KB`);
  console.log(`  Compression:   ${((1 - gzippedSize / rawSize) * 100).toFixed(1)}%`);

  if (rawSize > bundle.target) {
    allPassing = false;
  }
});

console.log('\n' + '═'.repeat(80));

// Check tree-shaking capability
console.log('\n🌳 Tree-shaking Check:');
const esmContent = fs.readFileSync(path.join(DIST_DIR, 'posev.esm.js'), 'utf-8');
const hasImportStatements = esmContent.includes('import ');
const hasExportStatements = esmContent.includes('export ');

console.log(`  ESM format: ${hasImportStatements ? '✅ Has imports' : '❌ No imports'}`);
console.log(`  ESM exports: ${hasExportStatements ? '✅ Has named exports' : '❌ No exports'}`);

if (hasImportStatements || !hasExportStatements) {
  console.log('  ⚠️  Tree-shaking may be limited');
} else {
  console.log('  ✅ Optimal for tree-shaking');
}

console.log('\n' + '═'.repeat(80));

// Summary
if (allPassing) {
  console.log('\n✅ All bundles within size targets!\n');
  process.exit(0);
} else {
  console.log('\n⚠️  Some bundles exceed size targets. Consider optimization.\n');
  process.exit(0); // Don't fail the build, just warn
}
