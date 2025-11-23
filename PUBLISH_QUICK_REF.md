# PoseV npm Publication — Quick Reference Card

## 📦 Publish to npm in 5 Steps

```bash
# Step 1: Setup (one-time)
npm adduser

# Step 2: Verify
npm run release:check

# Step 3: Check bundle sizes
npm run bundle:check

# Step 4: Publish
npm publish

# Step 5: Verify
npm view posev
```

---

## 🔄 Semantic Versioning Commands

```bash
# Bug fixes, security patches (1.0.0 → 1.0.1)
npm version patch
npm publish

# New features, additions (1.0.0 → 1.1.0)
npm version minor
npm publish

# Breaking changes (1.0.0 → 2.0.0)
npm version major
npm publish

# Pre-release (1.0.0 → 1.0.1-beta.1)
npm version prerelease --preid=beta
npm publish
```

---

## 🧪 Quality Checks

```bash
# All-in-one pre-release check
npm run release:check

# Individual checks
npm run lint              # ESLint
npm run type-check        # TypeScript strict
npm run test              # 86 unit tests
npm run bundle:check      # Size limits
npm run build             # Build all formats
```

---

## 📊 Bundle Analysis

```bash
# Detailed statistics
npm run dist:stats

# Bundle breakdown
npm run bundle:analyze

# Size comparison
npm run bundle:check
```

---

## 📁 What Gets Published

**Included:**
- `dist/` (all 4 formats + sourcemaps + types)
- `README.md`, `LICENSE`, `CHANGELOG.md`

**Excluded** (via `.npmignore`):
- `src/`, tests, config, docs

---

## 🔗 Entry Points

```javascript
// ESM (recommended)
import { PoseVCore } from 'posev';

// CommonJS
const { PoseVCore } = require('posev');

// UMD (browser)
<script src="https://cdn.jsdelivr.net/npm/posev@1.0.0/dist/posev.umd.min.js"></script>
```

---

## 📚 Documentation Map

| Document | Purpose | Size |
|----------|---------|------|
| **PUBLISHING.md** | Step-by-step guide | 10 KB |
| **SEMVER.md** | Version rules | 9.8 KB |
| **NPM_READY.md** | Complete summary | 11 KB |
| **README.md** | User guide | (existing) |
| **ARCHITECTURE.md** | Technical guide | (existing) |

---

## 🎯 Bundle Size Status

| Format | Size | Limit | Status |
|--------|------|-------|--------|
| ESM | 24.2 KB | 50 KB | ✅ 48% |
| CJS | 25.1 KB | 55 KB | ✅ 46% |
| UMD | 28.5 KB | 60 KB | ✅ 48% |
| UMD-min | 13.7 KB | 45 KB | ✅ 30% |

---

## ⚠️ Troubleshooting

**"Not authorized"**
```bash
npm logout && npm login
```

**"Version already published"**
```bash
npm version patch && npm publish
```

**"2FA required"**
```bash
# Enter OTP from authenticator app when prompted
npm publish
```

**"Build failed"**
```bash
npm run release:check  # See which step failed
```

---

## 🔒 Security

- Enable 2FA: `npm profile enable-2fa auth-and-writes`
- Monitor: `npm info posev` (monthly)
- Audit: `npm audit` (with each release)

---

## 📱 Framework Support

```javascript
// Vanilla JS
import { PoseVCore } from 'posev';

// Vue 3 + wrapper
import { usePoseV } from 'posev-vue';

// React + custom hook
import { PoseVCore } from 'posev';
```

---

## 📞 Key Links

- **npm Package:** https://www.npmjs.com/package/posev
- **GitHub:** https://github.com/posev/posev
- **CDN (jsdelivr):** https://cdn.jsdelivr.net/npm/posev
- **npm Docs:** https://docs.npmjs.com/

---

## ✅ Pre-Publish Checklist

- [ ] Run `npm run release:check` (passes)
- [ ] Run `npm run bundle:check` (all OK)
- [ ] Updated `CHANGELOG.md`
- [ ] Git repo clean (`git status`)
- [ ] Logged in (`npm whoami`)

---

## 📈 Post-Publish Steps

1. Verify: `npm view posev`
2. Test: `npm install posev` (in new project)
3. Check CDN: `curl https://cdn.jsdelivr.net/npm/posev@1.0.0/dist/posev.umd.min.js`
4. Monitor: https://www.npmjs.com/package/posev
5. Announce: GitHub release + social media

---

## 🚀 You Are Ready!

All files configured. Time to publish:

```bash
npm publish
```

Questions? See **PUBLISHING.md** for detailed guide.
