// The elements a Text renders as, and the one it renders when its caller
// names none.
export const TEXT_ELEMENT = {
  DIV: 'div',
  H1: 'h1',
  H2: 'h2',
  H3: 'h3',
  P: 'p',
  SPAN: 'span'
} as const

export const TEXT_DEFAULT_ELEMENT = TEXT_ELEMENT.SPAN

// The options of each variant of the block's tv config, by name: the type file
// derives the props' unions from them, a call site passes a member, and a
// test holds their values to the config.
export const TEXT_TONE = {
  ACCENT: 'accent',
  DANGER: 'danger',
  PRIMARY: 'primary',
  SECONDARY: 'secondary',
  SUCCESS: 'success',
  TERTIARY: 'tertiary',
  WARNING: 'warning'
} as const
export const TEXT_VARIANT = {
  AMOUNT: 'amount',
  AMOUNT_HERO: 'amountHero',
  BODY: 'body',
  CAPTION: 'caption',
  EYEBROW: 'eyebrow',
  HEADING: 'heading',
  LABEL: 'label',
  SMALL: 'small',
  TITLE: 'title'
} as const
export const TEXT_WEIGHT = {
  BOLD: 'bold',
  MEDIUM: 'medium',
  SEMIBOLD: 'semibold'
} as const
