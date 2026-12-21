import type { IPostHogConsentStorage } from '@/lib/posthog/consentStorage.type'

export interface IConstructedOptions {
  customStorage?: IPostHogConsentStorage
}
