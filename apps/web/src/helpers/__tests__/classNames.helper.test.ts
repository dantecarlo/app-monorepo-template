import { expect, test } from 'vitest'

import { joinClassNames } from '@/helpers/classNames.helper'

test('joinClassNames joins the classes and leaves out the ones a condition drops', () => {
  expect(
    joinClassNames({ classNames: ['a', false, 'b', undefined, 'c'] })
  ).toBe('a b c')
})
