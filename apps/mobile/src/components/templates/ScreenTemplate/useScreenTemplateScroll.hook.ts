import { createContext, useContext, useMemo, useState } from 'react'

import type { IScreenTemplateScroll } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'

export const ScreenTemplateScrollContext =
  createContext<IScreenTemplateScroll>({
    isScrolled: false,
    setIsScrolled: () => undefined
  })

// The scroll state a template's Root shares with its Header and Content.
export const useScreenTemplateScrollState = (): IScreenTemplateScroll => {
  const [isScrolled, setIsScrolled] = useState(false)

  return useMemo(() => ({ isScrolled, setIsScrolled }), [isScrolled])
}

export const useScreenTemplateScroll = (): IScreenTemplateScroll =>
  useContext(ScreenTemplateScrollContext)
