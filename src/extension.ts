/**
 * PlusExtension — the unit of functionality StarMap Plus ships.
 *
 * An extension is pure data plus one `activate` function. Nothing here does
 * I/O; the host passes in everything an extension needs. Erasable-only
 * TypeScript, same as StarMap Core.
 */

import type { PlusHost } from './host.ts'

/** Every Plus extension id is namespaced so it can never collide with Core. */
export type PlusExtensionId = `plus.${string}`

/**
 * The product areas StarMap Plus covers. Each extension declares exactly one.
 * `placeholder` exists only for the skeleton and the dev harness.
 */
export type PlusCapability =
  | 'placeholder'
  | 'ai.local'
  | 'intelligence.cross_layer'
  | 'search.semantic'
  | 'recommendation'
  | 'visualization.advanced'
  | 'schema.custom_layers'

/** Returned by `activate`; called when the host deactivates the extension. */
export type PlusDisposable = () => void

export interface PlusExtension {
  id: PlusExtensionId
  label: { zh: string; en: string }
  capability: PlusCapability
  /**
   * Semver range of StarMap Core this extension supports. Informational until
   * Core publishes `@starmap/core`; the registry does not enforce it yet.
   */
  requiresCore: string
  /** Wire the extension into the host. May return a dispose function. */
  activate: (host: PlusHost) => PlusDisposable | undefined
}

/** Identity helper that gives authors type checking and a single import. */
export const definePlusExtension = (extension: PlusExtension): PlusExtension => extension
