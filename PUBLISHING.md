# PoseV npm Publishing Guide

> Complete guide for publishing PoseV to npm registry.

**Package Name:** `posev`  
**Registry:** https://registry.npmjs.org/  
**Repository:** https://github.com/posev/posev

---

## Pre-Publishing Checklist

### 1. Verify Package Metadata

```json
{
  "name": "posev",
  "version": "1.0.0",
  "description": "Professional-grade, framework-agnostic biomechanical animation SDK",
  "license": "MIT",
  "author": "PoseV Contributors",
  "repository": "https://github.com/posev/posev"
}
```

✅ All fields present and correct? Proceed.

### 2. Verify Exports Configuration

```json
{
  "exports": {
    ".": {
      "types": "./dist/posev.esm.d.ts",
      "import": "./dist/posev.esm.js",
      "require": "./dist/posev.cjs.js"
    },
    "./umd": "./dist/posev.umd.js",
    "./umd/min": "./dist/posev.umd.min.js"
  }
}
```

✅ All entry points valid? Verify:

```bash
npm run build
ls -la dist/
```

### 3. Check Files Manifest

```json
{
  "files": [
    "dist",
    "README.md",
    "LICENSE",
    "CHANGELOG.md"
  ]
}
```

✅ Only necessary files included?

```bash
npm pack --dry-run
```

### 4. Verify TypeScript Definitions

```bash
npm run build
ls -la dist/*.d.ts
```

✅ Declaration files generated? Should see `posev.esm.d.ts`

### 5. Run Full Test Suite

```bash
npm run lint
npm run type-check
npm run test
npm run bundle:check
```

✅ All pass? No errors?

---

## Step 1: Set Up npm Account

### Create Account

```bash
npm adduser
```

**Prompts:**
- Username: `your-npm-username`
- Email: `your-email@example.com`
- Password: (hidden input)

### Verify Login

```bash
npm whoami
```

**Output:** Your npm username

### Two-Factor Authentication (Recommended)

```bash
npm profile enable-2fa auth-and-writes
```

**Security Level:** `auth-and-writes` (required for publish)

---

## Step 2: Prepare Release

### Check Current Version

```bash
npm view posev version
```

### Bump Version (Semantic Versioning)

```bash
# Patch release: 1.0.0 → 1.0.1
npm version patch

# Minor release: 1.0.0 → 1.1.0
npm version minor

# Major release: 1.0.0 → 2.0.0
npm version major
```

**Automatic Actions:**
- Updates `package.json`
- Updates `package-lock.json`
- Creates git commit
- Creates git tag

### Verify Version Update

```bash
cat package.json | grep "\"version\""
git tag
```

### Update CHANGELOG

Add release notes in `CHANGELOG.md`:

```markdown
## [1.0.1] - 2025-01-23

### Fixed
- Fix memory leak in resource manager (#40)
- Fix incorrect angle calculations (#43)

### Changed
- Improve Timeline seeking performance (+15%)

### Security
- Update vulnerable dependencies
```

### Commit Changelog

```bash
git add CHANGELOG.md
git commit -m "docs: update changelog for v1.0.1"
```

---

## Step 3: Build Distribution

### Build All Formats

```bash
npm run build
```

**Outputs:**
- `dist/posev.esm.js` (ESM - Primary)
- `dist/posev.esm.d.ts` (TypeScript definitions)
- `dist/posev.cjs.js` (CommonJS)
- `dist/posev.umd.js` (UMD)
- `dist/posev.umd.min.js` (UMD minified)

### Verify Bundle Sizes

```bash
npm run bundle:check
```

**Expected Output:**
```
✓ Bundle size OK: posev.esm.js is 24.2KB (limit: 50KB)
✓ Bundle size OK: posev.cjs.js is 25.1KB (limit: 55KB)
✓ Bundle size OK: posev.umd.js is 28.5KB (limit: 60KB)
✓ Bundle size OK: posev.umd.min.js is 13.7KB (limit: 45KB)
```

### Test Bundle Exports

```bash
node -e "console.log(require('./dist/posev.cjs.js'))"
```

**Output:** Should show object with exported classes

---

## Step 4: Test Package Contents

### Dry Run

```bash
npm pack --dry-run
```

**Output:** Lists all files that will be published

### Full Pack

```bash
npm pack
```

**Creates:** `posev-1.0.1.tgz`

### Inspect Package

```bash
tar -tzf posev-1.0.1.tgz | head -20
```

**Should contain:**
```
package/dist/posev.esm.js
package/dist/posev.esm.d.ts
package/dist/posev.cjs.js
package/dist/posev.umd.js
package/dist/posev.umd.min.js
package/package.json
package/README.md
package/LICENSE
```

### Install From Local Package

```bash
mkdir test-install && cd test-install
npm init -y
npm install ../posev-1.0.1.tgz

# Test import
node -e "const PoseV = require('posev'); console.log(Object.keys(PoseV))"
```

---

## Step 5: Push to Git

### Push Commits

```bash
git push origin main
```

### Push Tags

```bash
git push origin v1.0.1
```

### Verify on GitHub

Visit: `https://github.com/posev/posev/releases`

Create release from tag:
- Title: `v1.0.1 — Bug Fixes`
- Description: Copy from CHANGELOG

---

## Step 6: Publish to npm

### Publish Package

```bash
npm publish
```

**Prompts:**
- If 2FA enabled: Enter OTP (one-time password from authenticator app)

**Output:**
```
npm notice Publishing posev@1.0.1
npm notice Publishing npm notice 📦  posev@1.0.1
+ posev@1.0.1
```

### Verify Publication

```bash
npm view posev
```

**Output:**
```
posev@1.0.1 | MIT | deps: 0 | versions: 2
...
```

### Check on npm Website

Visit: `https://www.npmjs.com/package/posev`

---

## Step 7: Test CDN Distribution

### Test jsdelivr CDN

```bash
curl -I https://cdn.jsdelivr.net/npm/posev@1.0.1/dist/posev.umd.min.js
```

**Expected:** HTTP 200

### Verify UMD in Browser

```bash
# In browser console
<script src="https://cdn.jsdelivr.net/npm/posev@1.0.1/dist/posev.umd.min.js"></script>
<script>
  console.log(window.PoseV);
  // Should show {PoseVCore, Timeline, Plugin, ...}
</script>
```

### Test unpkg CDN

```bash
# Should redirect to latest
https://unpkg.com/posev/dist/posev.umd.min.js
https://unpkg.com/posev@1.0.1/dist/posev.umd.min.js
```

---

## Step 8: Verify npm Integration

### Check Version Resolution

```bash
npm info posev
npm view posev versions
npm view posev dist-tags
```

### Test Install

```bash
mkdir test-new && cd test-new
npm init -y
npm install posev

# Verify it works
node -e "const {PoseVCore} = require('posev'); console.log('✅ PoseV imported successfully')"
```

### Test with Different Package Managers

```bash
# npm
npm install posev

# pnpm
pnpm add posev

# yarn
yarn add posev

# bun
bun add posev
```

---

## Step 9: Update Documentation

### Update Installation Guide in README

```markdown
### Via npm

```bash
npm install posev@1.0.1
```

### Via CDN (UMD)

```html
<script src="https://cdn.jsdelivr.net/npm/posev@1.0.1/dist/posev.umd.min.js"></script>
<script>
  const { PoseVCore } = window.PoseV;
</script>
```
```

### Update Documentation Website

If you have a documentation site, update:
- Version badges
- Installation links
- API documentation links

### Update Package Search Keywords

```json
{
  "keywords": [
    "biomechanical",
    "animation",
    "motion-capture",
    "mocap"
  ]
}
```

---

## Step 10: Announce Release

### Create GitHub Release

```bash
git tag -a v1.0.1 -m "Version 1.0.1 - Bug fixes and improvements"
git push origin v1.0.1
```

Visit GitHub and create release from tag.

### Social Announcement (Optional)

Post on:
- Twitter/X
- Dev.to
- Product Hunt (if significant)
- Project Discord/Community

**Template:**
```
🎉 PoseV v1.0.1 is now available on npm!

📦 npm install posev@1.0.1

✨ What's new:
- Fix memory leak in resource manager
- Improve Timeline seeking performance (+15%)
- Update dependencies for security

📚 Docs: https://github.com/posev/posev
```

---

## Troubleshooting

### Error: "You do not have permission to publish"

**Cause:** Not logged in or no permission

**Solution:**
```bash
npm logout
npm login
npm whoami
```

### Error: "This publish would overwrite"

**Cause:** Version already published

**Solution:**
```bash
npm unpublish posev@1.0.1 --force  # Only if within 24 hours
npm version patch  # Bump version
npm publish
```

### Error: "401 Unauthorized"

**Cause:** Invalid credentials or 2FA required

**Solution:**
```bash
npm logout
npm adduser
# Enter credentials and 2FA code
```

### Error: "Package contains file matching .npmignore"

**Cause:** Files not properly excluded

**Solution:**
```bash
# Check .npmignore
cat .npmignore

# Run pack again
npm pack --dry-run
```

### CDN Not Updating

**Cause:** Cache delay (up to 24 hours)

**Solution:**
```bash
# Bypass cache with query parameter
https://cdn.jsdelivr.net/npm/posev@1.0.1/dist/posev.umd.min.js?v=1
```

---

## Post-Publication Monitoring

### Monitor Downloads

```bash
npm info posev downloads
```

Visit: `https://npm-stat.vulndb.cydsn.org/download/posev`

### Monitor Package Health

- **npm:** https://www.npmjs.com/package/posev
- **Bundlephobia:** https://bundlephobia.com/package/posev
- **Snyk:** https://snyk.io/advisor/npm-package/posev

### Monitor Issues

- GitHub Issues: https://github.com/posev/posev/issues
- npm Security: `npm audit`

---

## Deprecation (If Needed)

### Deprecate Old Version

```bash
npm deprecate posev@1.0.0 "Use 1.0.1 instead"
```

### Undeprecate

```bash
npm deprecate posev@1.0.0
```

---

## Version Lifecycle Commands

### List All Versions

```bash
npm view posev versions
```

### Get Download Stats

```bash
npm info posev
npm info posev downloads
```

### Check Dependencies

```bash
npm view posev dependencies
npm view posev devDependencies
```

---

## Publishing Best Practices

✅ **DO:**
- Run full test suite before publishing
- Use semantic versioning
- Update CHANGELOG for each release
- Create git tags
- Test on multiple package managers
- Verify CDN availability
- Monitor npm package health

❌ **DON'T:**
- Publish without testing
- Publish to multiple registries simultaneously
- Include sensitive files (`.env`, credentials)
- Use `npm unpublish` for bug fixes (use patch release)
- Remove published versions unnecessarily
- Publish while switching versions rapidly

---

## Reference

**npm Docs:** https://docs.npmjs.com/  
**npm CLI:** https://docs.npmjs.com/cli/  
**Semantic Versioning:** https://semver.org/  
**Package.json Format:** https://docs.npmjs.com/cli/configuring-npm/package-json  

---

## Quick Reference: Complete Flow

```bash
# 1. Check current version
npm view posev version

# 2. Run all checks
npm run lint && npm run type-check && npm run test

# 3. Build
npm run build && npm run bundle:check

# 4. Bump version
npm version patch

# 5. Update CHANGELOG
# (edit CHANGELOG.md manually)
git add CHANGELOG.md
git commit -m "docs: update changelog"

# 6. Push to git
git push origin main
git push origin v1.0.1

# 7. Publish to npm
npm publish

# 8. Verify
npm info posev
curl https://cdn.jsdelivr.net/npm/posev@1.0.1/dist/posev.umd.min.js -I
```

---

## Support

For issues or questions:
- **GitHub Issues:** https://github.com/posev/posev/issues
- **npm Support:** https://docs.npmjs.com/getting-started/troubleshooting
- **Community:** Discord/Slack (if applicable)
