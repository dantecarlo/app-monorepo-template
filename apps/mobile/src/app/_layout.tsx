import '../../global.css'
import '@/lib/i18n/i18n.config'
import '@/lib/theme/theme.config'

import { Stack } from 'expo-router'
import { View } from 'react-native'

import { Toast } from '@/components/Toast'
import { StatusBar } from '@/components/ui/StatusBar'
import { authGateway } from '@/lib/auth/authGateway.adapter'
import { AppSafeAreaProvider } from '@/lib/bootstrap/AppSafeAreaProvider.provider'
import { holdSplashScreen } from '@/lib/bootstrap/splashScreen.adapter'
import { useAppBootstrap } from '@/lib/bootstrap/useAppBootstrap.hook'
import { observability } from '@/lib/observability/observability.adapter'
import { toCaptureError } from '@/lib/observability/toCaptureError.helper'
import { AppQueryProvider } from '@/lib/query/AppQueryProvider.provider'
import { createQueryClient } from '@/lib/query/createQueryClient.helper'
import { useRootTheme } from '@/lib/theme/useRootTheme.hook'
import { AuthProvider } from '@/providers/AuthProvider'
import { selectAddToast, useToastStore } from '@/stores/toast.store'

// Expo Router wraps the root layout, and every route below it, in this boundary.
export { RootErrorBoundary as ErrorBoundary } from '@/providers/RootErrorBoundary'
import { ROOT_STACK_ANIMATION } from '@/constants/navigation.constant'

holdSplashScreen()

const queryClient = createQueryClient({
  onCaptureError: toCaptureError({ observability })
})

const RootLayout = () => {
  const { contentStyle, statusBarStyle, themeStyle } = useRootTheme()
  const { isReady } = useAppBootstrap()
  const addToast = useToastStore({ select: selectAddToast })

  if (!isReady) {
    return null
  }

  return (
    <AppSafeAreaProvider>
      <AppQueryProvider client={queryClient} notify={addToast}>
        <AuthProvider gateway={authGateway}>
          <View style={themeStyle}>
            <StatusBar style={statusBarStyle} />
            <Stack
              screenOptions={{
                animation: ROOT_STACK_ANIMATION,
                contentStyle,
                headerShown: false
              }}
            />
            <Toast />
          </View>
        </AuthProvider>
      </AppQueryProvider>
    </AppSafeAreaProvider>
  )
}

export default RootLayout
