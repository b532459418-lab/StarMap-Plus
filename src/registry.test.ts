/**
 * Registry lifecycle tests. Run with `npm test` (plain `node --test`, no bundler).
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { definePlusExtension } from './extension.ts'
import { helloExtension } from './extensions/hello.ts'
import type { PlusHost } from './host.ts'
import { createPlusRegistry } from './registry.ts'

const fakeHost = () => {
  const lines: string[] = []
  const host: PlusHost = {
    coreVersion: '0.4.0',
    locale: 'en',
    log: (message) => {
      lines.push(message)
    },
  }
  return { host, lines }
}

test('registers and lists extensions in registration order', () => {
  const registry = createPlusRegistry()
  const second = definePlusExtension({
    id: 'plus.second',
    label: { zh: '二', en: 'Second' },
    capability: 'placeholder',
    requiresCore: '>=0.4.0',
    activate: () => undefined,
  })

  registry.register(helloExtension)
  registry.register(second)

  assert.deepEqual(
    registry.list().map((extension) => extension.id),
    ['plus.hello', 'plus.second'],
  )
  assert.equal(registry.get('plus.hello'), helloExtension)
  assert.equal(registry.get('plus.missing'), undefined)
})

test('rejects a duplicate id instead of replacing it', () => {
  const registry = createPlusRegistry()
  registry.register(helloExtension)
  assert.throws(() => registry.register(helloExtension), /already registered/)
  assert.equal(registry.list().length, 1)
})

test('list() returns a copy; the registry cannot be mutated from outside', () => {
  const registry = createPlusRegistry()
  registry.register(helloExtension)
  const snapshot = registry.list() as unknown[]
  snapshot.length = 0
  assert.equal(registry.list().length, 1)
})

test('activateAll activates in order and disposes in reverse order', () => {
  const registry = createPlusRegistry()
  const { host, lines } = fakeHost()
  const order: string[] = []
  const make = (name: string) =>
    definePlusExtension({
      id: `plus.${name}`,
      label: { zh: name, en: name },
      capability: 'placeholder',
      requiresCore: '>=0.4.0',
      activate: () => {
        order.push(`activate ${name}`)
        return () => {
          order.push(`dispose ${name}`)
        }
      },
    })

  registry.register(make('a'))
  registry.register(make('b'))
  registry.register(helloExtension)

  const dispose = registry.activateAll(host)
  assert.deepEqual(order, ['activate a', 'activate b'])
  assert.equal(lines.length, 1)
  assert.match(lines[0], /plus\.hello activated inside StarMap Core 0\.4\.0 \(en\)/)

  dispose()
  assert.deepEqual(order, ['activate a', 'activate b', 'dispose b', 'dispose a'])
  assert.deepEqual(lines.at(-1), 'plus.hello disposed')

  // Disposing twice is a no-op, not a double teardown.
  dispose()
  assert.equal(order.length, 4)
})

test('extensions that return no disposer are activated but skipped on dispose', () => {
  const registry = createPlusRegistry()
  const { host } = fakeHost()
  let activated = 0
  registry.register(
    definePlusExtension({
      id: 'plus.no-disposer',
      label: { zh: '无', en: 'None' },
      capability: 'placeholder',
      requiresCore: '>=0.4.0',
      activate: () => {
        activated += 1
        return undefined
      },
    }),
  )
  const dispose = registry.activateAll(host)
  assert.equal(activated, 1)
  assert.doesNotThrow(dispose)
})
