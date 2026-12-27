import { expect, test } from 'vitest'

import { joinUrlPath } from '#src/utils/joinUrlPath.helper'

const BASE = 'https://cdn.test'
const JOINED = 'https://cdn.test/img.png'

test('joinUrlPath puts one separator between the base and the path', () => {
  expect(joinUrlPath({ base: BASE, path: 'img.png' })).toBe(JOINED)
  expect(joinUrlPath({ base: `${BASE}/`, path: '/img.png' })).toBe(JOINED)
})

test('joinUrlPath returns the path alone when there is no base', () => {
  expect(joinUrlPath({ base: '', path: '/img.png' })).toBe('/img.png')
})
