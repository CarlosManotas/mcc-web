type Props = { path: string; size?: number; color?: string; rotate?: number }

export default function Icon({ path, size = 32, color = 'currentColor', rotate }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={rotate ? { transform: `rotate(${rotate}deg)` } : undefined}
      aria-hidden
    >
      <path d={path} fill={color} />
    </svg>
  )
}
