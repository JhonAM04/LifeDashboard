import {lazy} from "react"

export const Elements = {
    LoginView: lazy(() => import("../Pages/LoginView")),
    HomeView: lazy(() => import("../Pages/HomeView")),
    MainLayout: lazy(() => import("../Layouts/MainLayout")),
    TasksView: lazy(() => import("../Pages/TasksView")),
    FinanceView: lazy(() => import("../Pages/FinanceView")),
    CalendarView: lazy(() => import("../Pages/CalendarView")),
    ProfileView: lazy(() => import("../Pages/ProfileView")),
    SettingsView: lazy(() => import("../Pages/SettingsView")),
    FeedbackView: lazy(() => import("../Pages/FeedbackView")),
    ImportView: lazy(() => import("../Pages/ImportView")),
    CardImportView: lazy(() => import("../Pages/CardImportView")),
    AppearanceView: lazy(() => import("../Pages/AppearanceView")),
    CurrencyView: lazy(() => import("../Pages/CurrencyView")),
    BudgetView: lazy(() => import("../Pages/BudgetView")),
}

export const Paths = {
    Login: "/",
    Home: "/home",
    Tasks: "/tasks",
    Finance: "/finance",
    Calendar: "/calendar",
    Budget: "/budget",
    Profile: "/profile",
    Settings: "/settings",
    Feedback: "/settings/feedback",
    Import: "/settings/import",
    ImportCard: "/settings/import-card",
    Appearance: "/settings/appearance",
    Currency: "/settings/currency",
}
