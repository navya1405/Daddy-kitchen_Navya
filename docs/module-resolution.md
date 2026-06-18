# Module Resolution Strategy

## Decision

All internal packages use **source exports** with `moduleResolution: "Bundler"`.

Packages export raw TypeScript source. Consumers transpile it themselves:

- `apps/web` via Next.js (`transpilePackages`)
- `apps/api` via `tsx`

No package produces a `dist/` for consumption. No build step is required before `dev`.

## Why source exports

- All internal packages are `"private": true` — never published to npm
- Both consumers already transpile TypeScript natively
- Zero cold-start latency — no `^build` dependency chain before dev
- No stale dist artifacts to debug
- Matches Turborepo's official "Just-in-Time Packages" recommendation
- Same strategy used by cal.com, create-t3-turbo, and `create-turbo` defaults

## Rules

### Package exports

Point `exports` directly at TypeScript source:

```json
{
  "exports": {
    ".": {
      "types": "./src/index.ts",
      "default": "./src/index.ts"
    }
  }
}
```

### tsconfig

All packages and apps override the base `node.json` config with Bundler resolution:

```json
{
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "Bundler"
  }
}
```

The base config (`packages/typescript-config/node.json`) uses `NodeNext`, but every package and app overrides to `Bundler`. The base is kept as-is for potential future non-bundler consumers.

### Relative imports

Use **extensionless** relative imports inside all source-exported packages:

```ts
// correct
import { foo } from "./utils";
import { Bar } from "../schemas/bar";

// wrong — do not use .js extensions
import { foo } from "./utils.js";
```

`.js` extensions are a NodeNext convention for compiled output. Since we export raw source consumed by bundlers, extensionless imports are correct.

### Package imports

Import workspace packages by their package name, never by relative path:

```ts
// correct
import { prisma } from "@repo/db";
import { MarketSchema } from "@repo/shared";

// wrong — never cross package boundaries with ../
import { prisma } from "../../packages/db/src/client";
```

## Package summary

| Package        | Exports            | moduleResolution          | Build step              |
| -------------- | ------------------ | ------------------------- | ----------------------- |
| `@repo/shared` | `./src/index.ts`   | Bundler                   | typecheck only          |
| `@repo/config` | `./src/index.ts`   | Bundler                   | typecheck only          |
| `@repo/db`     | `./src/index.ts`   | Bundler                   | typecheck only          |
| `@repo/api`    | app (not consumed) | Bundler                   | tsup (production)       |
| `@repo/web`    | app (not consumed) | Bundler (via nextjs.json) | next build (production) |

## Future considerations

If editor type-checking performance degrades as the codebase grows, add `emitDeclarationOnly` builds to heavy packages (like `@repo/db`) following the create-t3-turbo pattern:

```json
{
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./src/index.ts"
    }
  }
}
```

This pre-emits `.d.ts` files for IDE speed while keeping runtime on raw source. Not needed now.
