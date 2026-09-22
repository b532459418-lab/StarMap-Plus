/**
 * Public entry of `@starmap/plus`.
 *
 * Everything exported here is the package API. The dev harness under
 * `src/dev/` is not exported and is not part of the library build.
 */

import packageJson from '../package.json' with { type: 'json' }

export type { PlusHost, PlusLocale } from './host.ts'
export type {
  PlusCapability,
  PlusDisposable,
  PlusExtension,
  PlusExtensionId,
} from './extension.ts'
export { definePlusExtension } from './extension.ts'
export type { PlusRegistry } from './registry.ts'
export { createPlusRegistry } from './registry.ts'
export { helloExtension } from './extensions/hello.ts'

/** Version of this package, read from package.json at build time. */
export const PLUS_VERSION: string = packageJson.version
