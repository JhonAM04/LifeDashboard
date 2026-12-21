import { ReactNode, useState } from "react"
import { Pressable, StyleSheet, TextInput, TextInputProps, TextStyle, View } from "react-native"
import { textOverride, useTextAppearance } from "../appearance/textStyle"
import { colors, fontSize, radius } from "../theme"
import Icon, { IconName } from "./Icon"
import Text from "./AppText"

type Props = Omit<TextInputProps, "style"> & {
  label: string
  hint?: string
  icon?: IconName
  // Muestra un botón para ver u ocultar lo escrito (contraseñas)
  secure?: boolean
  trailing?: ReactNode
  disabledLook?: boolean
  error?: string
}

// Campo de texto con etiqueta, ícono a la izquierda y el mismo vidrio de los campos de la web.
const Field = ({ label, hint, icon, secure = false, trailing, disabledLook = false, error, multiline, ...input }: Props) => {
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(false)
  // Lo que se escribe también toma el tamaño, el color y la fuente elegidos
  const typed = textOverride(StyleSheet.flatten(styles.input) as TextStyle, useTextAppearance())

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>
        {label}
        {hint ? <Text style={styles.hint}>{`  ${hint}`}</Text> : null}
      </Text>

      <View
        style={[
          styles.box,
          multiline && styles.boxMultiline,
          focused && styles.boxFocused,
          disabledLook && styles.boxDisabled,
          !!error && styles.boxError,
        ]}
      >
        {icon && (
          <View style={[styles.icon, multiline && styles.iconTop]}>
            <Icon name={icon} size={18} color={focused ? colors.text : colors.textMuted} />
          </View>
        )}
        <TextInput
          {...input}
          multiline={multiline}
          secureTextEntry={secure && !visible}
          onFocus={(e) => {
            setFocused(true)
            input.onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            input.onBlur?.(e)
          }}
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.violetSoft}
          style={[styles.input, multiline && styles.inputMultiline, typed]}
        />
        {secure && (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            hitSlop={10}
            accessibilityLabel={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            style={styles.eye}
          >
            <Icon name={visible ? "eyeOff" : "eye"} size={18} color={colors.textMuted} />
          </Pressable>
        )}
        {trailing}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
  hint: { color: colors.textFaint, fontWeight: "400", fontSize: fontSize.xs },
  box: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 50,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: colors.glassFill,
    paddingHorizontal: 14,
  },
  boxMultiline: { alignItems: "flex-start", paddingVertical: 4 },
  boxFocused: { borderColor: "rgba(255,255,255,0.55)", backgroundColor: "rgba(255,255,255,0.15)" },
  boxDisabled: { opacity: 0.55 },
  boxError: { borderColor: colors.rose },
  icon: { marginRight: 10 },
  iconTop: { marginTop: 14 },
  input: { flex: 1, color: colors.text, fontSize: fontSize.md, paddingVertical: 12, outlineStyle: "none" } as object,
  inputMultiline: { minHeight: 84, textAlignVertical: "top" },
  eye: { marginLeft: 8, padding: 2 },
  error: { color: colors.roseSoft, fontSize: fontSize.xs },
})

export default Field
