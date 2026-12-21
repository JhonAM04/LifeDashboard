import { Outlet } from "react-router-dom"
import AnimatedBackground from "../Components/AnimatedBackground"
import ProfileProvider from "../Context/ProfileProvider"
import { useAccountAppearance } from "../Hooks/UseAppearance"
import DueIncomePrompt from "../Components/Finance/DueIncomePrompt"
import DueSubscriptionPrompt from "../Components/Finance/DueSubscriptionPrompt"
import Navbar from "../Components/Navbar"

// Estructura de la app autenticada: fondo, isla de navegación arriba y el contenido de cada página debajo.
const MainLayout = () => {
  // El diseño guardado en la cuenta (el mismo en la web y en el móvil) se carga al entrar
  useAccountAppearance()

  return (
    <ProfileProvider>
      <div className="relative min-h-screen text-white">
        <AnimatedBackground />
        <Navbar />
        <DueIncomePrompt />
        <DueSubscriptionPrompt />
        <main className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-12 pt-28 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </ProfileProvider>
  )
}

export default MainLayout
