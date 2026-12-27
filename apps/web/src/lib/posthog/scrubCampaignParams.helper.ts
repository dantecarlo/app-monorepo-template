import {
  CAMPAIGN_KEY_PREFIXES,
  CAMPAIGN_LABEL_KEYS,
  CAMPAIGN_LABEL_PATTERN,
  DROPPED_CAMPAIGN_KEYS,
  UTM_KEY_PREFIX
} from '@/lib/posthog/scrubCampaignParams.constant'
import type {
  ICampaignKeyOfParams,
  IIsDroppedCampaignPropertyParams,
  IScrubCampaignPropertiesParams
} from '@/lib/posthog/scrubCampaignParams.type'
import type {
  CapturePropertiesType,
  ICaptureEvent
} from '@/lib/posthog/scrubCaptureUrls.type'

// A campaign key and each copy posthog-js writes of it under a prefix follow
// one rule.
const campaignKeyOf = ({ key }: ICampaignKeyOfParams): string => {
  const prefix = CAMPAIGN_KEY_PREFIXES.find((candidate) =>
    key.startsWith(candidate)
  )
  return prefix === undefined ? key : key.slice(prefix.length)
}

const isDroppedCampaignProperty = ({
  key,
  value
}: IIsDroppedCampaignPropertyParams): boolean => {
  const campaignKey = campaignKeyOf({ key })
  if (CAMPAIGN_LABEL_KEYS.has(campaignKey)) {
    return !(
      typeof value === 'string' && CAMPAIGN_LABEL_PATTERN.test(value)
    )
  }
  return (
    campaignKey.startsWith(UTM_KEY_PREFIX) ||
    DROPPED_CAMPAIGN_KEYS.has(campaignKey)
  )
}

const scrubCampaignProperties = ({
  properties
}: IScrubCampaignPropertiesParams): CapturePropertiesType =>
  Object.fromEntries(
    Object.entries(properties).filter(
      ([key, value]) => !isDroppedCampaignProperty({ key, value })
    )
  )

/**
 * A `before_send` of the PostHog client, after the URL scrub. Every event and
 * its person leave with a utm label only while its value is a campaign label,
 * and with no other utm key and no ad click id, under any prefix posthog-js
 * copies them to. An event an earlier hook dropped stays dropped.
 */
export const scrubCampaignParams = <TEvent extends ICaptureEvent>({
  event
}: {
  event: TEvent | null
}): TEvent | null => {
  if (!event) return event

  const { $set, $set_once, properties } = event

  return {
    ...event,
    ...($set && { $set: scrubCampaignProperties({ properties: $set }) }),
    ...($set_once && {
      $set_once: scrubCampaignProperties({ properties: $set_once })
    }),
    properties: scrubCampaignProperties({ properties })
  }
}
