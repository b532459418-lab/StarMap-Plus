/**
 * StarMap Plus V1.1+ Extension: Custom Layers & Advanced Schema Engine (`plus.custom_layers_schema`).
 *
 * Capabilities:
 * - User-defined custom layers with strict ID isolation from reserved Core official layers
 * - Rich field type definitions (`string`, `number`, `boolean`, `date`, `enum`, `url`, `rating`, `tags`)
 * - Strict record validation with default-value backfill & structured error diagnostics
 * - Atomic schema version upgrades (`vN -> vN+1`) with dry-run record validation & rollback safety
 * - Lossless schema definition + record restore to any prior historical version
 * - Portable versioned JSON export/import envelope (`starmap.plus.custom-layers.v1`) for SQLite backup/recovery
 *
 * Pure erasable-only TypeScript with zero runtime I/O.
 */

import { definePlusExtension } from '../extension.ts'
import type { PlusHost, PlusLocalizedText } from '../host.ts'

export const CUSTOM_LAYERS_SERVICE_ID = 'plus.custom_layers_schema.controller'
export const CUSTOM_LAYER_BUNDLE_FORMAT = 'starmap.plus.custom-layers.v1'

export const RESERVED_OFFICIAL_LAYER_IDS: ReadonlySet<string> = new Set([
  'travel',
  'want_to_go',
  'cinema',
  'food',
  'marathon',
  'system',
])

export type CustomFieldType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'date'
  | 'enum'
  | 'url'
  | 'rating'
  | 'tags'

export type CustomLayerLocationMode = 'required' | 'optional' | 'none'

export interface CustomFieldDefinition {
  readonly key: string
  readonly label: PlusLocalizedText
  readonly type: CustomFieldType
  readonly required?: boolean
  readonly defaultValue?: unknown
  readonly deprecated?: boolean
  // String constraints
  readonly minLength?: number
  readonly maxLength?: number
  readonly pattern?: string
  // Number / rating constraints
  readonly min?: number
  readonly max?: number
  readonly integer?: boolean
  readonly step?: number
  readonly unit?: string
  // Enum constraints
  readonly options?: readonly string[]
  readonly multiple?: boolean
  // Tags constraints
  readonly maxItems?: number
}

export interface CustomLayerSchemaDefinition {
  readonly id: string
  readonly name: PlusLocalizedText
  readonly description?: string
  readonly icon?: string
  readonly accent?: string
  readonly locationMode: CustomLayerLocationMode
  readonly strictFields?: boolean
  readonly templateGapReason?: string
  readonly schemaVersion: number
  readonly fields: readonly CustomFieldDefinition[]
  readonly createdAt: string
  readonly updatedAt: string
}

export interface CustomLayerRecord {
  readonly id: string
  readonly layerId: string
  readonly schemaVersion: number
  readonly title: string
  readonly location?: { readonly lat: number; readonly lng: number; readonly label?: string }
  readonly values: Readonly<Record<string, unknown>>
  readonly createdAt: string
  readonly updatedAt: string
}

export interface CustomLayerRevisionSnapshot {
  readonly version: number
  readonly savedAt: string
  readonly note?: string
  readonly schema: CustomLayerSchemaDefinition
  readonly records: readonly CustomLayerRecord[]
}

export interface FieldValidationIssue {
  readonly fieldKey: string
  readonly code:
    | 'REQUIRED_MISSING'
    | 'INVALID_TYPE'
    | 'OUT_OF_RANGE'
    | 'INVALID_FORMAT'
    | 'INVALID_OPTION'
    | 'UNKNOWN_FIELD'
    | 'LOCATION_REQUIRED'
    | 'LOCATION_FORBIDDEN'
  readonly message: string
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly issues: readonly FieldValidationIssue[] }

export type SchemaMigrationOp =
  | {
      readonly op: 'add_field'
      readonly field: CustomFieldDefinition
      readonly backfillValue?: unknown
    }
  | {
      readonly op: 'rename_field'
      readonly fromKey: string
      readonly toKey: string
      readonly newLabel?: PlusLocalizedText
    }
  | {
      readonly op: 'update_field'
      readonly key: string
      readonly patch: Partial<Omit<CustomFieldDefinition, 'key'>>
      readonly valueMap?: Readonly<Record<string, unknown>>
      readonly coerce?: 'to_number' | 'to_string' | 'to_tags'
    }
  | {
      readonly op: 'deprecate_field'
      readonly key: string
    }
  | {
      readonly op: 'remove_field'
      readonly key: string
    }

export interface SchemaMigrationPlan {
  readonly note?: string
  readonly operations: readonly SchemaMigrationOp[]
}

export type MigrationResult =
  | {
      readonly ok: true
      readonly fromVersion: number
      readonly toVersion: number
      readonly migratedRecordCount: number
      readonly schema: CustomLayerSchemaDefinition
    }
  | {
      readonly ok: false
      readonly fromVersion: number
      readonly issues: readonly (FieldValidationIssue & { readonly recordId?: string })[]
    }

export interface CustomLayerExportEnvelope {
  readonly format: typeof CUSTOM_LAYER_BUNDLE_FORMAT
  readonly exportedAt: string
  readonly layers: readonly CustomLayerSchemaDefinition[]
  readonly records: readonly CustomLayerRecord[]
  readonly histories: Readonly<Record<string, readonly CustomLayerRevisionSnapshot[]>>
}

export interface CreateCustomLayerInput {
  readonly id: string
  readonly name: PlusLocalizedText
  readonly description?: string
  readonly icon?: string
  readonly accent?: string
  readonly locationMode: CustomLayerLocationMode
  readonly strictFields?: boolean
  readonly templateGapReason?: string
  readonly fields: readonly CustomFieldDefinition[]
}

export interface UpsertRecordInput {
  readonly id: string
  readonly layerId: string
  readonly title: string
  readonly location?: { readonly lat: number; readonly lng: number; readonly label?: string }
  readonly values: Readonly<Record<string, unknown>>
}

export interface CustomLayerSchemaController {
  readonly listLayers: () => readonly CustomLayerSchemaDefinition[]
  readonly getLayer: (layerId: string) => CustomLayerSchemaDefinition | undefined
  readonly getLayerHistory: (layerId: string) => readonly CustomLayerRevisionSnapshot[]
  readonly createLayer: (input: CreateCustomLayerInput) => CustomLayerSchemaDefinition
  readonly validateRecord: (
    schema: CustomLayerSchemaDefinition,
    input: Pick<UpsertRecordInput, 'location' | 'values'>,
  ) => ValidationResult<Readonly<Record<string, unknown>>>
  readonly upsertRecord: (input: UpsertRecordInput) => ValidationResult<CustomLayerRecord>
  readonly listRecords: (layerId: string) => readonly CustomLayerRecord[]
  readonly migrateLayer: (layerId: string, plan: SchemaMigrationPlan) => MigrationResult
  readonly restoreSchemaVersion: (
    layerId: string,
    targetVersion: number,
  ) => { readonly schema: CustomLayerSchemaDefinition; readonly restoredRecordCount: number }
  readonly exportBundle: () => CustomLayerExportEnvelope
  readonly importBundle: (
    raw: unknown,
    options?: { readonly mode?: 'replace' | 'merge' },
  ) => { readonly layerCount: number; readonly recordCount: number }
  readonly subscribe: (listener: () => void) => () => void
  readonly dispose: () => void
}

const SLUG_RE = /^[a-z][a-z0-9_.-]{1,47}$/
const FIELD_KEY_RE = /^[a-zA-Z][a-zA-Z0-9_]{0,47}$/
const ISO_DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

const deepClone = <T>(val: T): T => JSON.parse(JSON.stringify(val)) as T

const validateSchemaDefinition = (input: {
  readonly id: string
  readonly fields: readonly CustomFieldDefinition[]
}): void => {
  if (!SLUG_RE.test(input.id)) {
    throw new Error(`StarMap Plus: invalid custom layer id "${input.id}".`)
  }
  const normalizedBase = input.id.replace(/^custom\./, '')
  if (RESERVED_OFFICIAL_LAYER_IDS.has(input.id) || RESERVED_OFFICIAL_LAYER_IDS.has(normalizedBase)) {
    throw new Error(`StarMap Plus: layer id "${input.id}" collides with a reserved official Core layer.`)
  }
  if (!input.fields.length) {
    throw new Error('StarMap Plus: custom layer schema must declare at least one field.')
  }
  const seenKeys = new Set<string>()
  for (const field of input.fields) {
    if (!FIELD_KEY_RE.test(field.key)) {
      throw new Error(`StarMap Plus: invalid field key "${field.key}".`)
    }
    if (seenKeys.has(field.key)) {
      throw new Error(`StarMap Plus: duplicate field key "${field.key}".`)
    }
    seenKeys.add(field.key)
    if (field.type === 'enum' && (!field.options || !field.options.length)) {
      throw new Error(`StarMap Plus: enum field "${field.key}" must specify non-empty options.`)
    }
  }
}

const validateFieldValue = (
  field: CustomFieldDefinition,
  rawValue: unknown,
  issues: FieldValidationIssue[],
): unknown => {
  const value = rawValue === undefined ? field.defaultValue : rawValue

  if (value === undefined || value === null || value === '') {
    if (field.required) {
      issues.push({
        fieldKey: field.key,
        code: 'REQUIRED_MISSING',
        message: `Field "${field.key}" is required.`,
      })
    }
    return undefined
  }

  switch (field.type) {
    case 'string': {
      if (typeof value !== 'string') {
        issues.push({ fieldKey: field.key, code: 'INVALID_TYPE', message: `Field "${field.key}" must be a string.` })
        return value
      }
      if (field.minLength !== undefined && value.length < field.minLength) {
        issues.push({ fieldKey: field.key, code: 'OUT_OF_RANGE', message: `Field "${field.key}" shorter than ${field.minLength}.` })
      }
      if (field.maxLength !== undefined && value.length > field.maxLength) {
        issues.push({ fieldKey: field.key, code: 'OUT_OF_RANGE', message: `Field "${field.key}" exceeds ${field.maxLength} chars.` })
      }
      if (field.pattern) {
        const re = new RegExp(field.pattern)
        if (!re.test(value)) {
          issues.push({ fieldKey: field.key, code: 'INVALID_FORMAT', message: `Field "${field.key}" does not match pattern ${field.pattern}.` })
        }
      }
      return value
    }

    case 'number': {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        issues.push({ fieldKey: field.key, code: 'INVALID_TYPE', message: `Field "${field.key}" must be a finite number.` })
        return value
      }
      if (field.integer && !Number.isInteger(value)) {
        issues.push({ fieldKey: field.key, code: 'INVALID_FORMAT', message: `Field "${field.key}" must be an integer.` })
      }
      if (field.min !== undefined && value < field.min) {
        issues.push({ fieldKey: field.key, code: 'OUT_OF_RANGE', message: `Field "${field.key}" must be >= ${field.min}.` })
      }
      if (field.max !== undefined && value > field.max) {
        issues.push({ fieldKey: field.key, code: 'OUT_OF_RANGE', message: `Field "${field.key}" must be <= ${field.max}.` })
      }
      return value
    }

    case 'boolean': {
      if (typeof value !== 'boolean') {
        issues.push({ fieldKey: field.key, code: 'INVALID_TYPE', message: `Field "${field.key}" must be a boolean.` })
      }
      return value
    }

    case 'date': {
      if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) {
        issues.push({ fieldKey: field.key, code: 'INVALID_FORMAT', message: `Field "${field.key}" must be YYYY-MM-DD.` })
      }
      return value
    }

    case 'enum': {
      const opts = new Set(field.options ?? [])
      if (field.multiple) {
        if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
          issues.push({ fieldKey: field.key, code: 'INVALID_TYPE', message: `Field "${field.key}" must be a string array.` })
          return value
        }
        const bad = value.find((v) => !opts.has(v))
        if (bad !== undefined) {
          issues.push({ fieldKey: field.key, code: 'INVALID_OPTION', message: `Field "${field.key}" contains invalid option "${bad}".` })
        }
        return [...value]
      }
      if (typeof value !== 'string' || !opts.has(value)) {
        issues.push({ fieldKey: field.key, code: 'INVALID_OPTION', message: `Field "${field.key}" must be one of: ${(field.options ?? []).join(', ')}.` })
      }
      return value
    }

    case 'url': {
      if (typeof value !== 'string') {
        issues.push({ fieldKey: field.key, code: 'INVALID_TYPE', message: `Field "${field.key}" must be a URL string.` })
        return value
      }
      try {
        const parsed = new URL(value)
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          issues.push({ fieldKey: field.key, code: 'INVALID_FORMAT', message: `Field "${field.key}" must use http or https.` })
        }
      } catch {
        issues.push({ fieldKey: field.key, code: 'INVALID_FORMAT', message: `Field "${field.key}" is not a valid URL.` })
      }
      return value
    }

    case 'rating': {
      const min = field.min ?? 1
      const max = field.max ?? 5
      const step = field.step ?? 0.5
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        issues.push({ fieldKey: field.key, code: 'INVALID_TYPE', message: `Rating "${field.key}" must be a number.` })
        return value
      }
      if (value < min || value > max) {
        issues.push({ fieldKey: field.key, code: 'OUT_OF_RANGE', message: `Rating "${field.key}" must be between ${min} and ${max}.` })
      } else if (step > 0) {
        const steps = (value - min) / step
        if (Math.abs(steps - Math.round(steps)) > 1e-6) {
          issues.push({ fieldKey: field.key, code: 'INVALID_FORMAT', message: `Rating "${field.key}" must align with step ${step}.` })
        }
      }
      return value
    }

    case 'tags': {
      if (!Array.isArray(value) || value.some((t) => typeof t !== 'string' || !t.trim())) {
        issues.push({ fieldKey: field.key, code: 'INVALID_TYPE', message: `Tags "${field.key}" must be an array of non-empty strings.` })
        return value
      }
      if (field.maxItems !== undefined && value.length > field.maxItems) {
        issues.push({ fieldKey: field.key, code: 'OUT_OF_RANGE', message: `Tags "${field.key}" exceeds maxItems (${field.maxItems}).` })
      }
      return [...new Set(value.map((t) => t.trim()))]
    }
  }
}

export const validateCustomRecord = (
  schema: CustomLayerSchemaDefinition,
  input: Pick<UpsertRecordInput, 'location' | 'values'>,
): ValidationResult<Readonly<Record<string, unknown>>> => {
  const issues: FieldValidationIssue[] = []

  if (schema.locationMode === 'required' && !input.location) {
    issues.push({
      fieldKey: '$location',
      code: 'LOCATION_REQUIRED',
      message: `Layer "${schema.id}" requires geographic coordinates.`,
    })
  } else if (schema.locationMode === 'none' && input.location) {
    issues.push({
      fieldKey: '$location',
      code: 'LOCATION_FORBIDDEN',
      message: `Layer "${schema.id}" is placeless (locationMode=none).`,
    })
  }

  const fieldByKey = new Map(schema.fields.map((f) => [f.key, f]))
  if (schema.strictFields) {
    for (const key of Object.keys(input.values)) {
      if (!fieldByKey.has(key)) {
        issues.push({
          fieldKey: key,
          code: 'UNKNOWN_FIELD',
          message: `Unknown field "${key}" is rejected by strictFields on layer "${schema.id}".`,
        })
      }
    }
  }

  const normalized: Record<string, unknown> = {}
  for (const field of schema.fields) {
    const out = validateFieldValue(field, input.values[field.key], issues)
    if (out !== undefined) normalized[field.key] = out
  }

  if (!schema.strictFields) {
    for (const [k, v] of Object.entries(input.values)) {
      if (!fieldByKey.has(k)) normalized[k] = v
    }
  }

  if (issues.length) return { ok: false, issues }
  return { ok: true, value: normalized }
}

const applyCoercion = (
  val: unknown,
  coerce: 'to_number' | 'to_string' | 'to_tags' | undefined,
): unknown => {
  if (val === undefined || val === null || !coerce) return val
  if (coerce === 'to_number') {
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : val
  }
  if (coerce === 'to_string') {
    return Array.isArray(val) ? val.join(', ') : String(val)
  }
  if (coerce === 'to_tags') {
    if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean)
    return String(val)
      .split(/[,，;；]+/)
      .map((s) => s.trim())
      .filter(Boolean)
  }
  return val
}

export const createCustomLayerSchemaController = (
  options: {
    readonly onPersist?: (bundle: CustomLayerExportEnvelope) => void
  } = {},
): CustomLayerSchemaController => {
  const layers = new Map<string, CustomLayerSchemaDefinition>()
  const recordsByLayer = new Map<string, Map<string, CustomLayerRecord>>()
  const histories = new Map<string, CustomLayerRevisionSnapshot[]>()
  const listeners = new Set<() => void>()

  const buildEnvelope = (): CustomLayerExportEnvelope => {
    const allRecords: CustomLayerRecord[] = []
    for (const map of recordsByLayer.values()) {
      for (const rec of map.values()) allRecords.push(deepClone(rec))
    }
    const histObj: Record<string, readonly CustomLayerRevisionSnapshot[]> = {}
    for (const [layerId, snaps] of histories.entries()) {
      histObj[layerId] = deepClone(snaps)
    }
    return {
      format: CUSTOM_LAYER_BUNDLE_FORMAT,
      exportedAt: new Date().toISOString(),
      layers: [...layers.values()].map((l) => deepClone(l)),
      records: allRecords,
      histories: histObj,
    }
  }

  const notifyAndPersist = () => {
    options.onPersist?.(buildEnvelope())
    for (const listener of listeners) listener()
  }

  const createLayer = (input: CreateCustomLayerInput): CustomLayerSchemaDefinition => {
    validateSchemaDefinition(input)
    if (layers.has(input.id)) {
      throw new Error(`StarMap Plus: custom layer "${input.id}" already exists.`)
    }
    const now = new Date().toISOString()
    const schema: CustomLayerSchemaDefinition = {
      id: input.id,
      name: deepClone(input.name),
      description: input.description,
      icon: input.icon,
      accent: input.accent,
      locationMode: input.locationMode,
      strictFields: input.strictFields ?? true,
      templateGapReason: input.templateGapReason,
      schemaVersion: 1,
      fields: deepClone(input.fields),
      createdAt: now,
      updatedAt: now,
    }
    layers.set(schema.id, schema)
    recordsByLayer.set(schema.id, new Map())
    histories.set(schema.id, [])
    notifyAndPersist()
    return deepClone(schema)
  }

  const upsertRecord = (input: UpsertRecordInput): ValidationResult<CustomLayerRecord> => {
    const schema = layers.get(input.layerId)
    if (!schema) {
      throw new Error(`StarMap Plus: unknown custom layer "${input.layerId}".`)
    }
    const checked = validateCustomRecord(schema, { location: input.location, values: input.values })
    if (!checked.ok) return checked

    const bucket = recordsByLayer.get(schema.id)!
    const prev = bucket.get(input.id)
    const now = new Date().toISOString()
    const record: CustomLayerRecord = {
      id: input.id,
      layerId: schema.id,
      schemaVersion: schema.schemaVersion,
      title: input.title,
      location: input.location ? { ...input.location } : undefined,
      values: deepClone(checked.value),
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    }
    bucket.set(record.id, record)
    notifyAndPersist()
    return { ok: true, value: deepClone(record) }
  }

  const migrateLayer = (layerId: string, plan: SchemaMigrationPlan): MigrationResult => {
    const current = layers.get(layerId)
    if (!current) {
      throw new Error(`StarMap Plus: unknown custom layer "${layerId}".`)
    }
    if (!plan.operations.length) {
      throw new Error('StarMap Plus: migration plan must include at least one operation.')
    }

    const nextFields: CustomFieldDefinition[] = deepClone([...current.fields])
    const currentRecords = [...(recordsByLayer.get(layerId)?.values() ?? [])]
    const workingRecords: Array<{ record: CustomLayerRecord; values: Record<string, unknown> }> = currentRecords.map(
      (rec) => ({
        record: deepClone(rec),
        values: deepClone({ ...rec.values }),
      }),
    )

    // 1. Apply schema + data operations on working copies (atomic dry-run)
    for (const op of plan.operations) {
      if (op.op === 'add_field') {
        if (nextFields.some((f) => f.key === op.field.key)) {
          return {
            ok: false,
            fromVersion: current.schemaVersion,
            issues: [{ fieldKey: op.field.key, code: 'INVALID_FORMAT', message: `Field "${op.field.key}" already exists.` }],
          }
        }
        nextFields.push(deepClone(op.field))
        const fill = op.backfillValue !== undefined ? op.backfillValue : op.field.defaultValue
        if (fill !== undefined) {
          for (const wr of workingRecords) {
            if (wr.values[op.field.key] === undefined) wr.values[op.field.key] = deepClone(fill)
          }
        }
      } else if (op.op === 'rename_field') {
        const idx = nextFields.findIndex((f) => f.key === op.fromKey)
        if (idx === -1 || nextFields.some((f) => f.key === op.toKey)) {
          return {
            ok: false,
            fromVersion: current.schemaVersion,
            issues: [{ fieldKey: op.fromKey, code: 'INVALID_FORMAT', message: `Cannot rename "${op.fromKey}" -> "${op.toKey}".` }],
          }
        }
        nextFields[idx] = {
          ...nextFields[idx],
          key: op.toKey,
          label: op.newLabel ? deepClone(op.newLabel) : nextFields[idx].label,
        }
        for (const wr of workingRecords) {
          if (op.fromKey in wr.values) {
            wr.values[op.toKey] = wr.values[op.fromKey]
            delete wr.values[op.fromKey]
          }
        }
      } else if (op.op === 'update_field') {
        const idx = nextFields.findIndex((f) => f.key === op.key)
        if (idx === -1) {
          return {
            ok: false,
            fromVersion: current.schemaVersion,
            issues: [{ fieldKey: op.key, code: 'INVALID_FORMAT', message: `Field "${op.key}" not found.` }],
          }
        }
        nextFields[idx] = { ...nextFields[idx], ...deepClone(op.patch), key: op.key }
        for (const wr of workingRecords) {
          if (op.key in wr.values) {
            let v = wr.values[op.key]
            if (op.valueMap && typeof v === 'string' && Object.prototype.hasOwnProperty.call(op.valueMap, v)) {
              v = deepClone(op.valueMap[v])
            }
            v = applyCoercion(v, op.coerce)
            wr.values[op.key] = v
          }
        }
      } else if (op.op === 'deprecate_field') {
        const idx = nextFields.findIndex((f) => f.key === op.key)
        if (idx === -1) {
          return {
            ok: false,
            fromVersion: current.schemaVersion,
            issues: [{ fieldKey: op.key, code: 'INVALID_FORMAT', message: `Field "${op.key}" not found.` }],
          }
        }
        nextFields[idx] = { ...nextFields[idx], deprecated: true, required: false }
      } else if (op.op === 'remove_field') {
        const idx = nextFields.findIndex((f) => f.key === op.key)
        if (idx === -1) {
          return {
            ok: false,
            fromVersion: current.schemaVersion,
            issues: [{ fieldKey: op.key, code: 'INVALID_FORMAT', message: `Field "${op.key}" not found.` }],
          }
        }
        nextFields.splice(idx, 1)
        for (const wr of workingRecords) {
          delete wr.values[op.key]
        }
      }
    }

    const now = new Date().toISOString()
    const nextSchema: CustomLayerSchemaDefinition = {
      ...current,
      schemaVersion: current.schemaVersion + 1,
      fields: nextFields,
      updatedAt: now,
    }
    validateSchemaDefinition(nextSchema)

    // 2. Validate every migrated record against target schema before committing
    const allIssues: Array<FieldValidationIssue & { readonly recordId?: string }> = []
    const finalizedRecords: CustomLayerRecord[] = []
    for (const wr of workingRecords) {
      const checked = validateCustomRecord(nextSchema, {
        location: wr.record.location,
        values: wr.values,
      })
      if (!checked.ok) {
        for (const issue of checked.issues) {
          allIssues.push({ ...issue, recordId: wr.record.id })
        }
      } else {
        finalizedRecords.push({
          ...wr.record,
          schemaVersion: nextSchema.schemaVersion,
          values: checked.value,
          updatedAt: now,
        })
      }
    }

    if (allIssues.length) {
      return { ok: false, fromVersion: current.schemaVersion, issues: allIssues }
    }

    // 3. Commit checkpoint of previous version + promote target schema and records atomically
    const hist = histories.get(layerId) ?? []
    hist.push({
      version: current.schemaVersion,
      savedAt: now,
      note: plan.note,
      schema: deepClone(current),
      records: deepClone(currentRecords),
    })
    histories.set(layerId, hist)

    layers.set(layerId, nextSchema)
    const nextBucket = new Map<string, CustomLayerRecord>()
    for (const rec of finalizedRecords) nextBucket.set(rec.id, rec)
    recordsByLayer.set(layerId, nextBucket)
    notifyAndPersist()

    return {
      ok: true,
      fromVersion: current.schemaVersion,
      toVersion: nextSchema.schemaVersion,
      migratedRecordCount: finalizedRecords.length,
      schema: deepClone(nextSchema),
    }
  }

  const restoreSchemaVersion = (
    layerId: string,
    targetVersion: number,
  ): { readonly schema: CustomLayerSchemaDefinition; readonly restoredRecordCount: number } => {
    const current = layers.get(layerId)
    if (!current) {
      throw new Error(`StarMap Plus: unknown custom layer "${layerId}".`)
    }
    const hist = histories.get(layerId) ?? []
    const targetSnap = [...hist].reverse().find((h) => h.version === targetVersion)
    if (!targetSnap) {
      throw new Error(`StarMap Plus: no saved revision v${targetVersion} for layer "${layerId}".`)
    }

    const now = new Date().toISOString()
    // Save current state as a checkpoint before restoring so restore is itself reversible
    hist.push({
      version: current.schemaVersion,
      savedAt: now,
      note: `Pre-restore snapshot before reverting to v${targetVersion}`,
      schema: deepClone(current),
      records: deepClone([...(recordsByLayer.get(layerId)?.values() ?? [])]),
    })
    histories.set(layerId, hist)

    const restoredSchema: CustomLayerSchemaDefinition = {
      ...deepClone(targetSnap.schema),
      updatedAt: now,
    }
    layers.set(layerId, restoredSchema)

    const restoredBucket = new Map<string, CustomLayerRecord>()
    for (const rec of targetSnap.records) {
      restoredBucket.set(rec.id, deepClone(rec))
    }
    recordsByLayer.set(layerId, restoredBucket)
    notifyAndPersist()

    return {
      schema: deepClone(restoredSchema),
      restoredRecordCount: restoredBucket.size,
    }
  }

  const importBundle = (
    raw: unknown,
    importOptions: { readonly mode?: 'replace' | 'merge' } = {},
  ): { readonly layerCount: number; readonly recordCount: number } => {
    if (!raw || typeof raw !== 'object') {
      throw new Error('StarMap Plus: invalid custom layer bundle (expected object).')
    }
    const env = raw as Partial<CustomLayerExportEnvelope>
    if (env.format !== CUSTOM_LAYER_BUNDLE_FORMAT || !Array.isArray(env.layers) || !Array.isArray(env.records)) {
      throw new Error(`StarMap Plus: unsupported custom layer bundle format "${String(env.format)}".`)
    }

    // Validate all schemas and records atomically before mutating live state
    const stagedLayers = new Map<string, CustomLayerSchemaDefinition>()
    for (const layer of env.layers) {
      validateSchemaDefinition(layer)
      stagedLayers.set(layer.id, deepClone(layer))
    }

    const stagedRecords = new Map<string, Map<string, CustomLayerRecord>>()
    for (const id of stagedLayers.keys()) stagedRecords.set(id, new Map())

    for (const rec of env.records) {
      const schema = stagedLayers.get(rec.layerId)
      if (!schema) {
        throw new Error(`StarMap Plus: imported record "${rec.id}" references missing layer "${rec.layerId}".`)
      }
      const checked = validateCustomRecord(schema, { location: rec.location, values: rec.values })
      if (!checked.ok) {
        throw new Error(
          `StarMap Plus: imported record "${rec.id}" failed validation: ${checked.issues[0]?.message ?? 'invalid'}`,
        )
      }
      stagedRecords.get(rec.layerId)!.set(rec.id, {
        ...deepClone(rec),
        values: checked.value,
      })
    }

    const mode = importOptions.mode ?? 'replace'
    if (mode === 'replace') {
      layers.clear()
      recordsByLayer.clear()
      histories.clear()
    }

    for (const [id, schema] of stagedLayers.entries()) {
      layers.set(id, schema)
      recordsByLayer.set(id, stagedRecords.get(id) ?? new Map())
      const importedHist = env.histories && Array.isArray(env.histories[id]) ? deepClone([...env.histories[id]]) : []
      histories.set(id, importedHist)
    }

    notifyAndPersist()
    return {
      layerCount: stagedLayers.size,
      recordCount: env.records.length,
    }
  }

  return {
    listLayers: () => [...layers.values()].map((l) => deepClone(l)),
    getLayer: (layerId) => {
      const l = layers.get(layerId)
      return l ? deepClone(l) : undefined
    },
    getLayerHistory: (layerId) => deepClone(histories.get(layerId) ?? []),
    createLayer,
    validateRecord: validateCustomRecord,
    upsertRecord,
    listRecords: (layerId) => [...(recordsByLayer.get(layerId)?.values() ?? [])].map((r) => deepClone(r)),
    migrateLayer,
    restoreSchemaVersion,
    exportBundle: buildEnvelope,
    importBundle,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    dispose: () => {
      listeners.clear()
    },
  }
}

export const customLayersSchemaExtension = definePlusExtension({
  id: 'plus.custom_layers_schema',
  label: {
    zh: '自定义图层与高级 Schema 引擎',
    en: 'Custom Layers & Advanced Schema Engine',
  },
  capability: 'schema.custom_layers',
  requiresCore: '>=0.6.0',
  activate: (host: PlusHost) => {
    const bridge = host.customLayers
    const controller = createCustomLayerSchemaController({
      onPersist: (bundle) => bridge?.saveBundle?.(bundle),
    })

    const initial = bridge?.loadBundle?.()
    if (initial) {
      controller.importBundle(initial, { mode: 'replace' })
    }

    const unprovide = bridge?.provideService?.(CUSTOM_LAYERS_SERVICE_ID, controller)
    host.log(
      host.locale === 'zh'
        ? `StarMap Plus: 自定义图层与 Schema 引擎已激活（已加载 ${controller.listLayers().length} 个自定义图层）`
        : `StarMap Plus: custom layers schema engine active (${controller.listLayers().length} custom layers loaded)`,
    )

    return () => {
      if (typeof unprovide === 'function') unprovide()
      controller.dispose()
      host.log(
        host.locale === 'zh'
          ? 'StarMap Plus: 自定义图层与 Schema 引擎已卸载'
          : 'StarMap Plus: custom layers schema engine deactivated',
      )
    }
  },
})
