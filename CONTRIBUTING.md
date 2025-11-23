# Contributing to PoseV

Thank you for your interest in contributing to PoseV! This document provides guidelines and setup instructions.

## Developer Setup

### Prerequisites
- Node.js 18+ 
- npm 9+
- Git

### Installation

```bash
# Clone repository
git clone https://github.com/posev/posev.git
cd posev

# Install dependencies
npm install

# Verify setup
npm run type-check
npm run lint
npm test
```

## Development Workflow

### Building

```bash
# Watch mode (auto-rebuild on changes)
npm run dev

# Single build
npm run build

# Check bundle size
npm run size-check
```

### Testing

```bash
# Run tests once
npm test

# Watch mode
npm test:watch

# With coverage report
npm test:coverage

# Open UI dashboard
npm test:ui
```

### Linting & Formatting

```bash
# Check code style
npm run lint

# Auto-fix style issues
npm run lint:fix

# Format with Prettier
npm run format

# Check formatting without changes
npm run format:check
```

## Code Style

- **Language**: TypeScript strict mode
- **Indentation**: 2 spaces
- **Line length**: 100 characters max
- **Quotes**: Single quotes
- **Semicolons**: Required
- **Trailing commas**: ES5 style

Use `npm run format` to auto-fix all style issues.

## Architecture Guidelines

### SOLID Principles

1. **Single Responsibility** — Each module has one reason to change
2. **Open/Closed** — Open for extension (plugins), closed for modification
3. **Liskov Substitution** — Plugins implement consistent interface
4. **Interface Segregation** — Focused, minimal interfaces
5. **Dependency Inversion** — Depend on abstractions, not implementations

### Module Organization

```
src/
├── core/           # Engine and types (public API)
├── state-machine/  # FSM implementation
├── plugin/         # Plugin system
├── event/          # Event emitter
├── asset/          # Asset loading and caching
├── animation/      # Animation engine (future)
├── rig/            # Rig management (future)
├── error/          # Error handling (future)
├── debug/          # Profiling and debug (future)
└── utils/          # Utilities (future)
```

Each module contains:
- `module-name.ts` — Main implementation
- `types.ts` — TypeScript interfaces
- `__tests__/` — Unit tests

## Type Safety

All code must:
- Have explicit return types on functions
- Have explicit parameter types
- Pass `npm run type-check` without errors
- Have no `any` types (use `unknown` if needed)

## Testing Requirements

- Minimum 80% code coverage
- Unit tests for all public methods
- Integration tests for key flows
- No console.log in tests (use assertions)

### Test Template

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { MyModule } from './my-module';

describe('MyModule', () => {
  let instance: MyModule;

  beforeEach(() => {
    instance = new MyModule();
  });

  it('should do something', () => {
    const result = instance.method();
    expect(result).toBe(expected);
  });

  it('should throw on invalid input', () => {
    expect(() => instance.method(invalid)).toThrow();
  });
});
```

## Pull Request Process

1. **Fork** the repository
2. **Branch** from `main` with descriptive name:
   - `feature/plugin-system` for new features
   - `fix/state-transition-bug` for bugs
   - `docs/api-guide` for documentation
3. **Commit** with clear messages (present tense):
   - ✅ "Add state machine with FSM validation"
   - ❌ "Added state machine code"
4. **Test** locally: `npm test && npm run lint`
5. **Push** to your fork
6. **Create Pull Request** with:
   - Clear title and description
   - Reference to any related issues
   - Screenshots for UI changes
   - Performance implications if any

### PR Checklist
- [ ] Code follows style guide (run `npm run format`)
- [ ] Tests pass (`npm test`)
- [ ] Type checks pass (`npm run type-check`)
- [ ] Linting passes (`npm run lint`)
- [ ] Documentation updated if needed
- [ ] No console.log or debug code
- [ ] Commit messages are clear

## Issue Reporting

### Bug Reports
Include:
- Minimal reproduction code
- Expected vs actual behavior
- Environment (Node.js version, browser, etc.)
- Error stack trace

### Feature Requests
Include:
- Use case and benefit
- Proposed API/interface
- Alternative solutions considered

## Performance Considerations

- Keep core bundle ≤45KB gzipped
- Profile before and after changes (use `npm run size-check`)
- Avoid adding dependencies without justification
- Use async operations for I/O (don't block)

## Security

- Never use `eval()` or `Function()`
- Sanitize all external input
- Validate all parsed JSON
- Document security implications of changes
- Run security audits: `npm audit`

## Documentation

- Update JSDoc comments on public APIs
- Update relevant markdown files in `/docs`
- Include usage examples for new features
- Document breaking changes

## Questions?

- Check existing issues: https://github.com/posev/posev/issues
- Create a discussion: https://github.com/posev/posev/discussions
- Email: team@posev.dev

---

**Thank you for contributing to PoseV!** 🚀
