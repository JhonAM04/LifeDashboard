import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import '@fontsource-variable/lora'
import '@fontsource-variable/nunito'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { startApplyingAppearance } from './Platform/applyAppearance'
import { initAppearance } from './Utils/AppearanceStore'
import { initAuth } from './Utils/Auth'

// Tamaño, color y estilo de letra elegidos (recordados en este equipo) se aplican desde el primer momento, también en el login.
startApplyingAppearance()

// La sesión y la apariencia guardadas se cargan antes de pintar: los guards ya saben si hay sesión y no se ve un instante el diseño por defecto.
Promise.all([initAuth(), initAppearance()]).finally(() => {
    createRoot(document.getElementById('root')).render(
        <BrowserRouter>
            <App />
        </BrowserRouter>
    )
})
