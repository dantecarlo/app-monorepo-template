// The date-carrying measurement narrative is matched case-sensitively with its
// date, so a prose mention of a measured value never fires.
export const JUSTIFYING_PHRASES = [
  { label: 'not because', pattern: /\bnot because\b/i },
  { label: 'exists because', pattern: /\bexists because\b/i },
  { label: 'exists to', pattern: /\bexists to\b/i },
  { label: 'trains everyone', pattern: /\btrains everyone\b/i },
  { label: 'says the opposite', pattern: /\bsays the opposite\b/i },
  { label: 'buys nothing', pattern: /\bbuys nothing\b/i },
  { label: 'a dated measurement', pattern: /\bMeasured 20\d\d-\d\d-\d\d/ }
]
