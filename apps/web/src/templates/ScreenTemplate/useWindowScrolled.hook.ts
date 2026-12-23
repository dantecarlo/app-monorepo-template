import { useEffect, useState } from 'react'

import { SCROLL_EVENT } from '@/templates/ScreenTemplate/ScreenTemplate.constant'

export const useWindowScrolled = () => {
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 0)

    onScroll()
    window.addEventListener(SCROLL_EVENT, onScroll, { passive: true })

    return () => window.removeEventListener(SCROLL_EVENT, onScroll)
  }, [])

  return { isScrolled }
}
