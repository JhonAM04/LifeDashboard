import { useEffect, useState } from "react"
import { Keyboard, StyleSheet, View, Pressable } from "react-native"
import { BottomTabBarProps } from "@react-navigation/bottom-tabs"
import { LinearGradient } from "expo-linear-gradient"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import Avatar from "../components/Avatar"
import GlassBlur from "../components/GlassBlur"
import Icon, { IconName } from "../components/Icon"
import useProfileState from "../state/useProfileState"
import { colors, gradients } from "../theme"
import { TAB_BAR_GAP, TAB_BAR_HEIGHT } from "./layout"

const ITEMS: Record<string, { icon: IconName; label: string }> = {
  Home: { icon: "home", label: "Inicio" },
  Tasks: { icon: "tasks", label: "Tareas" },
  Finance: { icon: "wallet", label: "Finanzas" },
  Calendar: { icon: "calendar", label: "Calendario" },
  Budget: { icon: "calculator", label: "¿Me alcanza?" },
  Profile: { icon: "user", label: "Perfil" },
}

const BUTTON = 44

// Barra de navegación: una píldora de vidrio flotando abajo, con espacio respecto al borde de la pantalla.
// Solo íconos; el de perfil muestra la foto del usuario si la tiene.
const FloatingTabBar = ({ state, navigation }: BottomTabBarProps) => {
  const insets = useSafeAreaInsets()
  const { profile } = useProfileState()

  // Con el teclado abierto la píldora se esconde: si no, quedaría encima de lo que se está escribiendo.
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true))
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  if (keyboardOpen) return null

  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: insets.bottom + TAB_BAR_GAP }]}>
      <View style={styles.pill}>
        <GlassBlur intensity={55} />
        <LinearGradient colors={gradients.sheen} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} pointerEvents="none" />

        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const item = ITEMS[route.name]
            const focused = state.index === index
            const isProfile = route.name === "Profile"

            const onPress = () => {
              const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true })
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name)
            }

            return (
              <View key={route.key} style={styles.slot}>
                {isProfile && <View style={styles.divider} />}
                <Pressable
                  onPress={onPress}
                  accessibilityRole="tab"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected: focused }}
                  style={[styles.button, focused && styles.buttonActive, isProfile && !!profile?.avatarUrl && styles.buttonPhoto]}
                >
                  {isProfile && profile?.avatarUrl ? (
                    <Avatar url={profile.avatarUrl} size={BUTTON - 10} />
                  ) : (
                    <Icon name={item.icon} size={22} color={focused ? colors.text : "rgba(255,255,255,0.6)"} />
                  )}
                </Pressable>
              </View>
            )
          })}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  host: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  pill: {
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: "rgba(255,255,255,0.07)",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
  slot: { flexDirection: "row", alignItems: "center", gap: 4 },
  divider: { width: 1, height: 24, backgroundColor: "rgba(255,255,255,0.2)", marginHorizontal: 10 },
  button: { width: BUTTON, height: BUTTON, borderRadius: BUTTON / 2, alignItems: "center", justifyContent: "center" },
  buttonActive: { backgroundColor: "rgba(255,255,255,0.2)" },
  buttonPhoto: { borderWidth: 2, borderColor: "rgba(255,255,255,0.4)" },
})

export default FloatingTabBar
