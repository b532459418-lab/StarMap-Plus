import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type {
  PlusEntityPatch,
  PlusHost,
  PlusNavigationTarget,
  PlusRelation,
  PlusWorldSnapshot,
} from '../host.ts'
import { createPlusRegistry } from '../registry.ts'
import {
  WORLD_GRAPH_LOOP_SERVICE_ID,
  createWorldGraphLoopController,
  worldGraphLoopExtension,
} from './worldGraphLoop.ts'
import type { WorldGraphLoopController } from './worldGraphLoop.ts'

const buildFixtureWorld = (): PlusWorldSnapshot => ({
  entities: [
    {
      id: 'place:reykjavik',
      type: 'place',
      subtype: 'city',
      title: { default: 'Reykjavik', zh: '雷克雅未克', en: 'Reykjavik' },
      summary: '冰岛环岛极光起点与 360° 航拍基地',
      tags: ['iceland', 'aurora', 'ring-road'],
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
      summary: '斯奈山半岛港口小镇，电影白日梦想家取景地',
      tags: ['iceland', 'harbor', 'filming'],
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
      summary: '无单一地理坐标的电影实体，串联冰岛环岛灵感',
      tags: ['cinema', 'inspiration'],
      mediaKinds: ['note', 'link'],
      visibility: 'public',
      createdAt: '2026-09-20T12:00:00Z',
      updatedAt: '2026-09-20T12:00:00Z',
    },
    {
      id: 'note:private-home',
      type: 'place',
      subtype: 'home',
      title: { default: 'Home Studio', zh: '私人工作室', en: 'Home Studio' },
      summary: '仅本人可见的私密坐标',
      tags: ['private', 'studio'],
      mediaKinds: ['note'],
      visibility: 'private',
      createdAt: '2026-10-01T08:00:00Z',
      updatedAt: '2026-10-01T08:00:00Z',
    },
    {
      id: 'place:secret-camp',
      type: 'place',
      title: { default: 'Hidden Glacier Camp', zh: '隐秘冰川营地', en: 'Hidden Glacier Camp' },
      summary: '仅通过指定链接可看，坐标隐藏',
      tags: ['glacier', 'camp'],
      mediaKinds: ['pano360'],
      visibility: 'link',
      createdAt: '2026-10-18T18:00:00Z',
      updatedAt: '2026-10-18T18:00:00Z',
    },
  ],
  anchors: [
    {
      id: 'anc:rek',
      entityId: 'place:reykjavik',
      kind: 'location',
      lat: 64.1466,
      lng: -21.9426,
      placeLabel: 'Hallgrimskirkja Street 12',
      precision: 'exact',
    },
    {
      id: 'anc:styk',
      entityId: 'place:stykkisholmur',
      kind: 'location',
      lat: 65.0751,
      lng: -22.7297,
      placeLabel: 'Harbor Pier 3',
      precision: 'exact',
    },
    {
      id: 'anc:home',
      entityId: 'note:private-home',
      kind: 'location',
      lat: 31.2304,
      lng: 121.4737,
      placeLabel: 'Exact Home Address',
      precision: 'exact',
    },
    {
      id: 'anc:camp',
      entityId: 'place:secret-camp',
      kind: 'location',
      lat: 64.0784,
      lng: -16.2306,
      placeLabel: 'Unmarked Glacier Ridge',
      precision: 'hidden',
    },
    {
      id: 'anc:film-time',
      entityId: 'film:walter-mitty',
      kind: 'event',
      precision: 'hidden',
      startedAt: '2026-10-14T21:00:00Z',
    },
  ],
  memberships: [
    { entityId: 'place:reykjavik', layerId: 'travel', addedBy: 'user', addedAt: '2026-10-12T20:00:00Z' },
    { entityId: 'place:stykkisholmur', layerId: 'travel', addedBy: 'user', addedAt: '2026-10-15T14:30:00Z' },
    { entityId: 'place:stykkisholmur', layerId: 'cinema', addedBy: 'user', addedAt: '2026-10-15T14:31:00Z' },
    { entityId: 'film:walter-mitty', layerId: 'cinema', addedBy: 'user', addedAt: '2026-09-20T12:00:00Z' },
    { entityId: 'note:private-home', layerId: 'life', addedBy: 'user', addedAt: '2026-10-01T08:00:00Z' },
    { entityId: 'place:secret-camp', layerId: 'travel', addedBy: 'user', addedAt: '2026-10-18T18:00:00Z' },
  ],
  relations: [
    {
      id: 'rel:film-styk',
      fromId: 'film:walter-mitty',
      toId: 'place:stykkisholmur',
      type: 'filmed_in',
      provenance: 'user',
      createdAt: '2026-10-15T15:00:00Z',
    },
    {
      id: 'rel:ai-film-rek',
      fromId: 'film:walter-mitty',
      toId: 'place:reykjavik',
      type: 'inspired',
      provenance: 'ai_suggested',
      confirmed: false,
      createdAt: '2026-10-15T16:00:00Z',
    },
    {
      id: 'rel:home-rek',
      fromId: 'note:private-home',
      toId: 'place:reykjavik',
      type: 'related_to',
      provenance: 'user',
      createdAt: '2026-10-12T21:00:00Z',
    },
  ],
})

describe('StarMap Plus V1.0 worldGraphLoopExtension', () => {
  it('activates cleanly via PlusRegistry even when Core provides no worldGraph bridge (offline core independence)', () => {
    const logs: string[] = []
    const host: PlusHost = {
      coreVersion: '0.6.0',
      locale: 'zh',
      log: (msg) => logs.push(msg),
    }
    const registry = createPlusRegistry()
    registry.register(worldGraphLoopExtension)

    const dispose = registry.activateAll(host)
    assert.equal(logs.length, 1)
    assert.match(logs[0], /待机状态/)
    dispose()
    assert.equal(logs.length, 2)
  })

  it('projects located and placeless entities coherently across Map, Timeline, Graph, and Collection while gating unconfirmed AI relations (D06/D17)', () => {
    const controller = createWorldGraphLoopController(buildFixtureWorld(), { locale: 'zh' })
    const views = controller.getProjections()

    // Map excludes placeless film and hidden-precision camp; includes 3 located non-hidden entities
    assert.deepEqual(
      views.map.map((m) => m.entityId).sort(),
      ['note:private-home', 'place:reykjavik', 'place:stykkisholmur'],
    )
    // Placeless film is linked onto its filming location pin on Map
    const stykPin = views.map.find((m) => m.entityId === 'place:stykkisholmur')
    assert.deepEqual(stykPin?.linkedPlacelessIds, ['film:walter-mitty'])

    // D17: unconfirmed ai_suggested relation to Reykjavik must NOT leak into Map or Graph yet
    const rekPinBefore = views.map.find((m) => m.entityId === 'place:reykjavik')
    assert.deepEqual(rekPinBefore?.linkedPlacelessIds, [])
    assert.equal(views.graph.edges.some((e) => e.id === 'rel:ai-film-rek'), false)

    // Placeless film IS present in Collection, Timeline (using its event anchor timestamp), and Graph
    assert.equal(views.collection.items.length, 5)
    assert.equal(views.collection.byLayer.cinema.length, 2)
    const filmTimeline = views.timeline.find((t) => t.entityId === 'film:walter-mitty')
    assert.equal(filmTimeline?.hasLocation, false)
    assert.equal(filmTimeline?.timestamp, '2026-10-14T21:00:00Z')
    assert.equal(views.graph.nodes.find((n) => n.id === 'film:walter-mitty')?.hasLocation, false)

    // Confirming the AI suggestion immediately promotes it across Graph & Map
    controller.confirmSuggestedRelation('rel:ai-film-rek')
    const viewsAfter = controller.getProjections()
    assert.equal(viewsAfter.graph.edges.some((e) => e.id === 'rel:ai-film-rek'), true)
    assert.deepEqual(
      viewsAfter.map.find((m) => m.entityId === 'place:reykjavik')?.linkedPlacelessIds,
      ['film:walter-mitty'],
    )
  })

  it('supports bilingual multi-modal search with linked-neighbor recall and continuous cross-view navigation with back stack', () => {
    const navEvents: PlusNavigationTarget[] = []
    const controller = createWorldGraphLoopController(buildFixtureWorld(), {
      locale: 'zh',
      onNavigate: (t) => navEvents.push(t),
    })

    // Filter by mediaKind pano360
    const panoHits = controller.search({ mediaKind: 'pano360' })
    assert.deepEqual(
      panoHits.map((h) => h.entityId).sort(),
      ['place:reykjavik', 'place:secret-camp'],
    )

    // Bilingual + neighbor recall: searching "Stykkisholmur" finds the place AND the linked placeless film
    const crossHits = controller.search({ text: 'Stykkisholmur' })
    assert.equal(crossHits[0].entityId, 'place:stykkisholmur')
    const filmHit = crossHits.find((h) => h.entityId === 'film:walter-mitty')
    assert.ok(filmHit)
    assert.equal(filmHit.hasLocation, false)
    assert.ok(filmHit.matchedFields.includes('linked_neighbor'))
    assert.equal(filmHit.resolvedMapAnchorEntityId, 'place:stykkisholmur')
    assert.ok(filmHit.availableViews.includes('map'))

    // Continuous navigation: Collection -> Graph -> Map (resolving indirect anchor for placeless film) -> Back
    const s1 = controller.focusEntity('film:walter-mitty', 'collection')
    assert.equal(s1.activeView, 'collection')
    assert.equal(s1.resolvedMapAnchorEntityId, 'place:stykkisholmur')

    const s2 = controller.switchView('graph')
    assert.equal(s2.activeView, 'graph')
    const hood = controller.getNeighborhood('film:walter-mitty', 1)
    assert.deepEqual(hood.nodes.map((n) => n.id).sort(), ['film:walter-mitty', 'place:stykkisholmur'])

    const s3 = controller.switchView('map')
    assert.equal(s3.activeView, 'map')
    assert.equal(s3.resolvedMapAnchorEntityId, 'place:stykkisholmur')

    const sBack = controller.goBack()
    assert.equal(sBack.activeView, 'graph')
    assert.equal(navEvents.length, 4)
  })

  it('propagates local edits synchronously across all 4 views and persists via host bridge', () => {
    let provided: WorldGraphLoopController | undefined
    const patches: Array<{ entityId: string; patch: PlusEntityPatch }> = []
    const relationsUpserted: PlusRelation[] = []
    let currentSnapshot = buildFixtureWorld()

    const host: PlusHost = {
      coreVersion: '0.6.0',
      locale: 'zh',
      log: () => {},
      worldGraph: {
        getSnapshot: () => currentSnapshot,
        patchEntity: (entityId, patch) => {
          patches.push({ entityId, patch })
        },
        upsertRelation: (rel) => {
          relationsUpserted.push(rel)
        },
        provideService: (serviceId, service) => {
          if (serviceId === WORLD_GRAPH_LOOP_SERVICE_ID) {
            provided = service as WorldGraphLoopController
          }
          return () => {
            provided = undefined
          }
        },
      },
    }

    const registry = createPlusRegistry()
    registry.register(worldGraphLoopExtension)
    const dispose = registry.activateAll(host)
    assert.ok(provided)

    provided.updateEntity('place:reykjavik', {
      title: { default: 'Reykjavik Aurora Base', zh: '雷克雅未克·极光大本营', en: 'Reykjavik Aurora Base' },
      tags: ['iceland', 'aurora', 'edited'],
    })

    const views = provided.getProjections()
    assert.equal(views.map.find((m) => m.entityId === 'place:reykjavik')?.title, '雷克雅未克·极光大本营')
    assert.equal(views.timeline.find((t) => t.entityId === 'place:reykjavik')?.title, '雷克雅未克·极光大本营')
    assert.equal(views.graph.nodes.find((n) => n.id === 'place:reykjavik')?.title, '雷克雅未克·极光大本营')
    assert.equal(views.collection.items.find((c) => c.entityId === 'place:reykjavik')?.title, '雷克雅未克·极光大本营')
    assert.equal(patches.length, 1)

    provided.confirmSuggestedRelation('rel:ai-film-rek')
    assert.equal(relationsUpserted.length, 1)
    assert.equal(relationsUpserted[0].confirmed, true)

    // Keep TS happy with currentSnapshot reference
    currentSnapshot = provided.getSnapshot()
    assert.equal(currentSnapshot.entities.length, 5)

    dispose()
    assert.equal(provided, undefined)
  })

  it('enforces permission-scoped share projection and D16 anchor precision degradation', () => {
    const controller = createWorldGraphLoopController(buildFixtureWorld(), { locale: 'zh' })

    // Public viewer: sees ONLY public entities (reykjavik + placeless film), private/friends/link excluded, city precision degraded
    const pub = controller.buildShareBundle({ viewerRole: 'public', maxPrecision: 'city' })
    assert.deepEqual(
      pub.projections.collection.items.map((i) => i.entityId).sort(),
      ['film:walter-mitty', 'place:reykjavik'],
    )
    assert.ok(pub.excludedEntityIds.includes('note:private-home'))
    assert.ok(pub.excludedEntityIds.includes('place:stykkisholmur'))
    assert.ok(pub.excludedEntityIds.includes('place:secret-camp'))
    // Edges touching private or friends-only nodes must be stripped
    assert.equal(pub.projections.graph.edges.length, 0)
    // Precision degraded from exact -> city (rounded coords + exact street placeLabel stripped)
    const pubRek = pub.projections.map.find((m) => m.entityId === 'place:reykjavik')
    assert.equal(pubRek?.precision, 'city')
    assert.equal(pubRek?.placeLabel, undefined)
    assert.notEqual(pubRek?.lat, 64.1466)

    // Friend viewer with city precision: sees public + friends + link, NEVER private
    const friend = controller.buildShareBundle({ viewerRole: 'friend', maxPrecision: 'city' })
    assert.equal(friend.excludedEntityIds.includes('note:private-home'), true)
    assert.equal(friend.projections.collection.items.length, 4)
    // Link-only secret camp is visible in Collection/Timeline as placeless, NOT on Map because its own anchor precision is hidden
    assert.equal(friend.projections.map.some((m) => m.entityId === 'place:secret-camp'), false)
    assert.equal(friend.projections.collection.items.some((c) => c.entityId === 'place:secret-camp'), true)
    // Confirmed user relation film -> stykkisholmur IS preserved for friends
    assert.equal(friend.projections.graph.edges.some((e) => e.id === 'rel:film-styk'), true)
  })
})
