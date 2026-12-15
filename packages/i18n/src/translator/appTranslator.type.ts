import type {
  SupportedLanguageType,
  TranslationKeysType
} from '#src/locales/i18n.type'

// Every dot-separated path from the root of a catalog shape to one of its
// messages: a namespace, which holds messages, is not a path to a message.
type LeafKeyType<TShape, TPrefix extends string> = {
  [TName in keyof TShape & string]: TShape[TName] extends string
    ? `${TPrefix}${TName}`
    : LeafKeyType<TShape[TName], `${TPrefix}${TName}.`>
}[keyof TShape & string]

/**
 * A message key: a dot-separated path to a message of the English catalog,
 * the catalog of the default language, which holds every key.
 */
export type TranslationKeyType = LeafKeyType<TranslationKeysType, ''>

/** The values of a message's ICU arguments, by argument name. */
export type TranslationValuesType = Readonly<
  Record<string, number | string>
>

/** What `t` reads: the message's key, and the values of its ICU arguments. */
export interface ITranslateParams {
  key: TranslationKeyType
  params?: TranslationValuesType
}

/**
 * The translator both apps give their blocks, whatever runtime each wraps:
 * web's lib/i18n over next-intl, mobile's over react-i18next.
 */
export interface IAppTranslator {
  /** True when the active catalog holds the string, which is then a key. */
  has: (key: string) => key is TranslationKeyType
  /** The active language. */
  locale: SupportedLanguageType
  /**
   * The message of a key in the active language, its arguments filled. It
   * takes one object, as every function of the template does (the owner,
   * 2026-12-13 11:29): `t({ key: 'auth.title' })`,
   * `t({ key: 'items.count', params: { count } })`.
   */
  t: ({ key, params }: ITranslateParams) => string
}
