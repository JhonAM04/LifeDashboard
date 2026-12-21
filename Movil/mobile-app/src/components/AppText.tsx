import { ComponentProps } from "react"
import { StyleSheet, Text as NativeText, TextStyle } from "react-native"
import { textOverride, useTextAppearance } from "../appearance/textStyle"

// El texto de la app: igual que el Text de React Native, pero aplica las preferencias de apariencia del usuario (tamaño, color y
// estilo de letra). Con el diseño de siempre no cambia nada. Se usa en lugar de importar Text de "react-native".
const Text = ({ style, ...props }: ComponentProps<typeof NativeText>) => {
  const appearance = useTextAppearance()
  const override = textOverride(StyleSheet.flatten(style) as TextStyle | undefined, appearance)
  return <NativeText {...props} style={override ? [style, override] : style} />
}

export default Text
