/**
 * Dev harness. Registers every Plus extension, lets you activate/dispose them,
 * and exercises both the V1.0 World Graph Loop and V1.1+ Custom Layers & Schema Engine.
 * Not part of the library build.
 */

import { useMemo, useRef, useState } from 'react'

import type {
  CommercialInquiryInput,
  CommercialInquiryResult,
  CustomLayerSchemaController,
  PlusDisposable,
  PlusHost,
  PlusLocale,
  PlusShareViewerRole,
  PlusViewMode,
  PlusWorldSnapshot,
  WorldGraphLoopController,
} from '../index.ts'
import {
  CUSTOM_LAYERS_SERVICE_ID,
  PLUS_VERSION,
  WORLD_GRAPH_LOOP_SERVICE_ID,
  createCommercialInquirySubmission,
  createPlusRegistry,
  customLayersSchemaExtension,
  helloExtension,
  worldGraphLoopExtension,
} from '../index.ts'

const DEMO_WORLD: PlusWorldSnapshot = {
  entities: [
    {
      id: 'place:reykjavik',
      type: 'place',
      subtype: 'city',
      title: { default: 'Reykjavik', zh: '雷克雅未克', en: 'Reykjavik' },
      summary: '冰岛极光与 360° 全景启程地',
      tags: ['iceland', 'aurora'],
      mediaKinds: ['photo', 'pano360'],
      visibility: 'public',
      createdAt: '2026-10-12T20:00:00Z',
      updatedAt: '2026-10-12T20:00:00Z',
    },
    {
      id: 'place:stykkisholmur',
      type: 'place',
      subtype: 'city',
      title: { default: 'Stykkisholmur', zh: '斯蒂基斯霍尔米', en: 'Stykkisholmur' },
      summary: '斯奈山半岛海港，电影取景地',
      tags: ['iceland', 'cinema'],
      mediaKinds: ['photo', 'note'],
      visibility: 'friends',
      createdAt: '2026-10-15T14:30:00Z',
      updatedAt: '2026-10-15T14:30:00Z',
    },
    {
      id: 'film:walter-mitty',
      type: 'film',
      title: {
        default: 'The Secret Life of Walter Mitty',
        zh: '白日梦想家',
        en: 'The Secret Life of Walter Mitty',
      },
      summary: '无地理坐标的电影实体，经关系投影到地图',
      tags: ['cinema', 'inspiration'],
      mediaKinds: ['note', 'link'],
      visibility: 'public',
      createdAt: '2026-09-20T12:00:00Z',
      updatedAt: '2026-09-20T12:00:00Z',
    },
    {
      id: 'note:private-home',
      type: 'place',
      title: { default: 'Private Studio', zh: '私人工作室', en: 'Private Studio' },
      summary: '仅本人可见，分享时自动剥离',
      tags: ['private'],
      mediaKinds: ['note'],
      visibility: 'private',
      createdAt: '2026-10-01T08:00:00Z',
      updatedAt: '2026-10-01T08:00:00Z',
    },
  ],
  anchors: [
    { id: 'a1', entityId: 'place:reykjavik', kind: 'location', lat: 64.1466, lng: -21.9426, placeLabel: 'Hallgrimskirkja', precision: 'exact' },
    { id: 'a2', entityId: 'place:stykkisholmur', kind: 'location', lat: 65.0751, lng: -22.7297, placeLabel: 'Harbor Pier', precision: 'exact' },
    { id: 'a3', entityId: 'note:private-home', kind: 'location', lat: 31.2304, lng: 121.4737, placeLabel: 'Home', precision: 'exact' },
    { id: 'a4', entityId: 'film:walter-mitty', kind: 'event', precision: 'hidden', startedAt: '2026-10-14T21:00:00Z' },
  ],
  memberships: [
    { entityId: 'place:reykjavik', layerId: 'travel', addedBy: 'user', addedAt: '2026-10-12T20:00:00Z' },
    { entityId: 'place:stykkisholmur', layerId: 'travel', addedBy: 'user', addedAt: '2026-10-15T14:30:00Z' },
    { entityId: 'place:stykkisholmur', layerId: 'cinema', addedBy: 'user', addedAt: '2026-10-15T14:31:00Z' },
    { entityId: 'film:walter-mitty', layerId: 'cinema', addedBy: 'user', addedAt: '2026-09-20T12:00:00Z' },
    { entityId: 'note:private-home', layerId: 'life', addedBy: 'user', addedAt: '2026-10-01T08:00:00Z' },
  ],
  relations: [
    { id: 'r1', fromId: 'film:walter-mitty', toId: 'place:stykkisholmur', type: 'filmed_in', provenance: 'user', createdAt: '2026-10-15T15:00:00Z' },
    { id: 'r2', fromId: 'film:walter-mitty', toId: 'place:reykjavik', type: 'inspired', provenance: 'ai_suggested', confirmed: false, createdAt: '2026-10-15T16:00:00Z' },
  ],
}

const styles = {
  page: { maxWidth: 940, margin: '0 auto', padding: '32px 16px' },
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
    padding: '7px 13px',
    marginRight: 8,
    cursor: 'pointer',
  },
  input: {
    padding: '7px 10px',
    borderRadius: 8,
    border: '1px solid #334155',
    background: '#0b1020',
    color: '#fff',
    marginRight: 8,
  },
  log: {
    background: '#0b1020',
    borderRadius: 8,
    padding: 12,
    minHeight: 80,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 12.5,
    whiteSpace: 'pre-wrap' as const,
  },
} satisfies Record<string, React.CSSProperties>

export function App() {
  const registry = useMemo(() => {
    const created = createPlusRegistry()
    created.register(helloExtension)
    created.register(worldGraphLoopExtension)
    created.register(customLayersSchemaExtension)
    return created
  }, [])

  const [locale, setLocale] = useState<PlusLocale>('zh')
  const [lines, setLines] = useState<string[]>([])
  const disposeRef = useRef<PlusDisposable | null>(null)
  const [controller, setController] = useState<WorldGraphLoopController | null>(null)
  const [customController, setCustomController] = useState<CustomLayerSchemaController | null>(null)
  const [active, setActive] = useState(false)
  const [view, setView] = useState<PlusViewMode>('map')
  const [viewerRole, setViewerRole] = useState<PlusShareViewerRole>('owner')
  const [searchText, setSearchText] = useState('')
  const [tick, setTick] = useState(0)
  const [inquiryInput, setInquiryInput] = useState<CommercialInquiryInput>({
    organizationName: 'Nordic Field Studio',
    contactName: 'Alex Chen',
    contactEmail: 'alex@nordic-field.example',
    region: 'EU / Global',
    productName: 'FieldAtlas OEM',
    productSummary: 'Bundled 3D spatial workspace delivered to enterprise design clients.',
    deliveryAudience: 'named_enterprise_clients',
    deliveryModel: 'desktop_bundle',
    flags: {
      distributesToThirdParties: true,
      competesWithPlus: false,
      whiteLabelOrOem: true,
      needsSublicense: false,
      needsTrademarkRights: false,
      retainsPerimeterNotice: true,
    },
    brandingNeed: 'white_label_own_brand',
    supportNeed: 'business_sla',
    estimatedUsers: 200,
    needsCloudHosting: false,
  })
  const [inquiryResult, setInquiryResult] = useState<CommercialInquiryResult | null>(null)

  const host: PlusHost = useMemo(
    () => ({
      coreVersion: '0.6.0-dev',
      locale,
      log: (message) => setLines((previous) => [...previous, message]),
      worldGraph: {
        getSnapshot: () => DEMO_WORLD,
        navigate: (target) => {
          setView(target.view)
          setLines((prev) => [...prev, `[nav] view=${target.view} entity=${target.entityId ?? '-'} mapAnchor=${target.resolvedMapAnchorEntityId ?? '-'}`])
        },
        provideService: (serviceId, service) => {
          if (serviceId === WORLD_GRAPH_LOOP_SERVICE_ID) {
            setController(service as WorldGraphLoopController)
          }
          return () => {
            setController(null)
          }
        },
      },
      customLayers: {
        provideService: (serviceId, service) => {
          if (serviceId === CUSTOM_LAYERS_SERVICE_ID) {
            setCustomController(service as CustomLayerSchemaController)
          }
          return () => {
            setCustomController(null)
          }
        },
      },
    }),
    [locale],
  )

  const activate = () => {
    if (disposeRef.current) return
    disposeRef.current = registry.activateAll(host)
    setActive(true)
    setTick((n) => n + 1)
  }

  const dispose = () => {
    disposeRef.current?.()
    disposeRef.current = null
    setActive(false)
    setTick((n) => n + 1)
  }

  const activeController = active ? controller : null
  const activeCustom = active ? customController : null
  const shareBundle = activeController
    ? activeController.buildShareBundle({
        viewerRole,
        maxPrecision: viewerRole === 'owner' ? 'exact' : 'city',
      })
    : null
  const searchHits = activeController
    ? activeController.search({
        text: searchText,
        viewer: { viewerRole, maxPrecision: viewerRole === 'owner' ? 'exact' : 'city' },
      })
    : []

  const seedCoffeeDemo = () => {
    if (!activeCustom || activeCustom.getLayer('custom.specialty_coffee')) return
    activeCustom.createLayer({
      id: 'custom.specialty_coffee',
      name: { default: 'Specialty Coffee', zh: '精品咖啡烘焙图谱', en: 'Specialty Coffee' },
      locationMode: 'required',
      strictFields: true,
      fields: [
        { key: 'roast', label: { default: 'Roast', zh: '烘焙度' }, type: 'enum', required: true, options: ['light', 'medium', 'dark'] },
        { key: 'score', label: { default: 'Score', zh: '评分' }, type: 'rating', required: true, min: 1, max: 5, step: 0.5 },
      ],
    })
    activeCustom.upsertRecord({
      id: 'rec:rek',
      layerId: 'custom.specialty_coffee',
      title: 'Reykjavik Roasters',
      location: { lat: 64.1436, lng: -21.9288 },
      values: { roast: 'light', score: 4.5 },
    })
    setTick((n) => n + 1)
  }

  const migrateCoffeeV2 = () => {
    if (!activeCustom) return
    activeCustom.migrateLayer('custom.specialty_coffee', {
      note: 'Rename roast -> roastLevel & remap light -> nordic_light',
      operations: [
        { op: 'rename_field', fromKey: 'roast', toKey: 'roastLevel' },
        { op: 'update_field', key: 'roastLevel', patch: { options: ['nordic_light', 'medium', 'dark'] }, valueMap: { light: 'nordic_light' } },
      ],
    })
    setTick((n) => n + 1)
  }

  const restoreCoffeeV1 = () => {
    if (!activeCustom) return
    activeCustom.restoreSchemaVersion('custom.specialty_coffee', 1)
    setTick((n) => n + 1)
  }

  return (
    <main style={styles.page} data-tick={tick}>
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
            <option value="zh">zh</option>
            <option value="en">en</option>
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

      {activeController && shareBundle && (
        <section style={styles.card} aria-label="world graph loop">
          <h2 style={{ marginTop: 0 }}>V1.0 World Graph Multi-View Loop</h2>
          <div style={{ marginBottom: 12 }}>
            <input
              style={styles.input}
              placeholder="Search zh/en, tags, linked places..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            <select
              style={styles.input}
              value={viewerRole}
              onChange={(e) => setViewerRole(e.target.value as PlusShareViewerRole)}
            >
              <option value="owner">Viewer: Owner (exact)</option>
              <option value="friend">Viewer: Friend (city)</option>
              <option value="public">Viewer: Public (city)</option>
            </select>
            {(['map', 'timeline', 'graph', 'collection'] as const).map((m) => (
              <button
                key={m}
                type="button"
                style={{ ...styles.button, opacity: view === m ? 1 : 0.6 }}
                onClick={() => {
                  activeController.switchView(m)
                  setTick((n) => n + 1)
                }}
              >
                {m}
              </button>
            ))}
          </div>
          <p style={styles.muted}>
            Visible entities: {shareBundle.entityCount} · Excluded by permission: {shareBundle.excludedEntityIds.length} · Search hits: {searchHits.length}
          </p>
          <pre style={styles.log}>
            {JSON.stringify(
              view === 'map'
                ? shareBundle.projections.map
                : view === 'timeline'
                  ? shareBundle.projections.timeline
                  : view === 'graph'
                    ? shareBundle.projections.graph
                    : shareBundle.projections.collection.items,
              null,
              2,
            )}
          </pre>
        </section>
      )}

      {activeCustom && (
        <section style={styles.card} aria-label="custom layers schema">
          <h2 style={{ marginTop: 0 }}>V1.1+ Custom Layers &amp; Schema Engine</h2>
          <div style={{ marginBottom: 12 }}>
            <button type="button" style={styles.button} onClick={seedCoffeeDemo}>
              1. Create Coffee Layer v1
            </button>
            <button type="button" style={styles.button} onClick={migrateCoffeeV2}>
              2. Migrate v1 → v2
            </button>
            <button type="button" style={styles.button} onClick={restoreCoffeeV1}>
              3. Restore v1
            </button>
          </div>
          <pre style={styles.log}>
            {JSON.stringify(activeCustom.exportBundle(), null, 2)}
          </pre>
        </section>
      )}

      <section style={styles.card} aria-label="commercial licensing inquiry">
        <h2 style={{ marginTop: 0 }}>Commercial / OEM Licensing Self-Check &amp; Inquiry</h2>
        <div style={{ marginBottom: 10 }}>
          <input
            style={styles.input}
            placeholder="Organization"
            value={inquiryInput.organizationName}
            onChange={(e) => setInquiryInput({ ...inquiryInput, organizationName: e.target.value })}
          />
          <input
            style={styles.input}
            placeholder="Contact Email"
            value={inquiryInput.contactEmail}
            onChange={(e) => setInquiryInput({ ...inquiryInput, contactEmail: e.target.value })}
          />
          <label style={{ marginRight: 10 }}>
            <input
              type="checkbox"
              checked={inquiryInput.flags.whiteLabelOrOem}
              onChange={(e) =>
                setInquiryInput({
                  ...inquiryInput,
                  flags: { ...inquiryInput.flags, whiteLabelOrOem: e.target.checked },
                })
              }
            />{' '}
            OEM / White-label
          </label>
          <label style={{ marginRight: 10 }}>
            <input
              type="checkbox"
              checked={inquiryInput.needsCloudHosting}
              onChange={(e) => setInquiryInput({ ...inquiryInput, needsCloudHosting: e.target.checked })}
            />{' '}
            Cloud Hosting (Separate Quote)
          </label>
          <button
            type="button"
            style={styles.button}
            onClick={() => setInquiryResult(createCommercialInquirySubmission(inquiryInput, { locale }))}
          >
            Generate Project Inquiry
          </button>
        </div>
        {inquiryResult && (
          <pre style={styles.log}>
            {inquiryResult.ok
              ? inquiryResult.submission.markdownSummary
              : JSON.stringify(inquiryResult.issues, null, 2)}
          </pre>
        )}
      </section>
    </main>
  )
}
