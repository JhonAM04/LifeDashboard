import { ReactElement } from "react"
import Svg, { Circle, Path, Rect } from "react-native-svg"
import { useTextAppearance } from "../appearance/textStyle"
import { tintWhite } from "../Utils/Appearance"

// Mismos íconos que la web (generado a partir de front/frontend-web/src/Components/Icon.jsx).
const PATHS: Record<string, ReactElement> = {
  mail: <><Rect x="3" y="5" width="18" height="14" rx="2" /><Path d="m3 7 9 6 9-6" /></>,
  lock: <><Rect x="4" y="11" width="16" height="9" rx="2" /><Path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  user: <><Circle cx="12" cy="8" r="4" /><Path d="M4 21a8 8 0 0 1 16 0" /></>,
  eye: <><Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><Circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><Path d="M3 3l18 18" /><Path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4-.9" /><Path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
  wallet: <><Path d="M3 7a2 2 0 0 1 2-2h13v4" /><Path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2Z" /><Circle cx="16.5" cy="14.5" r="1" /></>,
  check: <><Circle cx="12" cy="12" r="9" /><Path d="m8 12.5 2.8 2.8L16 9.5" /></>,
  bell: <><Path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7Z" /><Path d="M10 20a2 2 0 0 0 4 0" /></>,
  home: <><Path d="M3 11.5 12 4l9 7.5" /><Path d="M5 10v9a1 1 0 0 0 1 1h4v-5h4v5h4a1 1 0 0 0 1-1v-9" /></>,
  edit: <><Path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3Z" /><Path d="m13.5 6.5 3 3" /></>,
  sliders: <><Path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><Circle cx="16" cy="7" r="2" /><Circle cx="8" cy="17" r="2" /></>,
  table: <><Rect x="3" y="4" width="18" height="16" rx="2" /><Path d="M3 10h18M9 10v10" /></>,
  chart: <Path d="M5 20V11M12 20V5M19 20v-8" />,
  arrowUp: <Path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <Path d="M12 5v14M6 13l6 6 6-6" />,
  trendUp: <><Path d="m3 17 6-6 4 4 8-8" /><Path d="M15 7h6v6" /></>,
  receipt: <><Path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><Path d="M9 8h6M9 12h6" /></>,
  alert: <><Path d="M12 4 2.5 20h19L12 4Z" /><Path d="M12 10v4M12 17.2v.1" /></>,
  calendar: <><Rect x="3" y="5" width="18" height="16" rx="2" /><Path d="M3 10h18M8 3v4M16 3v4" /></>,
  tasks: <><Path d="M9 6h11M9 12h11M9 18h11" /><Path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2" /></>,
  plus: <Path d="M12 5v14M5 12h14" />,
  trash: <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  x: <Path d="M6 6l12 12M18 6 6 18" />,
  chevronDown: <Path d="m6 9 6 6 6-6" />,
  chevronLeft: <Path d="m15 18-6-6 6-6" />,
  chevronRight: <Path d="m9 18 6-6-6-6" />,
  clock: <><Circle cx="12" cy="12" r="9" /><Path d="M12 7v5l3 2" /></>,
  tag: <><Path d="M3 12V4h8l10 10-8 8L3 12Z" /><Circle cx="7.5" cy="8.5" r="1" /></>,
  swap: <><Path d="M7 7h12M15 3l4 4-4 4" /><Path d="M17 17H5M9 13l-4 4 4 4" /></>,
  camera: <><Path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><Circle cx="12" cy="13" r="3.5" /></>,
  pin: <><Path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z" /><Circle cx="12" cy="10" r="2.5" /></>,
  globe: <><Circle cx="12" cy="12" r="9" /><Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  logout: <><Path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" /><Path d="m16 8 4 4-4 4M20 12H9" /></>,
  repeat: <><Path d="m17 3 4 4-4 4" /><Path d="M3 11V9a2 2 0 0 1 2-2h16" /><Path d="m7 21-4-4 4-4" /><Path d="M21 13v2a2 2 0 0 1-2 2H3" /></>,
  pause: <><Rect x="6" y="5" width="4" height="14" rx="1" /><Rect x="14" y="5" width="4" height="14" rx="1" /></>,
  play: <Path d="M7 5v14l12-7L7 5Z" />,
  skip: <><Path d="m5 5 9 7-9 7V5Z" /><Path d="M19 5v14" /></>,
  bank: <><Path d="M3 10 12 4l9 6" /><Path d="M5.5 10v7.5M10 10v7.5M14 10v7.5M18.5 10v7.5" /><Path d="M3 20h18" /></>,
  creditCard: <><Rect x="3" y="5" width="18" height="14" rx="2.5" /><Path d="M3 10h18" /><Path d="M6.5 15h4" /></>,
  palette: <><Path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H17a4 4 0 0 0 4-4c0-4.5-4-8.2-9-8.2Z" /><Circle cx="7.5" cy="11" r="1" /><Circle cx="10" cy="7" r="1" /><Circle cx="14.5" cy="7" r="1" /></>,
  message: <><Path d="M4 5h16v11H10l-4 4v-4H4V5Z" /><Path d="M8 9.5h8M8 12.5h5" /></>,
  calculator: <><Rect x="5" y="3" width="14" height="18" rx="2" /><Rect x="8" y="6" width="8" height="4" rx="1" /><Path d="M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01" /></>,
}
export type IconName = "mail" | "lock" | "user" | "eye" | "eyeOff" | "wallet" | "check" | "bell" | "home" | "edit" | "sliders" | "table" | "chart" | "arrowUp" | "arrowDown" | "trendUp" | "receipt" | "alert" | "calendar" | "tasks" | "plus" | "trash" | "x" | "chevronDown" | "chevronLeft" | "chevronRight" | "clock" | "tag" | "swap" | "camera" | "pin" | "globe" | "logout" | "repeat" | "pause" | "play" | "skip" | "message" | "bank" | "creditCard" | "palette" | "calculator"

type Props = { name: IconName; size?: number; color?: string }

const Icon = ({ name, size = 20, color = "#ffffff" }: Props) => {
  // El blanco de los íconos sigue al color de letra elegido (como el texto)
  const stroke = tintWhite(color, useTextAppearance().hex)

  return (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={stroke}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {PATHS[name]}
  </Svg>
  )
}

export default Icon
