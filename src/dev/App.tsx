/**
 * Dev harness. Registers every extension, shows the registry, and lets you
 * activate / dispose them against a fake host so the lifecycle is visible.
 * Not part of the library build.
 */

import { useMemo, useRef, useState } from 'react'

import type { PlusDisposable, PlusHost, PlusLocale } from '../index.ts'
import { PLUS_VERSION, createPlusRegistry, helloExtension } from '../index.ts'

const styles = {
  page: { maxWidth: 760, margin: '0 auto', padding: '32px 16px' },
  card: {
    background: 'var(--panel)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  muted: { color: 'var(--muted)' },
  button: {
    background: 'var(--accent)',
    color: '#fff',
    border: 0,
    borderRadius: 8,
    padding: '8px 14px',
    marginRight: 8,
    cursor: 'pointer',
  },
  log: {
    background: '#0b1020',
    borderRadius: 8,
    padding: 12,
    minHeight: 80,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 13,
    whiteSpace: 'pre-wrap' as const,
  },
} satisfies Record<string, React.CSSProperties>

export function App() {
  const registry = useMemo(() => {
    const created = createPlusRegistry()
    created.register(helloExtension)
    return created
  }, [])

  const [locale, setLocale] = useState<PlusLocale>('en')
  const [lines, setLines] = useState<string[]>([])
  const disposeRef = useRef<PlusDisposable | null>(null)
  const [active, setActive] = useState(false)

  const host: PlusHost = useMemo(
    () => ({
      coreVersion: '0.4.0-dev',
      locale,
      log: (message) => setLines((previous) => [...previous, message]),
    }),
    [locale],
  )

  const activate = () => {
    if (disposeRef.current) return
    disposeRef.current = registry.activateAll(host)
    setActive(true)
  }

  const dispose = () => {
    disposeRef.current?.()
    disposeRef.current = null
    setActive(false)
  }

  return (
    <main style={styles.page}>
      <h1 style={{ marginBottom: 4 }}>StarMap Plus</h1>
      <p style={styles.muted}>
        dev harness · package {PLUS_VERSION} · fake host {host.coreVersion}
      </p>

      <section style={styles.card} aria-label="registered extensions">
        <h2 style={{ marginTop: 0 }}>Registered extensions</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={styles.muted}>
              <th align="left">id</th>
              <th align="left">label</th>
              <th align="left">capability</th>
              <th align="left">requires core</th>
            </tr>
          </thead>
          <tbody>
            {registry.list().map((extension) => (
              <tr key={extension.id}>
                <td><code>{extension.id}</code></td>
                <td>{extension.label[locale]}</td>
                <td>{extension.capability}</td>
                <td>{extension.requiresCore}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={styles.card} aria-label="lifecycle">
        <h2 style={{ marginTop: 0 }}>Lifecycle</h2>
        <p style={styles.muted}>
          Host locale:{' '}
          <select
            value={locale}
            disabled={active}
            onChange={(event) => setLocale(event.target.value as PlusLocale)}
          >
            <option value="en">en</option>
            <option value="zh">zh</option>
          </select>
        </p>
        <button type="button" style={styles.button} onClick={activate} disabled={active}>
          Activate all
        </button>
        <button type="button" style={styles.button} onClick={dispose} disabled={!active}>
          Dispose
        </button>
        <button type="button" style={styles.button} onClick={() => setLines([])}>
          Clear log
        </button>
        <p style={{ ...styles.muted, marginBottom: 4 }}>
          Status: {active ? 'active' : 'idle'}
        </p>
        <pre style={styles.log} aria-label="host log">{lines.join('\n') || '(host log is empty)'}</pre>
      </section>
    </main>
  )
}
