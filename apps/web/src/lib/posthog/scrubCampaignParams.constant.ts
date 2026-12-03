// The campaign labels an event may carry: the five utm labels, each only while
// its value matches CAMPAIGN_LABEL_PATTERN.
export const CAMPAIGN_LABEL_KEYS: ReadonlySet<string> = new Set([
  'utm_campaign',
  'utm_content',
  'utm_medium',
  'utm_source',
  'utm_term'
])

// A campaign label value that names a campaign and nothing else.
export const CAMPAIGN_LABEL_PATTERN = /^[a-z0-9_-]{1,64}$/u

// Every utm key; one outside CAMPAIGN_LABEL_KEYS is dropped.
export const UTM_KEY_PREFIX = 'utm_'

// The other campaign keys posthog-js 1.450.0 saves from the landing URL
// (`save_campaign_params`, on by default): its ad click ids, `gad_source` and
// `mc_cid`. Each names one click or one recipient, and every one is dropped.
export const DROPPED_CAMPAIGN_KEYS: ReadonlySet<string> = new Set([
  '_kx',
  'bfcid',
  'dclid',
  'epik',
  'fbclid',
  'gad_source',
  'gbraid',
  'gclid',
  'gclsrc',
  'igshid',
  'irclid',
  'li_fat_id',
  'mc_cid',
  'msclkid',
  'oppref',
  'qclid',
  'rdt_cid',
  'sccid',
  'ttclid',
  'twclid',
  'wbraid'
])

// The prefixes posthog-js writes before a campaign key: `$initial_` on the
// first-touch person properties and `$session_entry_` on every event of a
// session.
export const CAMPAIGN_KEY_PREFIXES: readonly string[] = [
  '$initial_',
  '$session_entry_'
]
