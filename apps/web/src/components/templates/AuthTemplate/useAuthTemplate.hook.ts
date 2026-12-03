import type { FormEvent } from 'react'
import { useCallback } from 'react'

import type {
  IUseAuthTemplateParams,
  IUseAuthTemplateResult
} from '@/components/templates/AuthTemplate/AuthTemplate.type'

/**
 * Turns the form's submit event into the contract's onSubmit, so the browser
 * never reloads the page and the screen's hook never sees a DOM event.
 */
export const useAuthTemplate = ({
  onSubmit
}: IUseAuthTemplateParams): IUseAuthTemplateResult => {
  const onFormSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      onSubmit()
    },
    [onSubmit]
  )

  return { onFormSubmit }
}
