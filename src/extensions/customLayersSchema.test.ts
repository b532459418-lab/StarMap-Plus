import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type { PlusHost } from '../host.ts'
import { createPlusRegistry } from '../registry.ts'
import {
  CUSTOM_LAYER_BUNDLE_FORMAT,
  CUSTOM_LAYERS_SERVICE_ID,
  createCustomLayerSchemaController,
  customLayersSchemaExtension,
} from './customLayersSchema.ts'
import type { CreateCustomLayerInput, CustomLayerSchemaController } from './customLayersSchema.ts'

const buildCoffeeLayerInput = (): CreateCustomLayerInput => ({
  id: 'custom.specialty_coffee',
  name: { default: 'Specialty Coffee Roasters', zh: '精品咖啡烘焙图谱', en: 'Specialty Coffee Roasters' },
  description: '记录全球精品咖啡馆的烘焙度、产区、海拔与手冲评分（官方探店模板无法表达烘焙与产区字段）',
  locationMode: 'required',
  strictFields: true,
  templateGapReason: '官方通用探店模板缺少烘焙度枚举、豆种产区与冲煮评分步长校验',
  fields: [
    {
      key: 'roast',
      label: { default: 'Roast', zh: '烘焙度', en: 'Roast' },
      type: 'enum',
      required: true,
      options: ['light', 'medium', 'dark'],
    },
    {
      key: 'score',
      label: { default: 'Cupping Score', zh: '杯测评分', en: 'Cupping Score' },
      type: 'rating',
      required: true,
      min: 1,
      max: 5,
      step: 0.5,
    },
    {
      key: 'visitedOn',
      label: { default: 'Visited Date', zh: '打卡日期', en: 'Visited Date' },
      type: 'date',
      required: true,
    },
    {
      key: 'notes',
      label: { default: 'Flavor Tags', zh: '风味标签', en: 'Flavor Tags' },
      type: 'tags',
      maxItems: 5,
      defaultValue: ['clean'],
    },
    {
      key: 'roasterUrl',
      label: { default: 'Website', zh: '官网链接', en: 'Website' },
      type: 'url',
    },
    {
      key: 'beansBought',
      label: { default: 'Bought Beans', zh: '是否买豆', en: 'Bought Beans' },
      type: 'boolean',
      defaultValue: false,
    },
  ],
})

describe('StarMap Plus V1.1+ customLayersSchemaExtension', () => {
  it('blocks reserved official Core layer ids and creates valid custom layers at schemaVersion 1', () => {
    const controller = createCustomLayerSchemaController()

    assert.throws(
      () => controller.createLayer({ ...buildCoffeeLayerInput(), id: 'travel' }),
      /reserved official Core layer/,
    )
    assert.throws(
      () => controller.createLayer({ ...buildCoffeeLayerInput(), id: 'custom.want_to_go' }),
      /reserved official Core layer/,
    )
    assert.throws(
      () => controller.createLayer({ ...buildCoffeeLayerInput(), id: 'Bad Layer!' }),
      /invalid custom layer id/,
    )

    const created = controller.createLayer(buildCoffeeLayerInput())
    assert.equal(created.id, 'custom.specialty_coffee')
    assert.equal(created.schemaVersion, 1)
    assert.equal(created.fields.length, 6)
  })

  it('strictly validates all field types, locationMode, unknown keys, and applies default values', () => {
    const controller = createCustomLayerSchemaController()
    controller.createLayer(buildCoffeeLayerInput())

    // Missing location, invalid enum, bad rating step, bad date, bad url, unknown field
    const invalid = controller.upsertRecord({
      id: 'rec:bad',
      layerId: 'custom.specialty_coffee',
      title: 'Broken Entry',
      values: {
        roast: 'charcoal',
        score: 4.3,
        visitedOn: '2026/10/12',
        roasterUrl: 'ftp://example.com',
        extraJunk: 123,
      },
    })
    assert.equal(invalid.ok, false)
    if (!invalid.ok) {
      const codes = new Set(invalid.issues.map((i) => i.code))
      assert.ok(codes.has('LOCATION_REQUIRED'))
      assert.ok(codes.has('INVALID_OPTION'))
      assert.ok(codes.has('INVALID_FORMAT'))
      assert.ok(codes.has('UNKNOWN_FIELD'))
    }

    // Valid record with omitted optional defaults gets backfilled cleanly
    const valid = controller.upsertRecord({
      id: 'rec:rek-roasters',
      layerId: 'custom.specialty_coffee',
      title: 'Reykjavik Roasters',
      location: { lat: 64.1436, lng: -21.9288, label: 'Karastigur 1' },
      values: {
        roast: 'light',
        score: 4.5,
        visitedOn: '2026-10-12',
        roasterUrl: 'https://reykjavikroasters.is',
      },
    })
    assert.equal(valid.ok, true)
    if (valid.ok) {
      assert.deepEqual(valid.value.values.notes, ['clean'])
      assert.equal(valid.value.values.beansBought, false)
      assert.equal(valid.value.schemaVersion, 1)
    }
  })

  it('aborts failing schema migrations atomically and succeeds with rename, valueMap, and backfill on v1 -> v2', () => {
    const controller = createCustomLayerSchemaController()
    controller.createLayer(buildCoffeeLayerInput())
    const seeded = controller.upsertRecord({
      id: 'rec:rek-roasters',
      layerId: 'custom.specialty_coffee',
      title: 'Reykjavik Roasters',
      location: { lat: 64.1436, lng: -21.9288 },
      values: {
        roast: 'light',
        score: 4.5,
        visitedOn: '2026-10-12',
      },
    })
    assert.equal(seeded.ok, true)

    // Failing migration: narrows enum options WITHOUT remapping existing "light" value -> must abort atomically!
    const failedMig = controller.migrateLayer('custom.specialty_coffee', {
      note: 'Broken enum narrowing',
      operations: [
        {
          op: 'update_field',
          key: 'roast',
          patch: { options: ['nordic_light', 'omni'] },
        },
      ],
    })
    assert.equal(failedMig.ok, false)
    assert.equal(controller.getLayer('custom.specialty_coffee')?.schemaVersion, 1)
    assert.equal(controller.listRecords('custom.specialty_coffee')[0].values.roast, 'light')

    // Valid migration v1 -> v2: rename roast -> roastLevel, remap light -> nordic_light, add elevationMeters with backfill
    const mig = controller.migrateLayer('custom.specialty_coffee', {
      note: 'Upgrade to Nordic roast scale & add bean elevation',
      operations: [
        {
          op: 'rename_field',
          fromKey: 'roast',
          toKey: 'roastLevel',
          newLabel: { default: 'Roast Level', zh: '北欧烘焙度', en: 'Roast Level' },
        },
        {
          op: 'update_field',
          key: 'roastLevel',
          patch: { options: ['nordic_light', 'medium', 'dark'] },
          valueMap: { light: 'nordic_light' },
        },
        {
          op: 'add_field',
          field: {
            key: 'elevationMeters',
            label: { default: 'Elevation (m)', zh: '产区海拔(m)', en: 'Elevation (m)' },
            type: 'number',
            required: true,
            min: 200,
            max: 3000,
            integer: true,
          },
          backfillValue: 1850,
        },
      ],
    })
    assert.equal(mig.ok, true)
    if (mig.ok) {
      assert.equal(mig.fromVersion, 1)
      assert.equal(mig.toVersion, 2)
      assert.equal(mig.migratedRecordCount, 1)
    }

    const v2Record = controller.listRecords('custom.specialty_coffee')[0]
    assert.equal(v2Record.schemaVersion, 2)
    assert.equal(v2Record.values.roastLevel, 'nordic_light')
    assert.equal(v2Record.values.roast, undefined)
    assert.equal(v2Record.values.elevationMeters, 1850)

    // Restore back to v1 and confirm both schema definition AND pre-migration record values recover losslessly
    const restored = controller.restoreSchemaVersion('custom.specialty_coffee', 1)
    assert.equal(restored.schema.schemaVersion, 1)
    assert.equal(restored.restoredRecordCount, 1)
    const v1Record = controller.listRecords('custom.specialty_coffee')[0]
    assert.equal(v1Record.schemaVersion, 1)
    assert.equal(v1Record.values.roast, 'light')
    assert.equal(v1Record.values.roastLevel, undefined)
    assert.equal(controller.getLayerHistory('custom.specialty_coffee').length, 2)
  })

  it('exports portable JSON bundle, re-imports cleanly, rejects corrupt bundles, and integrates via PlusRegistry', () => {
    let persistedBundle: unknown = null
    let svc: CustomLayerSchemaController | undefined

    const host: PlusHost = {
      coreVersion: '0.6.0',
      locale: 'zh',
      log: () => {},
      customLayers: {
        loadBundle: () => persistedBundle,
        saveBundle: (bundle) => {
          persistedBundle = bundle
        },
        provideService: (id, service) => {
          if (id === CUSTOM_LAYERS_SERVICE_ID) svc = service as CustomLayerSchemaController
          return () => {
            svc = undefined
          }
        },
      },
    }

    const reg = createPlusRegistry()
    reg.register(customLayersSchemaExtension)
    const dispose1 = reg.activateAll(host)
    assert.ok(svc)

    svc.createLayer(buildCoffeeLayerInput())
    const addRes = svc.upsertRecord({
      id: 'rec:kurasu',
      layerId: 'custom.specialty_coffee',
      title: 'Kurasu Kyoto',
      location: { lat: 34.9896, lng: 135.7581 },
      values: { roast: 'medium', score: 5, visitedOn: '2026-10-22' },
    })
    assert.equal(addRes.ok, true)

    const exported = svc.exportBundle()
    assert.equal(exported.format, CUSTOM_LAYER_BUNDLE_FORMAT)
    assert.equal(exported.layers.length, 1)
    assert.equal(exported.records.length, 1)
    assert.ok(persistedBundle)

    dispose1()
    assert.equal(svc, undefined)

    // Reactivate with persistedBundle -> automatically restores from host SQLite/JSON storage!
    const getSvc = (): CustomLayerSchemaController | undefined => svc
    const dispose2 = reg.activateAll(host)
    const restoredSvc = getSvc()
    assert.ok(restoredSvc)
    assert.equal(restoredSvc.listLayers().length, 1)
    assert.equal(restoredSvc.listRecords('custom.specialty_coffee')[0].title, 'Kurasu Kyoto')

    // Rejects tampered/corrupt import bundle atomically without wiping existing state
    assert.throws(
      () =>
        restoredSvc.importBundle({
          format: CUSTOM_LAYER_BUNDLE_FORMAT,
          exportedAt: '2026-12-10T00:00:00Z',
          layers: exported.layers,
          records: [
            {
              ...exported.records[0],
              values: { roast: 'invalid_option', score: 99, visitedOn: 'bad' },
            },
          ],
          histories: {},
        }),
      /failed validation/,
    )
    assert.equal(restoredSvc.listRecords('custom.specialty_coffee')[0].title, 'Kurasu Kyoto')

    dispose2()
  })
})
