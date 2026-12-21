import { createNativeStackNavigator } from "@react-navigation/native-stack"
import AppearanceScreen from "../screens/AppearanceScreen"
import CardImportScreen from "../screens/CardImportScreen"
import CurrencyScreen from "../screens/CurrencyScreen"
import FeedbackScreen from "../screens/FeedbackScreen"
import ImportScreen from "../screens/ImportScreen"
import ProfileScreen from "../screens/ProfileScreen"
import SettingsScreen from "../screens/SettingsScreen"
import { scene } from "./scene"

export type ProfileStackParamList = {
  ProfileHome: undefined
  Settings: undefined
  Feedback: undefined
  Import: undefined
  ImportCard: undefined
  Appearance: undefined
  Currency: undefined
}

const Stack = createNativeStackNavigator<ProfileStackParamList>()

const ProfileHomeScene = scene(ProfileScreen)
const SettingsScene = scene(SettingsScreen)
const FeedbackScene = scene(FeedbackScreen)
const ImportScene = scene(ImportScreen)
const ImportCardScene = scene(CardImportScreen)
const AppearanceScene = scene(AppearanceScreen)
const CurrencyScene = scene(CurrencyScreen)

// La pestaña de perfil: el perfil en sí y, desde él, Ajustes y cada una de sus pantallas. La píldora de navegación
// sigue a la vista en todas; el botón de volver del teléfono retrocede dentro de esta pila.
const ProfileStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" }, animation: "slide_from_right" }}>
    <Stack.Screen name="ProfileHome" component={ProfileHomeScene} />
    <Stack.Screen name="Settings" component={SettingsScene} />
    <Stack.Screen name="Feedback" component={FeedbackScene} />
    <Stack.Screen name="Import" component={ImportScene} />
    <Stack.Screen name="ImportCard" component={ImportCardScene} />
    <Stack.Screen name="Appearance" component={AppearanceScene} />
    <Stack.Screen name="Currency" component={CurrencyScene} />
  </Stack.Navigator>
)

export default ProfileStack
