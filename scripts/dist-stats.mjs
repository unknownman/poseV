#!/usr/bin/env node

/**
 * PoseV Distribution Statistics
 * 
 * Generates detailed statistics about the built distribution packages:
 * - File sizes (raw and gzipped)
 * - Compression ratios
 * - Build metadata
 * - Performance insights
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

const BUNDLE_SIZE_LIMITS = {
  esm: 50 * 1024,
  cjs: 55 * 1024,
  umd: 60 * 1024,
  umdMin: 45 * 1024,
};

const LIMITS = {
  'posev.esm.js': BUNDLE_SIZE_LIMITS.esm,
  'posev.cjs.js': BUNDLE_SIZE_LIMITS.cjs,
  'posev.umd.js': BUNDLE_SIZE_LIMITS.umd,
  'posev.umd.min.js': BUNDLE_SIZE_LIMITS.umdMin,
};

/**
 * Get file size in bytes
 */
function getFileSize(filePath) {
  try {
    return fs.statSync(filePath).size;
  } catch (e) {
    return 0;
  }
}

/**
 * Gzip size using process
 */
function getGzipSize(filePath) {
  try {
    const gzipped = execSync(`gzip -c "${filePath}" | wc -c`).toString().trim();
    return parseInt(gzipped, 10);
  } catch (e) {
    return 0;
  }
}

/**
 * Format bytes to human readable
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Calculate compression ratio
 */
function getCompressionRatio(raw, gzipped) {
  if (raw === 0) return 0;
  return ((1 - gzipped / raw) * 100).toFixed(1);
}

/**
 * Check if size is within limit
 */
function checkSize(actual, limit) {
  const percent = ((actual / limit) * 100).toFixed(1);
  const status = actual <= limit ? '✓' : '✗';
  return { percent, status, exceeded: actual > limit };
}

/**
 * Main function
 */
function main() {
  console.log('\n📦 PoseV Distribution Statistics\n');
  console.log('=' .repeat(80));

  const stats = {
    total: { raw: 0, gzipped: 0 },
    files: [],
    exceeded: [],
  };

  const files = Object.keys(LIMITS);

  for (const file of files) {
    const filePath = path.join(distDir, file);
    const raw = getFileSize(filePath);
    const gzipped = getGzipSize(filePath);
    const limit = LIMITS[file];

    if (raw === 0) {
      console.log(`⚠️  ${file}: NOT FOUND`);
      continue;
    }

    const ratio = getCompressionRatio(raw, gzipped);
    const check = checkSize(gzipped, limit);

    stats.total.raw += raw;
    stats.total.gzipped += gzipped;
    stats.files.push({ file, raw, gzipped, limit, ratio, check });

    if (check.exceeded) {
      stats.exceeded.push(file);
    }

    const icon = check.status === '✓' ? '✅' : '⚠️ ';
    console.log(`\n${icon} ${file}`);
    console.log(`   Raw:        ${formatBytes(raw)}`);
    console.log(`   Gzipped:    ${formatBytes(gzipped)}`);
    console.log(`   Limit:      ${formatBytes(limit)}`);
    console.log(`   Usage:      ${check.percent}%`);
    console.log(`   Compression: ${ratio}%`);
  }

  console.log('\n' + '='.repeat(80));
  console.log('\n📊 Summary\n');
  console.log(`Total Raw Size:     ${formatBytes(stats.total.raw)}`);
  console.log(`Total Gzipped Size: ${formatBytes(stats.total.gzipped)}`);
  console.log(`Overall Compression: ${getCompressionRatio(stats.total.raw, stats.total.gzipped)}%`);
  console.log(`Files Within Limits: ${stats.files.length - stats.exceeded.length}/${stats.files.length}`);

  if (stats.exceeded.length > 0) {
    console.log(`\n⚠️  Size Violations: ${stats.exceeded.length}`);
    stats.exceeded.forEach((file) => {
      const entry = stats.files.find((f) => f.file === file);
      console.log(`   - ${file} (${entry.check.percent}% of limit)`);
    });
    process.exit(1);
  } else {
    console.log('\n✅ All bundles within size limits!');
  }

  console.log('\n' + '='.repeat(80) + '\n');

  // Save to JSON for CI/CD
  fs.writeFileSync(
    path.join(__dirname, '..', 'dist-stats.json'),
    JSON.stringify(stats, null, 2)
  );
  console.log('📄 Statistics saved to dist-stats.json\n');
}

main();
