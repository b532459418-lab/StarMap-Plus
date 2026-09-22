/**
 * PlusHost — the surface StarMap Core exposes to Plus extensions.
 *
 * Deliberately tiny. The World Graph Core Model RFC in StarMap Core is not
 * final, so Plus must not depend on Core's types yet. When Core publishes
 * `@starmap/core`, this interface is replaced by the real adapter and layer
 * APIs and extensions receive the World Graph through it. Until then, the only
 * things an extension may assume about its host are listed here.
 *
 * Same discipline as Core: erasable-only TypeScript (type / interface only),
 * no I/O, no module-level state, so `node --test` can load this file directly.
 */

export type PlusLocale = 'zh' | 'en'

export interface PlusHost {
  /** Semver of the StarMap Core the extension is running inside. */
  readonly coreVersion: string
  /** UI language the host is currently showing. */
  readonly locale: PlusLocale
  /** Host-provided logger; extensions never write to console directly. */
  log: (message: string) => void
}
