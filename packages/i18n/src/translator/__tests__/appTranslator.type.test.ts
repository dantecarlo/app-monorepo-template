import { describe, expectTypeOf, test } from 'vitest'

import type {
  IAppTranslator,
  ITranslateParams,
  TranslationKeyType,
  TranslationValuesType
} from '@/translator/appTranslator.type'

describe('IAppTranslator', () => {
  test('a key is a dot-separated path to a leaf of the English catalog', () => {
    expectTypeOf<'items.dashboard.title'>().toExtend<TranslationKeyType>()
    expectTypeOf<'components.errorState.byCode.404.title'>().toExtend<TranslationKeyType>()
    expectTypeOf<
      ITranslateParams['key']
    >().toEqualTypeOf<TranslationKeyType>()
    expectTypeOf<IAppTranslator['t']>().returns.toEqualTypeOf<string>()
  })

  test('t takes one object, its key and its params', () => {
    expectTypeOf<IAppTranslator['t']>().parameters.toEqualTypeOf<
      [ITranslateParams]
    >()
    expectTypeOf<ITranslateParams['params']>().toEqualTypeOf<
      TranslationValuesType | undefined
    >()
  })

  test('a namespace or a path the catalog lacks is not a key', () => {
    expectTypeOf<'items.dashboard'>().not.toExtend<TranslationKeyType>()
    expectTypeOf<'items.dashboard.missing'>().not.toExtend<TranslationKeyType>()
    expectTypeOf<'items'>().not.toExtend<TranslationKeyType>()
  })

  test('has narrows a string to a key', () => {
    const translate = ({
      key,
      translator
    }: {
      key: string
      translator: IAppTranslator
    }): string => {
      if (!translator.has(key)) return key
      expectTypeOf(key).toEqualTypeOf<TranslationKeyType>()
      return translator.t({ key })
    }

    expectTypeOf(translate).returns.toEqualTypeOf<string>()
    expectTypeOf<IAppTranslator['locale']>().toEqualTypeOf<'en' | 'es'>()
  })
})
