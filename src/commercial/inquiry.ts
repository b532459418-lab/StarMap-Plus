/**
 * StarMap Plus Commercial Licensing Classifier & Project Inquiry Builder.
 *
 * Implements the three canonical PolyForm Perimeter 1.0.1 licensing cases:
 *  1. `internal_use`: free internal business / organizational use
 *  2. `permitted_distribution`: free non-competing distribution carrying LICENSE.md & NOTICE.md
 *  3. `commercial_oem_required`: competing substitute, white-label/OEM, sublicensing, or trademark rights
 *
 * Always separates StarMap Cloud hosting/sync as an independent quote line item.
 * Pure erasable-only TypeScript with zero runtime I/O.
 */

import type { PlusLocale } from '../host.ts'

export const COMMERCIAL_INQUIRY_FORMAT = 'starmap.plus.commercial-inquiry.v1'
export const COMMERCIAL_ISSUES_BASE_URL = 'https://github.com/b532459418-lab/StarMap-Plus/issues/new'

export type LicensingCaseKind =
  | 'internal_use'
  | 'permitted_distribution'
  | 'commercial_oem_required'

export type DeliveryAudience =
  | 'internal_employees'
  | 'named_enterprise_clients'
  | 'public_customers'
  | 'oem_resellers'

export type DeliveryModel =
  | 'self_hosted_internal'
  | 'desktop_bundle'
  | 'hosted_saas'
  | 'sdk_plugin'
  | 'oem_appliance'

export type BrandingNeed =
  | 'keep_perimeter_notice'
  | 'co_branded_starmap_mark'
  | 'white_label_own_brand'

export type SupportNeed =
  | 'none_self_supported'
  | 'updates_and_patches'
  | 'business_sla'
  | 'custom_development'

export interface LicensingUseCaseFlags {
  /** Delivering copies or access outside your own organization. */
  readonly distributesToThirdParties: boolean
  /** Offered as a substitute for StarMap Plus functionality/value (even if free). */
  readonly competesWithPlus: boolean
  /** White-label, OEM, or bundled as part of a commercial product sold to customers. */
  readonly whiteLabelOrOem: boolean
  /** Needs right to sublicense StarMap Plus to downstream third parties. */
  readonly needsSublicense: boolean
  /** Needs right to use the StarMap name or logo (reserved under TRADEMARK.md). */
  readonly needsTrademarkRights: boolean
  /** Keeps LICENSE.md and NOTICE.md intact in distributions. */
  readonly retainsPerimeterNotice: boolean
}

export interface CommercialInquiryInput {
  readonly organizationName: string
  readonly contactName: string
  readonly contactEmail: string
  readonly region: string
  readonly productName: string
  readonly productSummary: string
  readonly deliveryAudience: DeliveryAudience
  readonly deliveryModel: DeliveryModel
  readonly flags: LicensingUseCaseFlags
  readonly brandingNeed: BrandingNeed
  readonly supportNeed: SupportNeed
  readonly estimatedUsers?: number
  readonly targetTimeline?: string
  /** StarMap Cloud hosting & sync is always quoted separately. */
  readonly needsCloudHosting: boolean
  readonly cloudHostingNotes?: string
}

export interface CommercialInquiryValidationIssue {
  readonly field: string
  readonly code: 'REQUIRED' | 'INVALID_EMAIL' | 'INVALID_VALUE'
  readonly message: string
}

export interface LicensingCaseAssessment {
  readonly caseKind: LicensingCaseKind
  readonly commercialLicenseRequired: boolean
  readonly summary: { readonly zh: string; readonly en: string }
  readonly reasons: readonly string[]
  readonly obligations: readonly string[]
  readonly plusQuoteItems: readonly string[]
  readonly cloudHostingSeparateQuote: {
    readonly included: boolean
    readonly lineItemLabel: { readonly zh: string; readonly en: string }
    readonly notes: string
  }
}

export interface CommercialInquirySubmission {
  readonly format: typeof COMMERCIAL_INQUIRY_FORMAT
  readonly submittedAt: string
  readonly referenceId: string
  readonly inquiry: CommercialInquiryInput
  readonly assessment: LicensingCaseAssessment
  readonly markdownSummary: string
  readonly githubIssueUrl: string
}

export type CommercialInquiryResult =
  | { readonly ok: true; readonly submission: CommercialInquirySubmission }
  | { readonly ok: false; readonly issues: readonly CommercialInquiryValidationIssue[] }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const LICENSING_CASE_GUIDE: Readonly<
  Record<
    LicensingCaseKind,
    {
      readonly title: { readonly zh: string; readonly en: string }
      readonly licenseNeeded: boolean
      readonly example: { readonly zh: string; readonly en: string }
    }
  >
> = {
  internal_use: {
    title: { zh: '单位内部使用（免费适用 Perimeter）', en: 'Internal organizational use (free under Perimeter)' },
    licenseNeeded: false,
    example: {
      zh: '设计院或公司在内部部署 StarMap Plus 供员工整理项目地点与资料库，无需购买商业授权（如需要 SLA 或定制开发可单独报价）。',
      en: 'A studio or company deploys StarMap Plus internally for employees to organize project sites. Free under PolyForm Perimeter 1.0.1; support/custom dev is optional.',
    },
  },
  permitted_distribution: {
    title: { zh: '附带告知的普通非竞争性分发（免费适用 Perimeter）', en: 'Non-competing distribution with required notice (free under Perimeter)' },
    licenseNeeded: false,
    example: {
      zh: '学术或非竞争项目原样或修改后随附 LICENSE.md 与 NOTICE.md 分发，不构成 StarMap Plus 替代品、不进行再授权、不使用 StarMap 商标背书。',
      en: 'Distributing copies or patches alongside LICENSE.md and NOTICE.md for a non-competing purpose without sublicensing or StarMap trademark usage.',
    },
  },
  commercial_oem_required: {
    title: { zh: '竞争性白标 / OEM / 再授权 / 商标授权（需独立商业许可）', en: 'Competing product, white-label/OEM, sublicensing, or trademark use (commercial license required)' },
    licenseNeeded: true,
    example: {
      zh: '将 StarMap Plus 改造为竞品服务、白标 OEM 捆绑交付给客户、向第三方再授权，或需要 StarMap 名称与 Logo 使用权，均需按项目签订单独商业许可。',
      en: 'Offering a competing substitute, white-label/OEM bundling, third-party sublicensing, or StarMap trademark usage requires a project-specific commercial license.',
    },
  },
}

/**
 * Deterministically classifies a customer scenario into one of the 3 canonical licensing cases
 * and isolates StarMap Cloud hosting into its own separate quote line item.
 */
export const classifyCommercialScenario = (
  input: Pick<
    CommercialInquiryInput,
    'deliveryAudience' | 'flags' | 'brandingNeed' | 'supportNeed' | 'needsCloudHosting' | 'cloudHostingNotes'
  >,
): LicensingCaseAssessment => {
  const reasons: string[] = []
  const obligations: string[] = []
  const plusQuoteItems: string[] = []

  const needsTrademark =
    input.flags.needsTrademarkRights || input.brandingNeed === 'co_branded_starmap_mark'
  const needsWhiteLabel =
    input.flags.whiteLabelOrOem || input.brandingNeed === 'white_label_own_brand'
  const needsCommercialLicense =
    input.flags.competesWithPlus ||
    needsWhiteLabel ||
    input.flags.needsSublicense ||
    needsTrademark ||
    (input.flags.distributesToThirdParties && !input.flags.retainsPerimeterNotice)

  if (input.flags.competesWithPlus) {
    reasons.push('Product substitutes for StarMap Plus functionality/value (outside Perimeter competition rule).')
    plusQuoteItems.push('Commercial license grant waiving PolyForm Perimeter non-compete for named product')
  }
  if (needsWhiteLabel) {
    reasons.push('OEM / white-label / bundled customer delivery requires explicit distribution & branding terms.')
    plusQuoteItems.push('OEM / white-label distribution rights for specified delivery model')
  }
  if (input.flags.needsSublicense) {
    reasons.push('PolyForm Perimeter 1.0.1 does not grant third-party sublicensing rights.')
    plusQuoteItems.push('Explicit third-party / reseller sublicensing rights')
  }
  if (needsTrademark) {
    reasons.push('StarMap name and logo are reserved under TRADEMARK.md.')
    plusQuoteItems.push('Trademark & co-branding usage addendum (TRADEMARK.md)')
  }
  if (input.flags.distributesToThirdParties && !input.flags.retainsPerimeterNotice) {
    reasons.push('Omitting LICENSE.md / NOTICE.md in external distribution is not permitted under Perimeter.')
    plusQuoteItems.push('Notice-waiver / custom attribution clause in commercial agreement')
  }

  if (input.supportNeed === 'updates_and_patches') {
    plusQuoteItems.push('Scheduled Plus updates & security patch maintenance')
  } else if (input.supportNeed === 'business_sla') {
    plusQuoteItems.push('Business SLA support, priority updates & deployment guidance')
  } else if (input.supportNeed === 'custom_development') {
    plusQuoteItems.push('Dedicated custom development, integration & SLA support')
  }

  let caseKind: LicensingCaseKind
  let summary: { readonly zh: string; readonly en: string }

  if (needsCommercialLicense) {
    caseKind = 'commercial_oem_required'
    summary = {
      zh: '需要独立商业 / OEM 授权（按项目报价）；以下已列出所需授权条款，StarMap Cloud 托管另列计价。',
      en: 'Requires a separate Commercial / OEM license (quoted by project). Required rights are itemized below; StarMap Cloud hosting is quoted separately.',
    }
    obligations.push('Execute named-organization Commercial / OEM License Agreement prior to external release.')
  } else if (
    input.flags.distributesToThirdParties ||
    input.deliveryAudience !== 'internal_employees'
  ) {
    caseKind = 'permitted_distribution'
    reasons.push('Non-competing distribution with Perimeter notice retained and no sublicensing/trademark claim.')
    obligations.push('Include unmodified PolyForm Perimeter 1.0.1 LICENSE.md with every distributed copy.')
    obligations.push('Include Required Notice from NOTICE.md intact.')
    obligations.push('Do not market as a substitute for StarMap Plus or use StarMap logo without permission.')
    summary = {
      zh: '属于「附带告知的普通非竞争性分发」：免费适用 PolyForm Perimeter 1.0.1（须保留 LICENSE.md 与 NOTICE.md），仅按需对维护支持或定制开发报价。',
      en: 'Qualifies as Permitted Non-Competing Distribution under PolyForm Perimeter 1.0.1 at no license fee (must keep LICENSE.md and NOTICE.md intact). Optional support/services quoted separately.',
    }
  } else {
    caseKind = 'internal_use'
    reasons.push('Strictly internal organizational deployment for employees without external distribution.')
    obligations.push('Keep usage within your organization and do not expose as a competing external product.')
    summary = {
      zh: '属于「单位内部使用」：免费适用 PolyForm Perimeter 1.0.1，无需单独购买软件许可；如需部署支持、SLA 或定制开发可提交项目询价。',
      en: 'Qualifies as Internal Organizational Use under PolyForm Perimeter 1.0.1 at no license fee. Optional deployment, SLA, or custom development can still be quoted.',
    }
  }

  const cloudHostingSeparateQuote = {
    included: input.needsCloudHosting,
    lineItemLabel: {
      zh: 'StarMap Cloud 托管与云同步（独立另列报价，仅面向海外合规部署区域）',
      en: 'StarMap Cloud Managed Hosting & Sync (quoted separately; operated outside Mainland China)',
    },
    notes: input.needsCloudHosting
      ? input.cloudHostingNotes?.trim() ||
        'Requested managed StarMap Cloud hosting/sync; scoped and priced separately from StarMap Plus software licensing.'
      : 'Not requested (pure local / self-hosted StarMap Plus scope only).',
  }

  return {
    caseKind,
    commercialLicenseRequired: needsCommercialLicense,
    summary,
    reasons,
    obligations,
    plusQuoteItems,
    cloudHostingSeparateQuote,
  }
}

export const validateCommercialInquiry = (
  input: CommercialInquiryInput,
): readonly CommercialInquiryValidationIssue[] => {
  const issues: CommercialInquiryValidationIssue[] = []
  const req = (field: string, value: string, label: string) => {
    if (!value || !value.trim()) {
      issues.push({ field, code: 'REQUIRED', message: `${label} is required.` })
    }
  }

  req('organizationName', input.organizationName, 'Organization name')
  req('contactName', input.contactName, 'Contact name')
  req('contactEmail', input.contactEmail, 'Contact email')
  req('region', input.region, 'Operating region')
  req('productName', input.productName, 'Product or project name')
  req('productSummary', input.productSummary, 'Product & delivery description')

  if (input.contactEmail?.trim() && !EMAIL_RE.test(input.contactEmail.trim())) {
    issues.push({
      field: 'contactEmail',
      code: 'INVALID_EMAIL',
      message: 'Contact email must be a valid email address.',
    })
  }
  if (
    input.estimatedUsers !== undefined &&
    (!Number.isInteger(input.estimatedUsers) || input.estimatedUsers <= 0)
  ) {
    issues.push({
      field: 'estimatedUsers',
      code: 'INVALID_VALUE',
      message: 'Estimated users must be a positive integer.',
    })
  }
  return issues
}

const formatMarkdownInquiry = (
  referenceId: string,
  inquiry: CommercialInquiryInput,
  assessment: LicensingCaseAssessment,
  locale: PlusLocale,
): string => {
  const titlePrefix = locale === 'zh' ? 'StarMap Plus 商业授权 / OEM 项目询价单' : 'StarMap Plus Commercial / OEM Project Inquiry'
  const lines = [
    `## ${titlePrefix} (${referenceId})`,
    '',
    `- **Classification**: \`${assessment.caseKind}\` (${assessment.commercialLicenseRequired ? 'Commercial License Required' : 'Permitted under PolyForm Perimeter 1.0.1'})`,
    `- **Organization**: ${inquiry.organizationName.trim()} (${inquiry.region.trim()})`,
    `- **Contact**: ${inquiry.contactName.trim()} <${inquiry.contactEmail.trim()}>`,
    `- **Product**: ${inquiry.productName.trim()}`,
    `- **Audience & Delivery**: \`${inquiry.deliveryAudience}\` / \`${inquiry.deliveryModel}\``,
    `- **Branding & Support**: \`${inquiry.brandingNeed}\` / \`${inquiry.supportNeed}\``,
    ...(inquiry.estimatedUsers ? [`- **Estimated Users / Seats**: ${inquiry.estimatedUsers}`] : []),
    ...(inquiry.targetTimeline ? [`- **Target Timeline**: ${inquiry.targetTimeline.trim()}`] : []),
    '',
    '### Product & Distribution Description',
    inquiry.productSummary.trim(),
    '',
    '### Plus Licensing & Service Scope',
    ...(assessment.plusQuoteItems.length
      ? assessment.plusQuoteItems.map((item) => `- ${item}`)
      : ['- No separate commercial software license required under PolyForm Perimeter 1.0.1']),
    '',
    '### StarMap Cloud Hosting (Quoted Separately)',
    `- **Requested**: ${assessment.cloudHostingSeparateQuote.included ? 'Yes (separate quote line item)' : 'No (local / self-hosted Plus only)'}`,
    `- **Notes**: ${assessment.cloudHostingSeparateQuote.notes}`,
  ]
  return lines.join('\n')
}

const buildReferenceId = (org: string, timestampIso: string): string => {
  const slug = org
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 16) || 'org'
  const day = timestampIso.slice(0, 10).replace(/-/g, '')
  return `SMP-${day}-${slug}`
}

export const createCommercialInquirySubmission = (
  input: CommercialInquiryInput,
  options: { readonly locale?: PlusLocale; readonly nowIso?: string } = {},
): CommercialInquiryResult => {
  const issues = validateCommercialInquiry(input)
  if (issues.length) return { ok: false, issues }

  const locale: PlusLocale = options.locale ?? 'zh'
  const submittedAt = options.nowIso ?? new Date().toISOString()
  const referenceId = buildReferenceId(input.organizationName, submittedAt)
  const assessment = classifyCommercialScenario(input)
  const markdownSummary = formatMarkdownInquiry(referenceId, input, assessment, locale)

  const issueTitle = `Commercial license inquiry: ${input.organizationName.trim()} - ${input.productName.trim()}`
  const githubIssueUrl =
    `${COMMERCIAL_ISSUES_BASE_URL}?template=commercial-license-inquiry.yml` +
    `&title=${encodeURIComponent(issueTitle)}` +
    `&body=${encodeURIComponent(markdownSummary)}`

  return {
    ok: true,
    submission: {
      format: COMMERCIAL_INQUIRY_FORMAT,
      submittedAt,
      referenceId,
      inquiry: { ...input, flags: { ...input.flags } },
      assessment,
      markdownSummary,
      githubIssueUrl,
    },
  }
}
