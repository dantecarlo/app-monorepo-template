import type { CapturePropertiesType } from '@/lib/posthog/scrubCaptureUrls.type'

export interface IScrubCampaignPropertiesParams {
  properties: CapturePropertiesType
}

export interface IIsDroppedCampaignPropertyParams {
  key: string
  value: unknown
}

export interface ICampaignKeyOfParams {
  key: string
}
