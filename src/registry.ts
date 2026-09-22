/**
 * Plus registry — holds extensions and drives their lifecycle.
 *
 * Unlike Core's `officialLayers`, this registry has a runtime `register`,
 * because Plus is the place where optional capabilities are switched on.
 * Rules:
 *  - ids are unique; registering a duplicate throws instead of replacing;
 *  - `activateAll` activates in registration order and returns one dispose
 *    function that disposes in reverse order, so later extensions that built
 *    on earlier ones are torn down first;
 *  - the registry itself never touches I/O; everything goes through the host.
 */

import type { PlusDisposable, PlusExtension, PlusExtensionId } from './extension.ts'
import type { PlusHost } from './host.ts'

export interface PlusRegistry {
  register: (extension: PlusExtension) => void
  list: () => readonly PlusExtension[]
  get: (id: PlusExtensionId) => PlusExtension | undefined
  /** Activates every registered extension. Returns a single dispose function. */
  activateAll: (host: PlusHost) => PlusDisposable
}

export const createPlusRegistry = (): PlusRegistry => {
  const extensions = new Map<PlusExtensionId, PlusExtension>()

  const register = (extension: PlusExtension) => {
    if (extensions.has(extension.id)) {
      throw new Error(`StarMap Plus: extension "${extension.id}" is already registered.`)
    }
    extensions.set(extension.id, extension)
  }

  const list = (): readonly PlusExtension[] => [...extensions.values()]

  const get = (id: PlusExtensionId) => extensions.get(id)

  const activateAll = (host: PlusHost): PlusDisposable => {
    const disposers: PlusDisposable[] = []
    for (const extension of extensions.values()) {
      const dispose = extension.activate(host)
      if (dispose) disposers.push(dispose)
    }
    return () => {
      for (const dispose of disposers.reverse()) dispose()
      disposers.length = 0
    }
  }

  return { register, list, get, activateAll }
}
