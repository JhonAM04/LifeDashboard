import { ReactNode } from "react"
import { RefreshControlProps, ScrollView, StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { TAB_BAR_SPACE } from "../navigation/layout"

type Props = {
  children: ReactNode
  refreshControl?: React.ReactElement<RefreshControlProps>
  // Algo que se queda fijo arriba mientras el resto se desplaza (por ejemplo el resultado de la calculadora)
  pinned?: ReactNode
}

// Contenedor de cada pantalla: desplazable, respeta la zona segura y deja espacio abajo para la píldora de navegación.
const Screen = ({ children, refreshControl, pinned }: Props) => {
  const insets = useSafeAreaInsets()

  return (
    <View style={styles.root}>
      {!!pinned && <View style={[styles.pinned, { paddingTop: insets.top + 8 }]}>{pinned}</View>}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: pinned ? 12 : insets.top + 20, paddingBottom: insets.bottom + TAB_BAR_SPACE }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  pinned: { paddingHorizontal: 16 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 16 },
})

export default Screen
