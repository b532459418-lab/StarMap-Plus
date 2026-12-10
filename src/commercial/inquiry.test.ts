import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  COMMERCIAL_INQUIRY_FORMAT,
  LICENSING_CASE_GUIDE,
  classifyCommercialScenario,
  createCommercialInquirySubmission,
} from './inquiry.ts'
import type { CommercialInquiryInput } from './inquiry.ts'

const baseInput = (): CommercialInquiryInput => ({
  organizationName: 'Nordic Cartography Studio',
  contactName: 'Astrid Lindholm',
  contactEmail: 'astrid@nordic-carto.example',
  region: 'EU / Iceland',
  productName: 'FieldSite Atlas',
  productSummary: 'Internal project site organizer for 45 architects and field photographers.',
  deliveryAudience: 'internal_employees',
  deliveryModel: 'self_hosted_internal',
  flags: {
    distributesToThirdParties: false,
    competesWithPlus: false,
    whiteLabelOrOem: false,
    needsSublicense: false,
    needsTrademarkRights: false,
    retainsPerimeterNotice: true,
  },
  brandingNeed: 'keep_perimeter_notice',
  supportNeed: 'none_self_supported',
  estimatedUsers: 45,
  needsCloudHosting: false,
})

describe('StarMap Plus commercial licensing classifier & OEM inquiry portal', () => {
  it('answers Case 1 (internal organizational use) as free under Perimeter with Cloud separated', () => {
    const res = classifyCommercialScenario(baseInput())
    assert.equal(res.caseKind, 'internal_use')
    assert.equal(res.commercialLicenseRequired, false)
    assert.equal(res.cloudHostingSeparateQuote.included, false)
    assert.ok(LICENSING_CASE_GUIDE.internal_use.title.zh.includes('内部使用'))
  })

  it('answers Case 2 (non-competing distribution with required notice) as free under Perimeter with LICENSE/NOTICE obligations', () => {
    const input = baseInput()
    const res = classifyCommercialScenario({
      ...input,
      deliveryAudience: 'named_enterprise_clients',
      flags: {
        ...input.flags,
        distributesToThirdParties: true,
        retainsPerimeterNotice: true,
      },
      supportNeed: 'updates_and_patches',
    })
    assert.equal(res.caseKind, 'permitted_distribution')
    assert.equal(res.commercialLicenseRequired, false)
    assert.ok(res.obligations.some((o) => o.includes('LICENSE.md')))
    assert.ok(res.obligations.some((o) => o.includes('NOTICE.md')))
    assert.equal(res.plusQuoteItems.length, 1)
  })

  it('answers Case 3 (competing white-label / OEM / sublicense / trademark) as requiring a separate commercial license and separates Cloud hosting', () => {
    const input: CommercialInquiryInput = {
      ...baseInput(),
      organizationName: 'AtlasOEM Systems',
      productName: 'MyWorldMap Pro OEM',
      productSummary: 'White-label travel & spatial intelligence SaaS bundled for OEM partners.',
      deliveryAudience: 'oem_resellers',
      deliveryModel: 'hosted_saas',
      flags: {
        distributesToThirdParties: true,
        competesWithPlus: true,
        whiteLabelOrOem: true,
        needsSublicense: true,
        needsTrademarkRights: true,
        retainsPerimeterNotice: false,
      },
      brandingNeed: 'white_label_own_brand',
      supportNeed: 'custom_development',
      estimatedUsers: 5000,
      targetTimeline: '2027 Q1',
      needsCloudHosting: true,
      cloudHostingNotes: 'EU-West dedicated Supabase + R2 tenant for 5,000 seats',
    }

    const result = createCommercialInquirySubmission(input, {
      locale: 'zh',
      nowIso: '2026-12-11T02:30:00Z',
    })
    assert.equal(result.ok, true)
    if (result.ok) {
      const { submission } = result
      assert.equal(submission.format, COMMERCIAL_INQUIRY_FORMAT)
      assert.equal(submission.referenceId, 'SMP-20261211-atlasoem-systems')
      assert.equal(submission.assessment.caseKind, 'commercial_oem_required')
      assert.equal(submission.assessment.commercialLicenseRequired, true)
      assert.ok(submission.assessment.plusQuoteItems.length >= 5)
      assert.equal(submission.assessment.cloudHostingSeparateQuote.included, true)
      assert.match(submission.markdownSummary, /StarMap Cloud Hosting \(Quoted Separately\)/)
      assert.match(submission.markdownSummary, /EU-West dedicated Supabase/)
      assert.ok(submission.githubIssueUrl.startsWith('https://github.com/b532459418-lab/StarMap-Plus/issues/new?'))
    }
  })

  it('rejects incomplete or invalid inquiry payloads cleanly before submission', () => {
    const bad = createCommercialInquirySubmission({
      ...baseInput(),
      organizationName: '   ',
      contactEmail: 'not-an-email',
      estimatedUsers: -10,
    })
    assert.equal(bad.ok, false)
    if (!bad.ok) {
      const fields = new Set(bad.issues.map((i) => i.field))
      assert.ok(fields.has('organizationName'))
      assert.ok(fields.has('contactEmail'))
      assert.ok(fields.has('estimatedUsers'))
    }
  })
})
