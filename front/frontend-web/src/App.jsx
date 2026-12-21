import SessionManager from "./Components/SessionManager"
import MobileNoticeView from "./Pages/MobileNoticeView"
import useIsSmallScreen from "./Platform/useIsSmallScreen"
import AppRoutes from "./Routes/AppRoutes"
import {Toaster} from 'sonner'

// Toasts con el mismo efecto vidrio del login. Las variables son las que lee Sonner.
const toasterStyle = {
  '--width': '380px',
  '--border-radius': '1rem',
  '--normal-bg': 'rgb(255 255 255 / 0.12)',
  '--normal-border': 'rgb(255 255 255 / 0.28)',
  '--normal-text': '#fff',
  '--success-bg': 'rgb(16 185 129 / 0.2)',
  '--success-border': 'rgb(110 231 183 / 0.4)',
  '--success-text': '#d1fae5',
  '--error-bg': 'rgb(244 63 94 / 0.2)',
  '--error-border': 'rgb(253 164 175 / 0.4)',
  '--error-text': '#ffe4e6',
  '--info-bg': 'rgb(139 92 246 / 0.2)',
  '--info-border': 'rgb(196 181 253 / 0.4)',
  '--info-text': '#ede9fe',
  '--warning-bg': 'rgb(245 158 11 / 0.2)',
  '--warning-border': 'rgb(252 211 77 / 0.4)',
  '--warning-text': '#fef3c7',
}

function App() {
  // Teléfonos y tablets: la web no se usa, solo se muestra la página que invita a descargar la app. No se monta nada más.
  const smallScreen = useIsSmallScreen()
  if (smallScreen) return <MobileNoticeView />

  return (
    <>
      <Toaster
        richColors
        theme="dark"
        position="top-center"
        style={toasterStyle}
        toastOptions={{
          classNames: {
            toast:
              'backdrop-blur-2xl backdrop-saturate-150 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.35)]',
            title: 'font-semibold',
          },
        }}
      />
      <SessionManager />
      <AppRoutes />
    </>
  )
}

export default App
