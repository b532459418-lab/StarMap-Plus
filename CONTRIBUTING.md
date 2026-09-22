# Contributing to StarMap Plus

Thanks for your interest. Before you open a pull request, please read this
whole page. StarMap Plus is source-available under the PolyForm Perimeter
License 1.0.1 and also licensed commercially, which makes the contribution
terms stricter than in StarMap Core.

## Contributor License Agreement (required)

Every contributor must agree to the [StarMap Plus CLA](CLA.md) before a pull
request can be merged. Sign it by adding this comment to your first pull
request:

> I have read the StarMap Plus CLA v0.1 and I agree to its terms.
> Signed: [your full name], [your GitHub username], [date]

Contributions made on behalf of a company need an Entity CLA; ask the
maintainer. Without a signed CLA the pull request stays open but is not merged.

## What belongs here, and what does not

StarMap is three parts. The test for placement is the same everywhere:

> Can a user, without creating an account and without a network connection,
> complete their whole personal world graph with local StarMap?

- If yes, the capability belongs in **StarMap Core**
  (<https://github.com/b532459418-lab/StarMap>, MIT), not here. Core is a
  complete product and keeps receiving real features: World Graph Core, Layer
  Engine, journeys, local editor, local data, import / export, Cesium map
  features, basic search, basic media management, plugin / Layer SDK, bug
  fixes, performance, accessibility, internationalization, UI improvements.
- **StarMap Plus** (this repository) holds advanced *local* features layered
  on top of Core: advanced local AI, cross-layer intelligence, semantic search,
  recommendations, advanced visualization.
- Network services (accounts, sync, sharing, collaboration, hosting, billing)
  belong to StarMap Cloud, which is private.

If a change would improve the base experience for every StarMap user, send it
to Core. Plus never forks or copies Core; it consumes Core through Core's
published API only, and lint rejects relative imports into a Core checkout.

## Development

```powershell
npm ci
npm run dev        # dev harness at http://127.0.0.1:5175/
npm run lint
npm test           # node --test over src/**/*.test.ts
npm run build      # type-check, then library build to dist/
```

Rules:

- Extension code under `src/` follows the same discipline as Core: pure
  functions, erasable-only TypeScript, no I/O in registry or extension
  definitions, explicit `.ts` extensions in relative imports so `node --test`
  can run files without a bundler.
- Every extension has a test. Every change to `src/host.ts`,
  `src/extension.ts`, or `src/registry.ts` needs a test.
- Do not add a dependency on Core until Core publishes `@starmap/core`. The
  `PlusHost` interface is the only contract for now.
- Never commit credentials, model weights, or personal data.

## Pull requests

- One bounded change per pull request. Describe what changed, why, and what
  you verified.
- Keep `README.md` and `README.zh.md` in sync when user-facing behavior
  changes.
- Third-party code must be compatible with distribution under both PolyForm
  Perimeter and a commercial license. Permissive licenses (MIT, BSD, Apache-2.0,
  ISC) are fine; copyleft code (GPL, AGPL, SSPL) is not accepted.

## Naming

The code license does not cover the StarMap or StarMap Plus names or logos.
See [TRADEMARK.md](TRADEMARK.md).
