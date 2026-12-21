import { ComponentType } from "react"
import { StyleSheet, View } from "react-native"
import { useIsFocused } from "@react-navigation/native"

// Las escenas son transparentes (se ve el fondo animado) y las pantallas ya visitadas siguen montadas: la que no tiene
// el foco se oculta para que no se transparente detrás de la activa. (En el teléfono react-native-screens ya las
// desprende; en la vista web no.)
export const scene = <P extends object>(Screen: ComponentType<P>) => {
  const Scene = (props: P) => {
    const focused = useIsFocused()
    return (
      <View style={[styles.scene, !focused && styles.hidden]}>
        <Screen {...props} />
      </View>
    )
  }
  return Scene
}

const styles = StyleSheet.create({
  scene: { flex: 1 },
  hidden: { opacity: 0 },
})
