/**
 * PlusHost — the surface StarMap Core exposes to Plus extensions.
 *
 * Designed strictly as an erasable-only TypeScript contract with zero runtime
 * I/O or module-level state so `node --test` loads it directly and StarMap
 * Core remains 100% independent of Plus in offline standalone mode.
 *
 * The optional `worldGraph` bridge lets StarMap Core supply a read/write view
 * of the local Personal World Graph (respecting D06 optional-location entities,
 * D14 many-to-many layer memberships, D15 coordinate/time-only anchors,
 * D16 anchor precision degradation, and D17 relation provenance gating).
 */

export type PlusLocale = 'zh' | 'en'

export type PlusViewMode = 'map' | 'timeline' | 'graph' | 'collection'

export type PlusVisibility = 'private' | 'friends' | 'selected' | 'link' | 'public'

export type PlusAnchorPrecision = 'exact' | 'city' | 'region' | 'hidden'

export type PlusAnchorKind = 'location' | 'time' | 'event'

export type PlusMediaKind = 'photo' | 'pano360' | 'video' | 'note' | 'link'

export type PlusRelationProvenance = 'user' | 'rule' | 'ai_suggested'

export type PlusLocalizedText = {
  readonly default: string
  readonly zh?: string
  readonly en?: string
}

export interface PlusEntity {
  readonly id: string
  readonly type: string
  readonly subtype?: string
  readonly title: PlusLocalizedText
  readonly summary?: string
  readonly tags?: readonly string[]
  readonly mediaKinds?: readonly PlusMediaKind[]
  readonly visibility: PlusVisibility
  readonly createdAt: string
  readonly updatedAt: string
  readonly metadata?: Readonly<Record<string, unknown>>
}

export interface PlusAnchor {
  readonly id: string
  readonly entityId: string
  readonly kind: PlusAnchorKind
  readonly lat?: number
  readonly lng?: number
  readonly placeLabel?: string
  readonly precision: PlusAnchorPrecision
  readonly startedAt?: string
  readonly endedAt?: string
  readonly visibility?: PlusVisibility
}

export interface PlusLayerMembership {
  readonly entityId: string
  readonly layerId: string
  readonly recordId?: string
  readonly addedBy: 'user' | 'rule'
  readonly addedAt: string
  readonly metadata?: Readonly<Record<string, unknown>>
}

export interface PlusRelation {
  readonly id: string
  readonly fromId: string
  readonly toId: string
  readonly type: string
  readonly provenance: PlusRelationProvenance
  /** D17: ai_suggested relations stay excluded from projections until confirmed. */
  readonly confirmed?: boolean
  readonly note?: string
  readonly createdAt: string
}

export interface PlusWorldSnapshot {
  readonly entities: readonly PlusEntity[]
  readonly anchors: readonly PlusAnchor[]
  readonly memberships: readonly PlusLayerMembership[]
  readonly relations: readonly PlusRelation[]
}

export interface PlusEntityPatch {
  readonly title?: PlusLocalizedText
  readonly summary?: string
  readonly tags?: readonly string[]
  readonly visibility?: PlusVisibility
  readonly updatedAt?: string
}

export interface PlusNavigationTarget {
  readonly view: PlusViewMode
  readonly entityId?: string
  readonly resolvedMapAnchorEntityId?: string
  readonly layerId?: string
  readonly query?: string
}

export type PlusShareViewerRole = 'owner' | 'friend' | 'selected_member' | 'link_guest' | 'public'

export interface PlusShareAccessContext {
  readonly viewerRole: PlusShareViewerRole
  readonly allowedEntityIds?: readonly string[]
  readonly maxPrecision?: PlusAnchorPrecision
}

export interface PlusWorldGraphBridge {
  /** Reads the latest local World Graph snapshot from Core. */
  getSnapshot: () => PlusWorldSnapshot
  /** Optional live subscription for Core snapshot changes. */
  subscribe?: (listener: (snapshot: PlusWorldSnapshot) => void) => () => void
  /** Optional host navigation callback when Plus switches views or focuses an entity. */
  navigate?: (target: PlusNavigationTarget) => void
  /** Optional host persistence callback for local entity edits. */
  patchEntity?: (entityId: string, patch: PlusEntityPatch) => void
  /** Optional host persistence callback for confirming or creating relations. */
  upsertRelation?: (relation: PlusRelation) => void
  /** Optional hook allowing the host to receive a registered capability service. */
  provideService?: (serviceId: string, service: unknown) => (() => void) | void
}

export interface PlusCustomLayerStorageBridge {
  /** Loads a previously persisted custom-layer export envelope (e.g. from local SQLite). */
  loadBundle?: () => unknown
  /** Persists the latest custom-layer export envelope back to Core local storage. */
  saveBundle?: (bundle: unknown) => void
  /** Optional hook allowing the host to receive a registered capability service. */
  provideService?: (serviceId: string, service: unknown) => (() => void) | void
}

export interface PlusHost {
  /** Semver of the StarMap Core the extension is running inside. */
  readonly coreVersion: string
  /** UI language the host is currently showing. */
  readonly locale: PlusLocale
  /** Host-provided logger; extensions never write to console directly. */
  log: (message: string) => void
  /** Optional World Graph bridge exposed by Core when V1.0+ loop capabilities are mounted. */
  readonly worldGraph?: PlusWorldGraphBridge
  /** Optional local storage bridge exposed by Core for V1.1+ custom layers & schema migrations. */
  readonly customLayers?: PlusCustomLayerStorageBridge
}
