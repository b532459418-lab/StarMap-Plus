<p align="center"><b>English</b> · <a href="README.zh.md">简体中文</a></p>

# StarMap Plus

Source-available advanced features for [StarMap](https://github.com/b532459418-lab/StarMap),
the open-source, local-first personal world graph and 3D world atlas.

StarMap Plus provides optional local extensions for StarMap Core.

| Edition | License | Repository |
| --- | --- | --- |
| **StarMap** (Core / Community Edition) | MIT | [b532459418-lab/StarMap](https://github.com/b532459418-lab/StarMap) |
| **StarMap Plus** (this repository) | [PolyForm Perimeter 1.0.1](LICENSE.md) + [commercial license](COMMERCIAL.md) | [b532459418-lab/StarMap-Plus](https://github.com/b532459418-lab/StarMap-Plus) |
| **StarMap Cloud** | Proprietary | Private |

Local editing and data exchange belong to Core. Plus extensions run on the user’s machine. StarMap Cloud handles hosted services and subscriptions separately.

## Status

The package version is `0.1.0`. This checkout exposes its extension registry
and controllers through [src/index.ts](src/index.ts). The development page
runs them against a sample host and sample records.

- [World Graph Loop](src/extensions/worldGraphLoop.ts) works with a local
  snapshot of related entities.
- [Custom Layers & Schema](src/extensions/customLayersSchema.ts) validates
  records and handles schema changes and exports for the extension.
- [Commercial inquiries](src/commercial/inquiry.ts) classify a proposed use
  and prepare a request for review. Generating a request grants no rights.

The integration surface is [PlusHost](src/host.ts). The development page
illustrates the extension APIs. It does not demonstrate integration with a
released client or provide a Cloud subscription.

## Quick start

Requirements: Node.js 24 or later and npm.

```powershell
git clone https://github.com/b532459418-lab/StarMap-Plus.git
cd StarMap-Plus
npm ci
npm run dev
```

Open `http://127.0.0.1:5175/` to try the registered extensions with the
sample host or preview a commercial inquiry.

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
| `src/extensions/` | World Graph Loop, Custom Layers & Schema and the `hello.ts` lifecycle example. |
| `src/commercial/` | Inquiry validation, scenario classification and request preparation. |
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
