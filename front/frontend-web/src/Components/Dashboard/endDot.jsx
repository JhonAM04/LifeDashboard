import PulseDot from "./PulseDot"

// Para la prop `dot` de Line/Area: solo dibuja el punto del índice indicado.
export const endDot = (lastIndex, color) => {
  const render = ({ index, cx, cy, key }) =>
    index === lastIndex ? <PulseDot key={key ?? index} cx={cx} cy={cy} color={color} /> : <g key={key ?? index} />
  return render
}
