import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState
} from 'react'

import type {
  IScreenTemplateFooter,
  IUseFloatingFooterParams
} from '@/components/templates/ScreenTemplate/ScreenTemplate.type'

export const ScreenTemplateFooterContext =
  createContext<IScreenTemplateFooter>({
    hasFloatingFooter: false,
    setHasFloatingFooter: () => undefined
  })

// Whether a floating footer is shown, which a template's Root shares with its
// Content and List so they leave room for it.
export const useScreenTemplateFooterState = (): IScreenTemplateFooter => {
  const [hasFloatingFooter, setHasFloatingFooter] = useState(false)

  return useMemo(
    () => ({ hasFloatingFooter, setHasFloatingFooter }),
    [hasFloatingFooter]
  )
}

export const useScreenTemplateFooter = (): IScreenTemplateFooter =>
  useContext(ScreenTemplateFooterContext)

// A floating footer tells its Root it is shown for as long as it is mounted,
// before the first paint, so the content never draws under it.
export const useFloatingFooter = ({
  isFloating
}: IUseFloatingFooterParams): void => {
  const { setHasFloatingFooter } = useScreenTemplateFooter()

  useLayoutEffect(() => {
    if (!isFloating) return undefined
    setHasFloatingFooter(true)
    return () => setHasFloatingFooter(false)
  }, [isFloating, setHasFloatingFooter])
}
