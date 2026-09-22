<p align="center"><b>English</b> · <a href="README.zh.md">简体中文</a></p>

# StarMap Plus

Source-available advanced features for [StarMap](https://github.com/b532459418-lab/StarMap),
the open-source, local-first personal world graph and 3D world atlas.

StarMap Plus is the middle tier of the StarMap product line:

| Edition | License | Repository |
| --- | --- | --- |
| **StarMap** (Core / Community Edition) | MIT | [b532459418-lab/StarMap](https://github.com/b532459418-lab/StarMap) |
| **StarMap Plus** (this repository) | [PolyForm Perimeter 1.0.1](LICENSE.md) + [commercial license](COMMERCIAL.md) | [b532459418-lab/StarMap-Plus](https://github.com/b532459418-lab/StarMap-Plus) |
| **StarMap Cloud** | Proprietary | Private |

Core is a complete product on its own. Plus adds the parts that make it *more
convenient and more intelligent*, still running locally on the user's machine.
Network services live in Cloud.

## Status

`0.1.0` is a **runnable skeleton**. It contains the extension model, a
registry, one placeholder extension, tests, a dev harness, and the legal
files. It does not yet contain product features, and it does not yet depend on
StarMap Core: the World Graph Core Model RFC in Core is not final, so Plus
talks to Core only through the small `PlusHost` interface in `src/host.ts`.
When Core publishes `@starmap/core`, that interface will be replaced by the
real adapter and layer APIs.

## What will live here

- **Advanced local AI**, for example turning a folder of photos into a
  journey, or recognizing places, people, and events automatically.
- **Cross-layer intelligence** across travel, film, music, places, and people.
- **Semantic search** and embedding-based retrieval.
- **AI recommendations** for the next places to go.
- **Advanced visualization**: story mode, timeline movies, generated yearly
  maps, graph visualization.

What will *not* live here: anything a user needs to complete their personal
world graph locally without an account or network. That goes to Core under
MIT. Accounts, sync, sharing, and hosting go to Cloud.

## Quick start

Requirements: Node.js 24 or later and npm.

```powershell
git clone https://github.com/b532459418-lab/StarMap-Plus.git
cd StarMap-Plus
npm ci
npm run dev
```

Open `http://127.0.0.1:5175/`. The dev harness lists the registered
extensions and lets you activate them against a fake host so you can see the
lifecycle work.

```powershell
npm run lint
npm test
npm run build      # library build to dist/starmap-plus.js
```

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/host.ts` | `PlusHost`: the surface Core exposes to Plus. Intentionally tiny until the RFC is final. |
| `src/extension.ts` | `PlusExtension`, capability names, and `definePlusExtension()`. |
| `src/registry.ts` | `createPlusRegistry()`: register, list, look up, and activate extensions with ordered disposal. |
| `src/extensions/` | Extensions. `hello.ts` is a placeholder that proves the lifecycle. |
| `src/index.ts` | Public entry of the `@starmap/plus` package. |
| `src/dev/` | React dev harness. Not part of the library build. |
| `src/**/*.test.ts` | Tests, run by plain `node --test`. |

## License

StarMap Plus is licensed under the
[PolyForm Perimeter License 1.0.1](LICENSE.md). In short: any purpose is
permitted, including internal commercial use, modification, and self-hosting,
except providing to others a product that competes with this software. Uses
not permitted under PolyForm Perimeter 1.0.1 may be available under a separate
commercial license; see [COMMERCIAL.md](COMMERCIAL.md).

Perimeter is source-available, not OSI open source, because it restricts one
field of use. The MIT-licensed StarMap Core is the open-source part of the
product line, and nothing here changes its license.

- Required Notice and relationship to Core: [NOTICE.md](NOTICE.md)
- Contributing and the CLA: [CONTRIBUTING.md](CONTRIBUTING.md), [CLA.md](CLA.md)
- Name and logo policy: [TRADEMARK.md](TRADEMARK.md)
