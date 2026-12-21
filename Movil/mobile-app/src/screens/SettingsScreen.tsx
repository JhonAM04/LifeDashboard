import { NativeStackScreenProps } from "@react-navigation/native-stack"
import Screen from "../components/Screen"
import ScreenHeader from "../components/ScreenHeader"
import SettingsRow from "../components/SettingsRow"
import type { ProfileStackParamList } from "../navigation/ProfileStack"
import { IMPORT_SETTINGS_TEXT } from "../Utils/Import"
import { IMPORT_CARD_SETTINGS_TEXT } from "../Utils/CardImport"

type Props = NativeStackScreenProps<ProfileStackParamList, "Settings">

// Ajustes: cada función es un botón que lleva a su pantalla. Las nuevas se agregan aquí.
const SettingsScreen = ({ navigation }: Props) => (
  <Screen>
    <ScreenHeader title="Ajustes" backLabel="Perfil" onBack={navigation.goBack} />

    <SettingsRow
      icon="bank"
      title="Importar estado de cuenta"
      text={IMPORT_SETTINGS_TEXT}
      onPress={() => navigation.navigate("Import")}
    />

    <SettingsRow
      icon="creditCard"
      title="Importar tarjeta de crédito"
      text={IMPORT_CARD_SETTINGS_TEXT}
      onPress={() => navigation.navigate("ImportCard")}
    />

    <SettingsRow
      icon="globe"
      title="Moneda"
      text="Tu moneda principal y los tipos de cambio para registrar gastos e ingresos en otras monedas."
      onPress={() => navigation.navigate("Currency")}
    />

    <SettingsRow
      icon="palette"
      title="Apariencia"
      text="Elige el fondo, el tamaño, el color y el estilo de la letra, y activa el modo rendimiento."
      onPress={() => navigation.navigate("Appearance")}
    />

    <SettingsRow
      icon="message"
      title="Reportar problema o mejora"
      text="Cuéntanos si algo falla o qué te gustaría que la app tuviera."
      onPress={() => navigation.navigate("Feedback")}
    />
  </Screen>
)

export default SettingsScreen
