# PoseV Semantic Versioning Guide

> Semantic Versioning (SemVer) rules for PoseV npm package releases.

**Current Version:** 1.0.0

---

## Versioning Format

```
MAJOR.MINOR.PATCH[-prerelease][+build]

1.0.0
│ │ └─ PATCH: Bug fixes (backward compatible)
│ └─── MINOR: New features (backward compatible)
└───── MAJOR: Breaking changes
```

---

## Release Types

### PATCH Releases (1.0.x)

**When:** Bug fixes, performance optimizations, documentation updates

**Backward Compatible:** ✅ Yes

**When to Release:**
- Critical bug fixes
- Security patches
- Non-breaking performance improvements
- Dependency security updates
- Documentation corrections
- TypeScript type improvements (no API changes)

**Examples:**
- Fix memory leak in resource manager
- Optimize vector interpolation performance
- Update TypeScript definitions
- Fix typo in error messages

**Version Bump:** `1.0.0` → `1.0.1`

**Command:** `npm run release:patch`

---

### MINOR Releases (1.x.0)

**When:** New features, enhancements, backward-compatible additions

**Backward Compatible:** ✅ Yes

**When to Release:**
- New plugin methods
- New animation interpolators
- New renderer types
- Additional rig templates
- Performance budget increases
- New error codes (additive only)
- New exported utilities
- Framework integration additions (Vue 4, React 19, etc.)

**Examples:**
- Add new Catmull-Rom interpolator
- Add Canvas3D renderer
- Add new Rig type template
- Add new plugin lifecycle hook (with deprecation path)
- Add performance analytics API

**Version Bump:** `1.0.0` → `1.1.0`

**Command:** `npm run release:minor`

---

### MAJOR Releases (x.0.0)

**When:** Breaking changes requiring consumer code updates

**Backward Compatible:** ❌ No

**When to Release:**
- Remove deprecated features
- Change API signatures
- Refactor core interfaces
- Change plugin system architecture
- Change Movement JSON schema incompatibly
- Change Rig JSON schema incompatibly
- Remove public methods/properties
- Change behavior of existing features
- Update minimum Node version (e.g., 18 → 20)

**Examples:**
- Remove deprecated `getMetrics()` method
- Refactor Plugin interface
- Change Movement JSON v1.0.0 → v2.0.0 (incompatible)
- Change Timeline constructor signature
- Update Node.js minimum version to 20+

**Version Bump:** `1.0.0` → `2.0.0`

**Upgrade Impact:** Consumers must update code

**Command:** `npm run release:major`

---

## Pre-release Versions

**Format:** `MAJOR.MINOR.PATCH-prerelease`

**Use Cases:**
- Alpha: Early development (`1.1.0-alpha.1`)
- Beta: Feature complete, testing phase (`1.1.0-beta.1`)
- RC: Release candidate (`1.1.0-rc.1`)

**Examples:**
```
1.1.0-alpha.1    # First alpha release
1.1.0-alpha.2    # Second alpha release
1.1.0-beta.1     # Beta release
1.1.0-rc.1       # Release candidate
1.1.0            # Final release
```

**Ordering:** Pre-releases sort before final release
```
1.0.0
1.1.0-alpha.1 (lowest)
1.1.0-alpha.2
1.1.0-beta.1
1.1.0-rc.1
1.1.0 (highest)
```

---

## Build Metadata

**Format:** `MAJOR.MINOR.PATCH+build`

**Use Cases:**
- Build information
- Commit hashes
- Build timestamps

**Examples:**
```
1.0.0+build.20250123    # Build date
1.0.0+git.abc123        # Git commit
```

**Note:** Build metadata is ignored in version precedence

---

## Deprecation & Migration Path

### Adding Deprecation Warnings (MINOR release)

**Before removal**, introduce deprecation warning:

```typescript
// Introduced in 1.1.0
/**
 * @deprecated Use `getPerformanceMetrics()` instead. Will be removed in 2.0.0.
 */
getMetrics(): Metrics {
  console.warn('PoseV: getMetrics() is deprecated. Use getPerformanceMetrics() instead.');
  return this.getPerformanceMetrics();
}
```

### Removal Timeline

1. **MINOR Release (1.1.0):** Add deprecation warning, keep feature working
2. **MINOR Release (1.2.0):** Warn on every use, update docs
3. **MAJOR Release (2.0.0):** Remove deprecated feature

**Minimum Deprecation Period:** 2 minor releases or 3 months (whichever is longer)

---

## Dependency Versioning

### devDependencies (Development Only)

**Policy:** Caret (^) - Allow patch and minor updates

```json
{
  "devDependencies": {
    "typescript": "^5.3.3",
    "rollup": "^4.9.4"
  }
}
```

**Bump Frequency:** Every release (npm audit)

---

### peerDependencies (Framework Support)

**Not applicable:** PoseV has no peer dependencies (framework-agnostic)

---

## Release Checklist

### Before Release

- [ ] Update version in `package.json`
- [ ] Update `CHANGELOG.md` with changes
- [ ] Run tests: `npm run test` (100% passing)
- [ ] Run linter: `npm run lint` (no errors)
- [ ] Run type check: `npm run type-check` (strict mode)
- [ ] Verify bundle sizes: `npm run bundle:check` (under limits)
- [ ] Verify bundle minification: UMD min < 45 KB gzipped

### During Release

- [ ] Create git tag: `git tag v1.0.1`
- [ ] Run `npm publish` (pre-publish script runs tests)
- [ ] Verify on npm: `npm info posev`
- [ ] Verify on CDN: `https://cdn.jsdelivr.net/npm/posev@1.0.1`

### After Release

- [ ] Push git tag: `git push origin v1.0.1`
- [ ] Create GitHub release with changelog
- [ ] Update `CHANGELOG.md` with release date
- [ ] Announce release in documentation

---

## Version Lifecycle

### Stable (1.0.0)

- **Status:** Full support
- **Duration:** Until next major release
- **Updates:** Patch releases monthly (or as needed)
- **Security:** All updates within 7 days

### Long-Term Support (LTS)

- **Version:** Latest major (1.x.0)
- **Duration:** 12 months
- **Patch Policy:** Critical security only

### End of Life (EOL)

- **Support Ends:** 30 days after next major release
- **Final Recommendation:** Upgrade to latest version

---

## Specific API Versioning

### Schema Versioning (Movement JSON, Rig JSON)

**Pattern:** Separate from package version

**Movement JSON Schema:**
```json
{
  "schemaVersion": "1.0.0",
  "movements": [...]
}
```

**Rig JSON Schema:**
```json
{
  "schemaVersion": "1.0.0",
  "bones": [...]
}
```

**Migration Path:**

```typescript
// src/core/schema-versioning.ts
const SCHEMA_VERSIONS = {
  movement: {
    current: '1.0.0',
    migrations: {
      '1.0.0': 'Initial release',
      '2.0.0': (data) => migrateMovementV1toV2(data),
    },
  },
};
```

**Release Rule:** Schema version increments independently

- **Backward Compatible Schema Change:** Increment MINOR only
- **Breaking Schema Change:** Increment MAJOR, update package version

---

## Error Code Versioning

**Error Codes:** Never change existing codes (backward compatibility requirement)

**Rule:** Additive only

**Example:**
```typescript
// ✅ Acceptable in MINOR release
export const P_1004 = 'New error condition';

// ❌ Never do this (breaking change)
export const P_1001 = 'Modified error message'; // Already exists!
```

---

## Version Bumping Process

### Automatic (Recommended)

Use npm version helper:

```bash
# Patch release: 1.0.0 → 1.0.1
npm version patch

# Minor release: 1.0.0 → 1.1.0
npm version minor

# Major release: 1.0.0 → 2.0.0
npm version major

# Pre-release: 1.0.0 → 1.0.1-alpha.1
npm version prerelease --preid=alpha
```

**Automatic Actions:**
- Updates `package.json`
- Creates git commit
- Creates git tag
- Ready for `npm publish`

### Manual (If needed)

```bash
# Edit package.json version manually
# Then create tag
git tag v1.0.1
npm publish
```

---

## Communication

### Changelog Entry Format

**For each release, document in `CHANGELOG.md`:**

```markdown
## [1.1.0] - 2025-02-01

### Added
- New Canvas3D renderer for 3D skeletal visualization (#42)
- New Catmull-Rom interpolation for smooth motion (#38)
- Performance analytics API for monitoring (#45)

### Changed
- Improved Timeline seeking performance (+15% speed)
- Enhanced error messages with recovery suggestions

### Fixed
- Fix memory leak in resource manager (#40)
- Fix incorrect angle calculations for 360° rotations (#43)

### Deprecated
- `getMetrics()` is deprecated, use `getPerformanceMetrics()` instead
  - Will be removed in 2.0.0

### Security
- Update dependencies for security patches
```

---

## Version Query Commands

```bash
# Check current version
npm list posev

# Check version from npm registry
npm view posev version

# List all versions
npm view posev versions

# Check version in code
node -e "console.log(require('./package.json').version)"
```

---

## Exception Cases

### Security Issues

**Handling:** Immediate patch release, no waiting period

**Example:** `1.0.0` → `1.0.1` (security fix)

**Announcement:** GitHub security advisory

### Critical Bugs (Crashes, Data Loss)

**Handling:** Next release priority (patch or minor depending on fix)

**Communication:** Urgent notification to users

### Production Incidents

**Hotfix Release:** Patch release within 24 hours

**Example:** User reports crashing in 1.1.0
- Release `1.1.1` immediately
- Later include comprehensive fix in next minor release

---

## Version Matrix

| Version | Status | Node Min | End of Life |
|---------|--------|----------|-------------|
| 0.x.x   | EOL    | 18       | 2024-12    |
| 1.0.0   | LTS    | 18       | 2026-02    |
| 1.x.x   | Active | 18       | 2026-02    |
| 2.0.0   | —      | 20+      | TBD        |

---

## FAQs

**Q: Can I skip a version?**
A: No. Versions must increment sequentially. Always release `1.1.0` before `1.2.0`.

**Q: What if I made a mistake in a release?**
A: Deprecate with next release, provide migration guide, remove in next major.

**Q: How do I handle pre-releases?**
A: Use npm tag: `npm publish --tag beta` for 1.1.0-beta.1

**Q: Can I change minor version for breaking changes?**
A: No. Always use MAJOR for breaking changes. SemVer is strict.

**Q: Do I need to support old versions?**
A: No. Users should update. Provide clear migration guides.

---

## References

- **Semantic Versioning:** https://semver.org/
- **npm Versioning:** https://docs.npmjs.com/about-semantic-versioning
- **Package Lifecycle:** https://docs.npmjs.com/cli/v10/commands/npm-version
