import { useEffect, useState } from "react"
import { DefaultTheme, NavigationContainer } from "@react-navigation/native"
import { StatusBar } from "expo-status-bar"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { AuthProvider, useAuth } from "./src/auth/AuthProvider"
import AppBackground from "./src/components/AppBackground"
import DueIncomePrompt from "./src/components/finance/DueIncomePrompt"
import DueSubscriptionPrompt from "./src/components/finance/DueSubscriptionPrompt"
import FireworksHost from "./src/components/FireworksHost"
import ToastHost from "./src/components/ToastHost"
import ProfileProvider from "./src/Context/ProfileProvider"
import { useAccountAppearance } from "./src/Hooks/UseAppearance"
import MainTabs from "./src/navigation/MainTabs"
import LoginScreen from "./src/screens/LoginScreen"
import { initAppearance } from "./src/Utils/AppearanceStore"

// Las pantallas son transparentes para que se vea el fondo animado.
const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: "transparent", card: "transparent", border: "transparent" },
}

// Carga las preferencias de apariencia guardadas en la cuenta (el mismo diseño en el móvil y en la web) al entrar
const AccountAppearance = () => {
  useAccountAppearance()
  return null
}

// Login si no hay sesión; si la hay, la app con su navegación. Mientras se carga la sesión guardada no se pinta nada.
const Root = () => {
  const { ready, signedIn } = useAuth()

  if (!ready) return null

  return signedIn ? (
    <ProfileProvider>
      <AccountAppearance />
      <NavigationContainer theme={navigationTheme}>
        <MainTabs />
      </NavigationContainer>
      <DueIncomePrompt />
      <DueSubscriptionPrompt />
    </ProfileProvider>
  ) : (
    <LoginScreen />
  )
}

export default function App() {
  // La apariencia recordada en este teléfono se carga antes de pintar, para no ver un instante el diseño por defecto
  const [appearanceReady, setAppearanceReady] = useState(false)
  useEffect(() => {
    initAppearance().finally(() => setAppearanceReady(true))
  }, [])

  if (!appearanceReady) return null

  return (
    <SafeAreaProvider>
      <AppBackground>
        <AuthProvider>
          <Root />
        </AuthProvider>
        <FireworksHost />
        <ToastHost />
      </AppBackground>
      <StatusBar style="light" />
    </SafeAreaProvider>
  )
}
