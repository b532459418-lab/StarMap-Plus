/**
 * StarMap Plus V1.0 Extension: Personal World Graph Multi-View Loop (`plus.world_graph_loop`).
 *
 * Unifies Map, Timeline, Graph, and Collection views over the same local World Graph:
 * - Supports both located entities and placeless entities (D06) such as films, books, notes
 * - Enforces D17 provenance gating (unconfirmed `ai_suggested` relations never leak into Graph/Map)
 * - Multi-modal & bilingual cross-layer search with linked-neighbor recall
 * - Continuous cross-view navigation with indirect map-anchor resolution & back stack
 * - Synchronous local edits reflected immediately across all 4 views
 * - Permission-scoped share projection with anchor precision degradation (D16)
 *
 * Pure erasable-only TypeScript with zero I/O; degrades cleanly when Core runs without a bridge.
 */

import { definePlusExtension } from '../extension.ts'
import type {
  PlusAnchor,
  PlusAnchorPrecision,
  PlusEntity,
  PlusEntityPatch,
  PlusHost,
  PlusLocale,
  PlusMediaKind,
  PlusNavigationTarget,
  PlusRelation,
  PlusShareAccessContext,
  PlusViewMode,
  PlusVisibility,
  PlusWorldSnapshot,
} from '../host.ts'

export const WORLD_GRAPH_LOOP_SERVICE_ID = 'plus.world_graph_loop.controller'

const PRECISION_RANK: Readonly<Record<PlusAnchorPrecision, number>> = {
  exact: 3,
  city: 2,
  region: 1,
  hidden: 0,
}

const INDIRECT_MAP_RELATION_TYPES: ReadonlySet<string> = new Set([
  'filmed_in',
  'story_in',
  'inspired',
  'captured_at',
  'visited',
  'related_to',
  'part_of',
])

export interface MapProjectionItem {
  readonly entityId: string
  readonly title: string
  readonly lat: number
  readonly lng: number
  readonly precision: PlusAnchorPrecision
  readonly placeLabel?: string
  readonly layerIds: readonly string[]
  readonly mediaKinds: readonly PlusMediaKind[]
  readonly linkedPlacelessIds: readonly string[]
}

export interface TimelineProjectionItem {
  readonly entityId: string
  readonly title: string
  readonly timestamp: string
  readonly year: string
  readonly hasLocation: boolean
  readonly layerIds: readonly string[]
  readonly mediaKinds: readonly PlusMediaKind[]
  readonly visibility: PlusVisibility
}

export interface GraphProjectionNode {
  readonly id: string
  readonly type: string
  readonly title: string
  readonly hasLocation: boolean
  readonly layerIds: readonly string[]
  readonly mediaKinds: readonly PlusMediaKind[]
  readonly visibility: PlusVisibility
}

export interface GraphProjectionEdge {
  readonly id: string
  readonly fromId: string
  readonly toId: string
  readonly type: string
  readonly provenance: PlusRelation['provenance']
  readonly note?: string
}

export interface CollectionProjectionItem {
  readonly entityId: string
  readonly type: string
  readonly title: string
  readonly summary?: string
  readonly hasLocation: boolean
  readonly layerIds: readonly string[]
  readonly tags: readonly string[]
  readonly mediaKinds: readonly PlusMediaKind[]
  readonly relationCount: number
  readonly visibility: PlusVisibility
}

export interface WorldViewProjections {
  readonly map: readonly MapProjectionItem[]
  readonly timeline: readonly TimelineProjectionItem[]
  readonly graph: {
    readonly nodes: readonly GraphProjectionNode[]
    readonly edges: readonly GraphProjectionEdge[]
  }
  readonly collection: {
    readonly items: readonly CollectionProjectionItem[]
    readonly byLayer: Readonly<Record<string, readonly CollectionProjectionItem[]>>
  }
}

export interface WorldSearchQuery {
  readonly text?: string
  readonly layerId?: string
  readonly mediaKind?: PlusMediaKind
  readonly hasLocation?: boolean | 'any'
  readonly viewer?: PlusShareAccessContext
}

export interface WorldSearchHit {
  readonly entityId: string
  readonly title: string
  readonly score: number
  readonly hasLocation: boolean
  readonly layerIds: readonly string[]
  readonly matchedFields: readonly string[]
  readonly availableViews: readonly PlusViewMode[]
  readonly resolvedMapAnchorEntityId?: string
}

export interface NavigationState {
  readonly activeView: PlusViewMode
  readonly activeEntityId?: string
  readonly resolvedMapAnchorEntityId?: string
  readonly history: readonly PlusNavigationTarget[]
}

export interface ShareBundleProjection {
  readonly viewerRole: PlusShareAccessContext['viewerRole']
  readonly maxPrecision: PlusAnchorPrecision
  readonly entityCount: number
  readonly excludedEntityIds: readonly string[]
  readonly projections: WorldViewProjections
}

export interface WorldGraphLoopController {
  readonly getSnapshot: () => PlusWorldSnapshot
  readonly replaceSnapshot: (nextSnapshot: PlusWorldSnapshot) => void
  readonly getProjections: (viewer?: PlusShareAccessContext) => WorldViewProjections
  readonly search: (query: WorldSearchQuery) => readonly WorldSearchHit[]
  readonly getNeighborhood: (entityId: string, depth?: number, viewer?: PlusShareAccessContext) => {
    readonly nodes: readonly GraphProjectionNode[]
    readonly edges: readonly GraphProjectionEdge[]
  }
  readonly getNavigationState: () => NavigationState
  readonly focusEntity: (entityId: string, preferredView?: PlusViewMode) => NavigationState
  readonly switchView: (view: PlusViewMode) => NavigationState
  readonly goBack: () => NavigationState
  readonly updateEntity: (entityId: string, patch: PlusEntityPatch) => PlusEntity
  readonly linkEntities: (relation: PlusRelation) => PlusRelation
  readonly confirmSuggestedRelation: (relationId: string) => PlusRelation
  readonly buildShareBundle: (context: PlusShareAccessContext) => ShareBundleProjection
  readonly subscribe: (listener: () => void) => () => void
  readonly dispose: () => void
}

export const resolveEntityTitle = (entity: PlusEntity, locale: PlusLocale): string => {
  if (locale === 'zh') return entity.title.zh || entity.title.default || entity.title.en || entity.id
  return entity.title.en || entity.title.default || entity.title.zh || entity.id
}

const isActiveRelation = (relation: PlusRelation): boolean =>
  relation.provenance !== 'ai_suggested' || relation.confirmed === true

const isEntityVisibleToViewer = (entity: PlusEntity, viewer: PlusShareAccessContext): boolean => {
  if (viewer.viewerRole === 'owner') return true
  if (entity.visibility === 'public') return true
  if (entity.visibility === 'private') return false
  if (entity.visibility === 'friends') return viewer.viewerRole === 'friend'
  if (entity.visibility === 'selected') {
    return (
      viewer.viewerRole === 'selected_member' &&
      Boolean(viewer.allowedEntityIds?.includes(entity.id))
    )
  }
  if (entity.visibility === 'link') {
    return viewer.viewerRole === 'link_guest' || viewer.viewerRole === 'friend'
  }
  return false
}

const degradePrecision = (
  anchorPrecision: PlusAnchorPrecision,
  maxPrecision?: PlusAnchorPrecision,
): PlusAnchorPrecision => {
  if (!maxPrecision) return anchorPrecision
  return PRECISION_RANK[anchorPrecision] <= PRECISION_RANK[maxPrecision]
    ? anchorPrecision
    : maxPrecision
}

const degradeCoordinates = (
  lat: number,
  lng: number,
  precision: PlusAnchorPrecision,
): { lat: number; lng: number } | null => {
  if (precision === 'hidden') return null
  if (precision === 'exact') return { lat, lng }
  if (precision === 'city') {
    return {
      lat: Number((Math.round(lat * 20) / 20).toFixed(4)),
      lng: Number((Math.round(lng * 20) / 20).toFixed(4)),
    }
  }
  // region (~0.5 deg)
  return {
    lat: Number((Math.round(lat * 2) / 2).toFixed(2)),
    lng: Number((Math.round(lng * 2) / 2).toFixed(2)),
  }
}

const getEntityLocationAnchor = (
  entityId: string,
  anchors: readonly PlusAnchor[],
  maxPrecision?: PlusAnchorPrecision,
): { anchor: PlusAnchor; lat: number; lng: number; precision: PlusAnchorPrecision } | null => {
  for (const anchor of anchors) {
    if (anchor.entityId !== entityId || anchor.kind !== 'location') continue
    if (typeof anchor.lat !== 'number' || typeof anchor.lng !== 'number') continue
    const precision = degradePrecision(anchor.precision, maxPrecision)
    const coords = degradeCoordinates(anchor.lat, anchor.lng, precision)
    if (!coords) return null
    return { anchor, lat: coords.lat, lng: coords.lng, precision }
  }
  return null
}

const getEntityTimestamp = (entity: PlusEntity, anchors: readonly PlusAnchor[]): string => {
  for (const anchor of anchors) {
    if (anchor.entityId !== entity.id) continue
    if ((anchor.kind === 'time' || anchor.kind === 'event') && anchor.startedAt) {
      return anchor.startedAt
    }
  }
  return entity.createdAt
}

export const createWorldGraphLoopController = (
  initialSnapshot: PlusWorldSnapshot,
  options: {
    readonly locale?: PlusLocale
    readonly onNavigate?: (target: PlusNavigationTarget) => void
    readonly onPatchEntity?: (entityId: string, patch: PlusEntityPatch) => void
    readonly onUpsertRelation?: (relation: PlusRelation) => void
  } = {},
): WorldGraphLoopController => {
  const locale: PlusLocale = options.locale ?? 'zh'
  let snapshot: PlusWorldSnapshot = {
    entities: [...initialSnapshot.entities],
    anchors: [...initialSnapshot.anchors],
    memberships: [...initialSnapshot.memberships],
    relations: [...initialSnapshot.relations],
  }
  const listeners = new Set<() => void>()

  let activeView: PlusViewMode = 'map'
  let activeEntityId: string | undefined
  let resolvedMapAnchorEntityId: string | undefined
  const history: PlusNavigationTarget[] = []

  const notify = () => {
    for (const listener of listeners) listener()
  }

  const getLayerIdsMap = (memberships: readonly PlusLayerMembershipSafe[]): Map<string, string[]> => {
    const map = new Map<string, string[]>()
    for (const m of memberships) {
      const list = map.get(m.entityId) ?? []
      if (!list.includes(m.layerId)) list.push(m.layerId)
      map.set(m.entityId, list)
    }
    return map
  }

  type PlusLayerMembershipSafe = PlusWorldSnapshot['memberships'][number]

  const resolveIndirectMapAnchor = (
    entityId: string,
    visibleEntityIds: ReadonlySet<string>,
    activeRelations: readonly PlusRelation[],
    maxPrecision?: PlusAnchorPrecision,
  ): string | undefined => {
    if (getEntityLocationAnchor(entityId, snapshot.anchors, maxPrecision)) {
      return entityId
    }
    for (const rel of activeRelations) {
      if (!INDIRECT_MAP_RELATION_TYPES.has(rel.type)) continue
      const neighborId = rel.fromId === entityId ? rel.toId : rel.toId === entityId ? rel.fromId : null
      if (!neighborId || !visibleEntityIds.has(neighborId)) continue
      if (getEntityLocationAnchor(neighborId, snapshot.anchors, maxPrecision)) {
        return neighborId
      }
    }
    return undefined
  }

  const buildProjectionsForViewer = (
    viewer: PlusShareAccessContext = { viewerRole: 'owner' },
  ): { projections: WorldViewProjections; excludedEntityIds: string[]; visibleEntityIds: Set<string> } => {
    const visibleEntities: PlusEntity[] = []
    const excludedEntityIds: string[] = []
    const visibleEntityIds = new Set<string>()

    for (const entity of snapshot.entities) {
      if (isEntityVisibleToViewer(entity, viewer)) {
        visibleEntities.push(entity)
        visibleEntityIds.add(entity.id)
      } else {
        excludedEntityIds.push(entity.id)
      }
    }

    const layerMap = getLayerIdsMap(snapshot.memberships)
    const activeRelations = snapshot.relations.filter(
      (r) => isActiveRelation(r) && visibleEntityIds.has(r.fromId) && visibleEntityIds.has(r.toId),
    )

    // Precompute placeless entities linked to each located entity
    const locatedSet = new Set<string>()
    const locCache = new Map<string, NonNullable<ReturnType<typeof getEntityLocationAnchor>>>()
    for (const entity of visibleEntities) {
      const loc = getEntityLocationAnchor(entity.id, snapshot.anchors, viewer.maxPrecision)
      if (loc) {
        locatedSet.add(entity.id)
        locCache.set(entity.id, loc)
      }
    }

    const linkedPlacelessByTarget = new Map<string, string[]>()
    for (const rel of activeRelations) {
      if (!INDIRECT_MAP_RELATION_TYPES.has(rel.type)) continue
      const fromLocated = locatedSet.has(rel.fromId)
      const toLocated = locatedSet.has(rel.toId)
      if (!fromLocated && toLocated) {
        const list = linkedPlacelessByTarget.get(rel.toId) ?? []
        if (!list.includes(rel.fromId)) list.push(rel.fromId)
        linkedPlacelessByTarget.set(rel.toId, list)
      } else if (fromLocated && !toLocated) {
        const list = linkedPlacelessByTarget.get(rel.fromId) ?? []
        if (!list.includes(rel.toId)) list.push(rel.toId)
        linkedPlacelessByTarget.set(rel.fromId, list)
      }
    }

    const mapItems: MapProjectionItem[] = []
    const timelineItems: TimelineProjectionItem[] = []
    const graphNodes: GraphProjectionNode[] = []
    const collectionItems: CollectionProjectionItem[] = []
    const byLayer: Record<string, CollectionProjectionItem[]> = {}

    const relCountByEntity = new Map<string, number>()
    for (const rel of activeRelations) {
      relCountByEntity.set(rel.fromId, (relCountByEntity.get(rel.fromId) ?? 0) + 1)
      relCountByEntity.set(rel.toId, (relCountByEntity.get(rel.toId) ?? 0) + 1)
    }

    for (const entity of visibleEntities) {
      const title = resolveEntityTitle(entity, locale)
      const layerIds = layerMap.get(entity.id) ?? []
      const mediaKinds = entity.mediaKinds ?? []
      const tags = entity.tags ?? []
      const loc = locCache.get(entity.id)
      const hasLocation = Boolean(loc)

      if (loc) {
        mapItems.push({
          entityId: entity.id,
          title,
          lat: loc.lat,
          lng: loc.lng,
          precision: loc.precision,
          placeLabel: loc.precision === 'exact' ? loc.anchor.placeLabel : undefined,
          layerIds,
          mediaKinds,
          linkedPlacelessIds: linkedPlacelessByTarget.get(entity.id) ?? [],
        })
      }

      const timestamp = getEntityTimestamp(entity, snapshot.anchors)
      timelineItems.push({
        entityId: entity.id,
        title,
        timestamp,
        year: timestamp.slice(0, 4) || '0000',
        hasLocation,
        layerIds,
        mediaKinds,
        visibility: entity.visibility,
      })

      graphNodes.push({
        id: entity.id,
        type: entity.type,
        title,
        hasLocation,
        layerIds,
        mediaKinds,
        visibility: entity.visibility,
      })

      const colItem: CollectionProjectionItem = {
        entityId: entity.id,
        type: entity.type,
        title,
        summary: entity.summary,
        hasLocation,
        layerIds,
        tags,
        mediaKinds,
        relationCount: relCountByEntity.get(entity.id) ?? 0,
        visibility: entity.visibility,
      }
      collectionItems.push(colItem)
      const groupKeys = layerIds.length ? layerIds : ['unassigned']
      for (const lid of groupKeys) {
        if (!byLayer[lid]) byLayer[lid] = []
        byLayer[lid].push(colItem)
      }
    }

    timelineItems.sort((a, b) => b.timestamp.localeCompare(a.timestamp) || a.entityId.localeCompare(b.entityId))

    const graphEdges: GraphProjectionEdge[] = activeRelations.map((r) => ({
      id: r.id,
      fromId: r.fromId,
      toId: r.toId,
      type: r.type,
      provenance: r.provenance,
      note: r.note,
    }))

    return {
      projections: {
        map: mapItems,
        timeline: timelineItems,
        graph: { nodes: graphNodes, edges: graphEdges },
        collection: { items: collectionItems, byLayer },
      },
      excludedEntityIds,
      visibleEntityIds,
    }
  }

  const getProjections = (viewer?: PlusShareAccessContext): WorldViewProjections =>
    buildProjectionsForViewer(viewer).projections

  const search = (query: WorldSearchQuery): readonly WorldSearchHit[] => {
    const viewer = query.viewer ?? { viewerRole: 'owner' }
    const { projections, visibleEntityIds } = buildProjectionsForViewer(viewer)
    const activeRelations = snapshot.relations.filter(
      (r) => isActiveRelation(r) && visibleEntityIds.has(r.fromId) && visibleEntityIds.has(r.toId),
    )
    const entityById = new Map(snapshot.entities.map((e) => [e.id, e]))
    const colById = new Map(projections.collection.items.map((c) => [c.entityId, c]))
    const tokens = (query.text ?? '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)

    const hits: WorldSearchHit[] = []

    for (const colItem of projections.collection.items) {
      if (query.layerId && !colItem.layerIds.includes(query.layerId)) continue
      if (query.mediaKind && !colItem.mediaKinds.includes(query.mediaKind)) continue
      if (typeof query.hasLocation === 'boolean' && colItem.hasLocation !== query.hasLocation) continue

      const entity = entityById.get(colItem.entityId)
      if (!entity) continue

      const titleCorpus = [entity.title.default, entity.title.zh ?? '', entity.title.en ?? '']
        .join(' ')
        .toLowerCase()
      const summaryCorpus = (entity.summary ?? '').toLowerCase()
      const tagsCorpus = (entity.tags ?? []).join(' ').toLowerCase()
      const layerCorpus = colItem.layerIds.join(' ').toLowerCase()
      const placeCorpus = snapshot.anchors
        .filter((a) => a.entityId === entity.id && a.placeLabel)
        .map((a) => a.placeLabel!)
        .join(' ')
        .toLowerCase()

      // Linked neighbor titles allow cross-layer recall (e.g. searching "Iceland" recalls a placeless film filmed there)
      const neighborCorpus = activeRelations
        .filter((r) => r.fromId === entity.id || r.toId === entity.id)
        .map((r) => {
          const nid = r.fromId === entity.id ? r.toId : r.fromId
          const ne = entityById.get(nid)
          return ne ? `${ne.title.default} ${ne.title.zh ?? ''} ${ne.title.en ?? ''}` : ''
        })
        .join(' ')
        .toLowerCase()

      let score = 0
      const matchedFields: string[] = []
      if (!tokens.length) {
        score = 1
        matchedFields.push('filter')
      } else {
        let allMatched = true
        for (const tok of tokens) {
          let tokMatched = false
          if (titleCorpus.includes(tok)) {
            score += 10
            if (!matchedFields.includes('title')) matchedFields.push('title')
            tokMatched = true
          }
          if (tagsCorpus.includes(tok)) {
            score += 6
            if (!matchedFields.includes('tags')) matchedFields.push('tags')
            tokMatched = true
          }
          if (placeCorpus.includes(tok)) {
            score += 5
            if (!matchedFields.includes('place')) matchedFields.push('place')
            tokMatched = true
          }
          if (summaryCorpus.includes(tok)) {
            score += 4
            if (!matchedFields.includes('summary')) matchedFields.push('summary')
            tokMatched = true
          }
          if (layerCorpus.includes(tok)) {
            score += 3
            if (!matchedFields.includes('layer')) matchedFields.push('layer')
            tokMatched = true
          }
          if (neighborCorpus.includes(tok)) {
            score += 2
            if (!matchedFields.includes('linked_neighbor')) matchedFields.push('linked_neighbor')
            tokMatched = true
          }
          if (!tokMatched) {
            allMatched = false
            break
          }
        }
        if (!allMatched) continue
      }

      const resolvedAnchor = resolveIndirectMapAnchor(
        entity.id,
        visibleEntityIds,
        activeRelations,
        viewer.maxPrecision,
      )
      const availableViews: PlusViewMode[] = ['collection', 'timeline', 'graph']
      if (resolvedAnchor) availableViews.unshift('map')

      hits.push({
        entityId: entity.id,
        title: colById.get(entity.id)?.title ?? resolveEntityTitle(entity, locale),
        score,
        hasLocation: colItem.hasLocation,
        layerIds: colItem.layerIds,
        matchedFields,
        availableViews,
        resolvedMapAnchorEntityId: resolvedAnchor,
      })
    }

    hits.sort((a, b) => b.score - a.score || a.entityId.localeCompare(b.entityId))
    return hits
  }

  const getNeighborhood = (
    entityId: string,
    depth = 1,
    viewer?: PlusShareAccessContext,
  ): { readonly nodes: readonly GraphProjectionNode[]; readonly edges: readonly GraphProjectionEdge[] } => {
    const { graph } = getProjections(viewer)
    const nodeById = new Map(graph.nodes.map((n) => [n.id, n]))
    if (!nodeById.has(entityId)) return { nodes: [], edges: [] }

    const visited = new Set<string>([entityId])
    let frontier = new Set<string>([entityId])
    const maxDepth = Math.max(0, Math.min(4, Math.floor(depth)))

    for (let step = 0; step < maxDepth; step += 1) {
      const next = new Set<string>()
      for (const edge of graph.edges) {
        if (frontier.has(edge.fromId) && !visited.has(edge.toId)) {
          visited.add(edge.toId)
          next.add(edge.toId)
        } else if (frontier.has(edge.toId) && !visited.has(edge.fromId)) {
          visited.add(edge.fromId)
          next.add(edge.fromId)
        }
      }
      frontier = next
      if (!frontier.size) break
    }

    const nodes = graph.nodes.filter((n) => visited.has(n.id))
    const edges = graph.edges.filter((e) => visited.has(e.fromId) && visited.has(e.toId))
    return { nodes, edges }
  }

  const getNavigationState = (): NavigationState => ({
    activeView,
    activeEntityId,
    resolvedMapAnchorEntityId,
    history: [...history],
  })

  const emitNavigation = (recordHistory: boolean) => {
    const target: PlusNavigationTarget = {
      view: activeView,
      entityId: activeEntityId,
      resolvedMapAnchorEntityId,
    }
    if (recordHistory) history.push(target)
    options.onNavigate?.(target)
    notify()
    return getNavigationState()
  }

  const focusEntity = (entityId: string, preferredView?: PlusViewMode): NavigationState => {
    const exists = snapshot.entities.some((e) => e.id === entityId)
    if (!exists) {
      throw new Error(`StarMap Plus: cannot focus unknown entity "${entityId}".`)
    }
    const visibleIds = new Set(snapshot.entities.map((e) => e.id))
    const activeRelations = snapshot.relations.filter(isActiveRelation)
    const resolvedAnchor = resolveIndirectMapAnchor(entityId, visibleIds, activeRelations)

    activeEntityId = entityId
    resolvedMapAnchorEntityId = resolvedAnchor
    if (preferredView) {
      activeView = preferredView === 'map' && !resolvedAnchor ? 'collection' : preferredView
    } else if (!resolvedAnchor && activeView === 'map') {
      activeView = 'collection'
    }
    return emitNavigation(true)
  }

  const switchView = (view: PlusViewMode): NavigationState => {
    activeView = view
    if (activeEntityId) {
      const visibleIds = new Set(snapshot.entities.map((e) => e.id))
      const activeRelations = snapshot.relations.filter(isActiveRelation)
      resolvedMapAnchorEntityId = resolveIndirectMapAnchor(activeEntityId, visibleIds, activeRelations)
    }
    return emitNavigation(true)
  }

  const goBack = (): NavigationState => {
    if (history.length > 1) {
      history.pop()
      const prev = history[history.length - 1]
      activeView = prev.view
      activeEntityId = prev.entityId
      resolvedMapAnchorEntityId = prev.resolvedMapAnchorEntityId
      options.onNavigate?.(prev)
      notify()
    }
    return getNavigationState()
  }

  const updateEntity = (entityId: string, patch: PlusEntityPatch): PlusEntity => {
    const idx = snapshot.entities.findIndex((e) => e.id === entityId)
    if (idx === -1) {
      throw new Error(`StarMap Plus: cannot update unknown entity "${entityId}".`)
    }
    const prev = snapshot.entities[idx]
    const updated: PlusEntity = {
      ...prev,
      title: patch.title ?? prev.title,
      summary: patch.summary !== undefined ? patch.summary : prev.summary,
      tags: patch.tags !== undefined ? [...patch.tags] : prev.tags,
      visibility: patch.visibility ?? prev.visibility,
      updatedAt: patch.updatedAt ?? new Date().toISOString(),
    }
    const nextEntities = [...snapshot.entities]
    nextEntities[idx] = updated
    snapshot = { ...snapshot, entities: nextEntities }
    options.onPatchEntity?.(entityId, patch)
    notify()
    return updated
  }

  const linkEntities = (relation: PlusRelation): PlusRelation => {
    const existsFrom = snapshot.entities.some((e) => e.id === relation.fromId)
    const existsTo = snapshot.entities.some((e) => e.id === relation.toId)
    if (!existsFrom || !existsTo) {
      throw new Error(`StarMap Plus: relation endpoints must exist (${relation.fromId} -> ${relation.toId}).`)
    }
    const idx = snapshot.relations.findIndex((r) => r.id === relation.id)
    const nextRelations = [...snapshot.relations]
    if (idx >= 0) nextRelations[idx] = relation
    else nextRelations.push(relation)
    snapshot = { ...snapshot, relations: nextRelations }
    options.onUpsertRelation?.(relation)
    notify()
    return relation
  }

  const confirmSuggestedRelation = (relationId: string): PlusRelation => {
    const idx = snapshot.relations.findIndex((r) => r.id === relationId)
    if (idx === -1) {
      throw new Error(`StarMap Plus: cannot confirm unknown relation "${relationId}".`)
    }
    const confirmed: PlusRelation = { ...snapshot.relations[idx], confirmed: true }
    const nextRelations = [...snapshot.relations]
    nextRelations[idx] = confirmed
    snapshot = { ...snapshot, relations: nextRelations }
    options.onUpsertRelation?.(confirmed)
    notify()
    return confirmed
  }

  const buildShareBundle = (context: PlusShareAccessContext): ShareBundleProjection => {
    const { projections, excludedEntityIds } = buildProjectionsForViewer(context)
    return {
      viewerRole: context.viewerRole,
      maxPrecision: context.maxPrecision ?? 'exact',
      entityCount: projections.collection.items.length,
      excludedEntityIds,
      projections,
    }
  }

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  const dispose = () => {
    listeners.clear()
  }

  const replaceSnapshot = (nextSnapshot: PlusWorldSnapshot) => {
    snapshot = {
      entities: [...nextSnapshot.entities],
      anchors: [...nextSnapshot.anchors],
      memberships: [...nextSnapshot.memberships],
      relations: [...nextSnapshot.relations],
    }
    notify()
  }

  return {
    getSnapshot: () => snapshot,
    replaceSnapshot,
    getProjections,
    search,
    getNeighborhood,
    getNavigationState,
    focusEntity,
    switchView,
    goBack,
    updateEntity,
    linkEntities,
    confirmSuggestedRelation,
    buildShareBundle,
    subscribe,
    dispose,
  }
}

export const worldGraphLoopExtension = definePlusExtension({
  id: 'plus.world_graph_loop',
  label: {
    zh: '个人世界图谱多视图闭环',
    en: 'Personal World Graph Loop',
  },
  capability: 'intelligence.cross_layer',
  requiresCore: '>=0.6.0',
  activate: (host: PlusHost) => {
    if (!host.worldGraph) {
      host.log(
        host.locale === 'zh'
          ? 'StarMap Plus: 世界图谱闭环处于待机状态（宿主未提供 worldGraph 桥接，Core 纯本地运行不受影响）'
          : 'StarMap Plus: world graph loop idle (host did not provide worldGraph bridge; Core offline mode unaffected)',
      )
      return () => {
        host.log('StarMap Plus: world graph loop deactivated (idle)')
      }
    }

    const bridge = host.worldGraph
    const controller = createWorldGraphLoopController(bridge.getSnapshot(), {
      locale: host.locale,
      onNavigate: (target) => bridge.navigate?.(target),
      onPatchEntity: (entityId, patch) => bridge.patchEntity?.(entityId, patch),
      onUpsertRelation: (relation) => bridge.upsertRelation?.(relation),
    })

    const unprovide = bridge.provideService?.(WORLD_GRAPH_LOOP_SERVICE_ID, controller)
    const unsubscribeHost = bridge.subscribe?.((nextSnapshot) => {
      controller.replaceSnapshot(nextSnapshot)
    })

    const stats = controller.getProjections()
    host.log(
      host.locale === 'zh'
        ? `StarMap Plus: 世界图谱闭环已激活（实体 ${stats.collection.items.length}，地图点 ${stats.map.length}，图谱边 ${stats.graph.edges.length}）`
        : `StarMap Plus: world graph loop active (${stats.collection.items.length} entities, ${stats.map.length} map pins, ${stats.graph.edges.length} graph edges)`,
    )

    return () => {
      unsubscribeHost?.()
      if (typeof unprovide === 'function') unprovide()
      controller.dispose()
      host.log(
        host.locale === 'zh'
          ? 'StarMap Plus: 世界图谱闭环已卸载'
          : 'StarMap Plus: world graph loop deactivated',
      )
    }
  },
})
