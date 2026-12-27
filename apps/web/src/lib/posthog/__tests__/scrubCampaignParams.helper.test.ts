import { expect, test } from 'vitest'

import { scrubCampaignParams } from '@/lib/posthog/scrubCampaignParams.helper'
import type { ICaptureEvent } from '@/lib/posthog/scrubCaptureUrls.type'

const longestLabel = 'a'.repeat(64)
const tooLongLabel = 'a'.repeat(65)

const event = ({
  properties = {},
  ...overrides
}: Partial<ICaptureEvent>): ICaptureEvent => ({
  properties,
  ...overrides
})

test('keeps a utm label whose value is a campaign label', () => {
  const properties = {
    $initial_utm_campaign: 'black_friday-2026',
    $session_entry_utm_medium: 'email',
    utm_content: longestLabel,
    utm_source: 'newsletter',
    utm_term: 'shoes'
  }

  expect(
    scrubCampaignParams({ event: event({ properties }) })?.properties
  ).toEqual(properties)
})

test('drops a utm label whose value is not a campaign label', () => {
  const scrubbed = scrubCampaignParams({
    event: event({
      properties: {
        $browser: 'Chrome',
        utm_campaign: tooLongLabel,
        utm_content: 'Spring',
        utm_medium: 42,
        utm_source: '',
        utm_term: 'ana@example.com'
      }
    })
  })

  expect(scrubbed?.properties).toEqual({ $browser: 'Chrome' })
})

test('drops every ad click id and every other utm key, under each prefix', () => {
  const scrubbed = scrubCampaignParams({
    event: event({
      $set: { $current_url: 'https://app.example.com/', gclid: 'abc' },
      $set_once: {
        $initial_msclkid: 'def',
        $initial_utm_id: '123',
        $initial_utm_source: 'ads'
      },
      properties: {
        $session_entry_fbclid: 'ghi',
        gad_source: '1',
        plan: 'pro',
        ttclid: 'jkl',
        utm_id: '456',
        utm_source: 'ads'
      }
    })
  })

  expect(scrubbed).toEqual({
    $set: { $current_url: 'https://app.example.com/' },
    $set_once: { $initial_utm_source: 'ads' },
    properties: { plan: 'pro', utm_source: 'ads' }
  })
})

test('passes a dropped event through as dropped', () => {
  expect(scrubCampaignParams({ event: null })).toBeNull()
})
