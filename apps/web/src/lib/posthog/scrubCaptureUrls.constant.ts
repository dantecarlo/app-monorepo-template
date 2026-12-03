// A key that carries a page URL, path or referrer, on the event and inside any
// object of it, at any depth: one that ends in url, referrer or pathname,
// whatever its case and prefix. It holds the SDK's `$current_url`,
// `$pathname`, `$referrer`, `$session_entry_url` and `$initial_referrer`, the
// `navigationURL` and `attribution.url` posthog-js writes into a web vitals
// event, and a key of the app's own, such as a `redirect_url`.
export const CAPTURE_URL_PROPERTY_PATTERN = /(?:url|referrer|pathname)$/iu

// The key a list item is read by: none, so a bare string in a list is kept and
// an object in it is walked.
export const LIST_ITEM_KEY = ''

// The heatmap property, whose keys are page URLs.
export const HEATMAP_DATA_PROPERTY = '$heatmap_data'

// The query string and the fragment: from the first `?` or `#` on. Either can
// carry a token or an email (an invite link, a password reset, an OAuth
// redirect).
export const URL_SUFFIX_PATTERN = /[?#][\s\S]*$/u

// The scheme and the host of an absolute URL, which the path scrub keeps.
export const URL_ORIGIN_PATTERN = /^[a-z][a-z\d+.-]*:\/\/[^/]*/iu

export const PATH_SEGMENT_SEPARATOR = '/'

// A path segment that holds an email, plain or percent-encoded.
export const EMAIL_SEGMENT_PATTERN = /@|%40/iu

// A segment this long that holds a digit, read decoded, reads as a token (a
// JWT, a UUID, a hex or base64 token, a card number): route names hold no
// digit, and ids are shorter.
export const SECRET_SEGMENT_MIN_LENGTH = 16

export const DIGIT_PATTERN = /\d/u

// A word slug, which the scrub keeps however long it is: lowercase words and
// numbers of at most four digits joined by hyphens, with at least one word.
export const WORD_SLUG_PATTERN =
  /^(?=[^a-z]*[a-z])(?:[a-z]+|\d{1,4})(?:-(?:[a-z]+|\d{1,4}))+$/u

// A slug of short word parts, which it keeps too: two or more parts joined
// by hyphens or underscores, each of at most 11 characters and each
// lowercase letters, digits, or one run of each (`s24`, `256gb`), with one
// part at least a word of three letters or more. Random secrets have the
// same separators, so a part with an uppercase letter, or with letters and
// digits interleaved (`3f9a`), refuses the slug; and a UUID's last part has
// 12 characters.
export const SLUG_PART_SEPARATOR = /[-_]/u

export const SLUG_PART_MAX_LENGTH = 11

export const SLUG_PART_PATTERN = /^(?:\p{Ll}+\d*|\d+\p{Ll}*)$/u

export const SLUG_WORD_PATTERN = /^\p{Ll}{3,}$/u

// What a segment that reads as a secret becomes, so the route keeps its shape.
export const REDACTED_SEGMENT = ':redacted'
