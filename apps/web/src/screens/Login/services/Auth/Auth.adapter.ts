import type { IAuthSession } from '@app/core'

import type { IAppQueryAdapterParams } from '@/lib/query/useAppQuery.type'
import type { ISignedInUser } from '@/screens/Login/services/Auth/auth.type'

// Keeps the user id and drops the access token, so the token never sits in
// the mutation cache a screen reads.
export const adaptSignedInUser = ({
  dto
}: IAppQueryAdapterParams<IAuthSession>): ISignedInUser => ({
  userId: dto.userId
})
