import { createBottomTabNavigator } from "@react-navigation/bottom-tabs"
import BudgetScreen from "../screens/BudgetScreen"
import CalendarScreen from "../screens/CalendarScreen"
import FinanceScreen from "../screens/FinanceScreen"
import HomeScreen from "../screens/HomeScreen"
import TasksScreen from "../screens/TasksScreen"
import FloatingTabBar from "./FloatingTabBar"
import ProfileStack from "./ProfileStack"
import { scene } from "./scene"

export type MainTabParamList = {
  Home: undefined
  Tasks: undefined
  Finance: undefined
  Calendar: undefined
  Budget: undefined
  Profile: undefined
}

const Tab = createBottomTabNavigator<MainTabParamList>()

const HomeScene = scene(HomeScreen)
const TasksScene = scene(TasksScreen)
const FinanceScene = scene(FinanceScreen)
const CalendarScene = scene(CalendarScreen)
const BudgetScene = scene(BudgetScreen)
const ProfileScene = scene(ProfileStack)

// Las seis secciones de la app, con la píldora flotante como barra de navegación.
const MainTabs = () => (
  <Tab.Navigator
    tabBar={(props) => <FloatingTabBar {...props} />}
    screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: "transparent" } }}
  >
    <Tab.Screen name="Home" component={HomeScene} options={{ title: "Inicio" }} />
    <Tab.Screen name="Tasks" component={TasksScene} options={{ title: "Tareas" }} />
    <Tab.Screen name="Finance" component={FinanceScene} options={{ title: "Finanzas" }} />
    <Tab.Screen name="Calendar" component={CalendarScene} options={{ title: "Calendario" }} />
    <Tab.Screen name="Budget" component={BudgetScene} options={{ title: "¿Me alcanza?" }} />
    <Tab.Screen name="Profile" component={ProfileScene} options={{ title: "Perfil" }} />
  </Tab.Navigator>
)

export default MainTabs
