#!/usr/bin/env node

/**
 * PoseV Release Helper Script
 * 
 * Automates semantic versioning bumps and release checks.
 * 
 * Usage:
 *   npm run release:patch    (1.0.0 → 1.0.1)
 *   npm run release:minor    (1.0.0 → 1.1.0)
 *   npm run release:major    (1.0.0 → 2.0.0)
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageJsonPath = path.join(__dirname, '..', 'package.json');
const changelogPath = path.join(__dirname, '..', 'CHANGELOG.md');
const semverPath = path.join(__dirname, '..', 'SEMVER.md');

/**
 * Get release type from process.env or command line
 */
function getReleaseType() {
  const type = process.env.RELEASE_TYPE || process.argv[2];
  if (!['patch', 'minor', 'major'].includes(type)) {
    console.error('❌ Invalid release type. Use: patch, minor, or major');
    process.exit(1);
  }
  return type;
}

/**
 * Read current version
 */
function getCurrentVersion() {
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  return pkg.version;
}

/**
 * Bump version
 */
function bumpVersion(current, type) {
  const [major, minor, patch] = current.split('.').map(Number);

  switch (type) {
    case 'patch':
      return `${major}.${minor}.${patch + 1}`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'major':
      return `${major + 1}.0.0`;
  }
}

/**
 * Update package.json version
 */
function updatePackageJson(newVersion) {
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  pkg.version = newVersion;
  fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n');
}

/**
 * Add entry to CHANGELOG.md
 */
function updateChangelog(newVersion) {
  if (!fs.existsSync(changelogPath)) {
    console.log('⚠️  CHANGELOG.md not found. Skipping changelog update.');
    console.log('   Please manually add release notes for v' + newVersion);
    return;
  }

  const changelog = fs.readFileSync(changelogPath, 'utf8');
  const today = new Date().toISOString().split('T')[0];

  const entry = `## [${newVersion}] - ${today}\n\n### Added\n- \n\n### Changed\n- \n\n### Fixed\n- \n\n`;

  // Insert after header
  const lines = changelog.split('\n');
  const insertIndex = lines.findIndex((l) => l.startsWith('##')) || 2;
  lines.splice(insertIndex, 0, entry);

  fs.writeFileSync(changelogPath, lines.join('\n'));
}

/**
 * Run pre-release checks
 */
function runChecks() {
  console.log('\n🔍 Running pre-release checks...\n');

  const checks = [
    { name: 'Linting', cmd: 'npm run lint' },
    { name: 'Type checking', cmd: 'npm run type-check' },
    { name: 'Running tests', cmd: 'npm run test' },
    { name: 'Building bundle', cmd: 'npm run build' },
    { name: 'Verifying bundle sizes', cmd: 'npm run bundle:check' },
  ];

  for (const check of checks) {
    try {
      console.log(`⏳ ${check.name}...`);
      execSync(check.cmd, { stdio: 'pipe' });
      console.log(`✅ ${check.name} passed\n`);
    } catch (e) {
      console.error(`❌ ${check.name} failed!`);
      console.error(e.message);
      process.exit(1);
    }
  }
}

/**
 * Create git tag
 */
function createGitTag(version) {
  try {
    execSync(`git add package.json CHANGELOG.md`, { stdio: 'inherit' });
    execSync(`git commit -m "chore: bump version to ${version}"`, { stdio: 'inherit' });
    execSync(`git tag v${version}`, { stdio: 'inherit' });
    console.log(`✅ Git tag created: v${version}`);
  } catch (e) {
    console.warn('⚠️  Could not create git tag. Make sure git is configured.');
  }
}

/**
 * Main function
 */
function main() {
  const releaseType = getReleaseType();
  const currentVersion = getCurrentVersion();
  const newVersion = bumpVersion(currentVersion, releaseType);

  console.log('\n📦 PoseV Release Helper\n');
  console.log('=' .repeat(60));
  console.log(`Current Version: ${currentVersion}`);
  console.log(`Release Type:   ${releaseType.toUpperCase()}`);
  console.log(`New Version:    ${newVersion}`);
  console.log('='.repeat(60));

  // Run checks
  runChecks();

  // Update files
  console.log('📝 Updating files...\n');

  updatePackageJson(newVersion);
  console.log('✅ Updated package.json');

  updateChangelog(newVersion);
  console.log('✅ Updated CHANGELOG.md');

  // Create git tag
  console.log('\n📌 Creating git tag...\n');
  createGitTag(newVersion);

  // Final instructions
  console.log('\n' + '='.repeat(60));
  console.log('\n✨ Release preparation complete!\n');
  console.log('Next steps:\n');
  console.log(`  1. Review changes: git diff`);
  console.log(`  2. Push tag:       git push origin v${newVersion}`);
  console.log(`  3. Publish:        npm publish`);
  console.log(`\nFor more info, see SEMVER.md\n`);
  console.log('='.repeat(60) + '\n');
}

main();
