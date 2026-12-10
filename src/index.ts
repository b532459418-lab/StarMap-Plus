/**
 * Public entry of `@starmap/plus`.
 *
 * Everything exported here is the package API. The dev harness under
 * `src/dev/` is not exported and is not part of the library build.
 */

import packageJson from '../package.json' with { type: 'json' }

export type {
  PlusAnchor,
  PlusAnchorKind,
  PlusAnchorPrecision,
  PlusCustomLayerStorageBridge,
  PlusEntity,
  PlusEntityPatch,
  PlusHost,
  PlusLayerMembership,
  PlusLocale,
  PlusLocalizedText,
  PlusMediaKind,
  PlusNavigationTarget,
  PlusRelation,
  PlusRelationProvenance,
  PlusShareAccessContext,
  PlusShareViewerRole,
  PlusViewMode,
  PlusVisibility,
  PlusWorldGraphBridge,
  PlusWorldSnapshot,
} from './host.ts'
export type {
  PlusCapability,
  PlusDisposable,
  PlusExtension,
  PlusExtensionId,
} from './extension.ts'
export { definePlusExtension } from './extension.ts'
export type { PlusRegistry } from './registry.ts'
export { createPlusRegistry } from './registry.ts'
export { helloExtension } from './extensions/hello.ts'
export type {
  CollectionProjectionItem,
  GraphProjectionEdge,
  GraphProjectionNode,
  MapProjectionItem,
  NavigationState,
  ShareBundleProjection,
  TimelineProjectionItem,
  WorldGraphLoopController,
  WorldSearchHit,
  WorldSearchQuery,
  WorldViewProjections,
} from './extensions/worldGraphLoop.ts'
export {
  WORLD_GRAPH_LOOP_SERVICE_ID,
  createWorldGraphLoopController,
  resolveEntityTitle,
  worldGraphLoopExtension,
} from './extensions/worldGraphLoop.ts'
export type {
  CreateCustomLayerInput,
  CustomFieldDefinition,
  CustomFieldType,
  CustomLayerExportEnvelope,
  CustomLayerLocationMode,
  CustomLayerRecord,
  CustomLayerRevisionSnapshot,
  CustomLayerSchemaController,
  CustomLayerSchemaDefinition,
  FieldValidationIssue,
  MigrationResult,
  SchemaMigrationOp,
  SchemaMigrationPlan,
  UpsertRecordInput,
  ValidationResult,
} from './extensions/customLayersSchema.ts'
export {
  CUSTOM_LAYERS_SERVICE_ID,
  CUSTOM_LAYER_BUNDLE_FORMAT,
  RESERVED_OFFICIAL_LAYER_IDS,
  createCustomLayerSchemaController,
  customLayersSchemaExtension,
  validateCustomRecord,
} from './extensions/customLayersSchema.ts'
export type {
  BrandingNeed,
  CommercialInquiryInput,
  CommercialInquiryResult,
  CommercialInquirySubmission,
  CommercialInquiryValidationIssue,
  DeliveryAudience,
  DeliveryModel,
  LicensingCaseAssessment,
  LicensingCaseKind,
  LicensingUseCaseFlags,
  SupportNeed,
} from './commercial/inquiry.ts'
export {
  COMMERCIAL_INQUIRY_FORMAT,
  COMMERCIAL_ISSUES_BASE_URL,
  LICENSING_CASE_GUIDE,
  classifyCommercialScenario,
  createCommercialInquirySubmission,
  validateCommercialInquiry,
} from './commercial/inquiry.ts'

/** Version of this package, read from package.json at build time. */
export const PLUS_VERSION: string = packageJson.version
