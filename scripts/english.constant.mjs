export const ALLOWLIST_PATH = 'scripts/verify-english.allow.json'

export const EXCLUDED_PATHS = ['packages/i18n/src/locales/']

export const NUL = '\u0000'

export const LINE_BREAK = /\r?\n/u

export const SPANISH_CHARACTER =
  /[\u00a1\u00bf\u00c1\u00c9\u00cd\u00d1\u00d3\u00da\u00dc\u00e1\u00e9\u00ed\u00f1\u00f3\u00fa\u00fc]/u

export const TOKEN = /[\p{L}\p{N}]+/gu

export const WORD_SHAPE = /^(?:\p{Lu}?\p{Ll}+|\p{Lu}+)$/u

export const WORD_THRESHOLD = 2

export const NORMAL_FORM = 'NFC'

export const EXCERPT_LENGTH = 120

export const HEX_RADIX = 16

export const CODE_POINT_DIGITS = 4

export const MATCHERS = ['pattern', 'text']

export const SPANISH_WORDS = new Set([
  'ademas',
  'ahora',
  'algun',
  'alguna',
  'antes',
  'aqui',
  'asi',
  'aunque',
  'bien',
  'cada',
  'como',
  'cosa',
  'cosas',
  'cuando',
  'debe',
  'deben',
  'deberia',
  'deberiamos',
  'dejar',
  'desde',
  'despues',
  'donde',
  'ello',
  'ellos',
  'entonces',
  'entre',
  'esa',
  'ese',
  'eso',
  'esta',
  'estamos',
  'estan',
  'estas',
  'este',
  'esto',
  'estos',
  'hacer',
  'hasta',
  'hay',
  'hemos',
  'las',
  'los',
  'luego',
  'mejor',
  'mientras',
  'mismo',
  'mucho',
  'muchos',
  'muy',
  'nada',
  'necesito',
  'ninguna',
  'nosotros',
  'nuestra',
  'nuestro',
  'nunca',
  'otra',
  'otro',
  'para',
  'pero',
  'poco',
  'podemos',
  'por',
  'porque',
  'puede',
  'pueden',
  'puedes',
  'pues',
  'que',
  'quieres',
  'quiero',
  'siempre',
  'sino',
  'sobre',
  'tambien',
  'tanto',
  'tengo',
  'tiene',
  'tienen',
  'tienes',
  'todavia',
  'una',
  'unas',
  'unos',
  'usted',
  'vamos',
  'vez'
])
