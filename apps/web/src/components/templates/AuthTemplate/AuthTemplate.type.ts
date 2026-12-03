import type { IAuthTemplateContract } from '@app/ui-contracts'
import type { FormEvent } from 'react'

/** The sign-in template takes its contract whole: web adds no prop of its own. */
export type AuthTemplatePropsType = IAuthTemplateContract

export interface IUseAuthTemplateParams {
  onSubmit: () => void
}

export interface IUseAuthTemplateResult {
  onFormSubmit: (event: FormEvent<HTMLFormElement>) => void
}
