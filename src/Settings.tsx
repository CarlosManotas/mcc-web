import { mdiArrowLeft, mdiBullet, mdiChessKing, mdiLightningBolt, mdiTimerOutline } from '@mdi/js'
import Icon from './Icon'
import { timeControls, type Category, type TimeControl } from './timeControls'

const categories: Record<Category, { icon: string; color: string; rotate?: number }> = {
  Bullet: { icon: mdiBullet, color: '#c0392b', rotate: 90 },
  Blitz: { icon: mdiLightningBolt, color: '#e67e22' },
  Rapid: { icon: mdiTimerOutline, color: '#27ae60' },
  Classical: { icon: mdiChessKing, color: '#2c3e8f' },
}

type Props = {
  selected: TimeControl
  onSelect: (timeControl: TimeControl) => void
  onBack: () => void
}

export default function Settings({ selected, onSelect, onBack }: Props) {
  return (
    <div className="settings">
      <button className="back" onClick={onBack}>
        <Icon path={mdiArrowLeft} size={24} />
        Volver
      </button>
      {(Object.keys(categories) as Category[]).map((type) => {
        const { icon, color, rotate } = categories[type]
        return (
          <div key={type} className="row">
            <div className="category" style={{ color }}>
              <Icon path={icon} size={26} color={color} rotate={rotate} />
              {type}
            </div>
            <div className="options">
              {timeControls
                .filter((t) => t.type === type)
                .map((t) => {
                  const isSelected = t.name === selected.name
                  return (
                    <button
                      key={t.name}
                      className="option"
                      style={{
                        borderColor: color,
                        background: isSelected ? color : '#fff',
                        color: isSelected ? '#fff' : color,
                      }}
                      onClick={() => onSelect(t)}
                    >
                      {t.name}
                    </button>
                  )
                })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
