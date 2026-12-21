import {Suspense} from "react"
import {Navigate, Route, Routes} from "react-router-dom"
import {Elements, Paths} from "./Route"
import ProtectedRoute from "../Guards/ProtectedRoute"
import PublicRoute from "../Guards/PublicRoute"

const AppRoutes = () => {
  return (
    <Suspense fallback={null}>
      <Routes>
        {/* Solo visitantes: con sesión iniciada se vuelve a la última página */}
        <Route element={<PublicRoute />}>
          <Route path={Paths.Login} element={<Elements.LoginView />} />
        </Route>

        {/* Solo con sesión: cada página nueva va dentro del layout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Elements.MainLayout />}>
            <Route path={Paths.Home} element={<Elements.HomeView />} />
            <Route path={Paths.Tasks} element={<Elements.TasksView />} />
            <Route path={Paths.Finance} element={<Elements.FinanceView />} />
            <Route path={Paths.Calendar} element={<Elements.CalendarView />} />
            <Route path={Paths.Budget} element={<Elements.BudgetView />} />
            <Route path={Paths.Profile} element={<Elements.ProfileView />} />
            <Route path={Paths.Settings} element={<Elements.SettingsView />} />
            <Route path={Paths.Feedback} element={<Elements.FeedbackView />} />
            <Route path={Paths.Import} element={<Elements.ImportView />} />
            <Route path={Paths.ImportCard} element={<Elements.CardImportView />} />
            <Route path={Paths.Appearance} element={<Elements.AppearanceView />} />
            <Route path={Paths.Currency} element={<Elements.CurrencyView />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to={Paths.Home} replace />} />
      </Routes>
    </Suspense>
  )
}

export default AppRoutes
