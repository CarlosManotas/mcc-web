import {
  mdiArrowLeft,
  mdiBullet,
  mdiCheck,
  mdiChessKing,
  mdiLightningBolt,
  mdiTimerOutline,
} from '@mdi/js'
import Icon from './Icon'
import { timeControls, type Category, type TimeControl } from './timeControls'

const categories: Record<Category, { label: string; icon: string; rotate?: number }> = {
  Bullet: { label: 'Bullet', icon: mdiBullet, rotate: 90 },
  Blitz: { label: 'Blitz', icon: mdiLightningBolt },
  Rapid: { label: 'Rápidas', icon: mdiTimerOutline },
  Classical: { label: 'Clásicas', icon: mdiChessKing },
}

type Props = {
  selected: TimeControl
  onSelect: (timeControl: TimeControl) => void
  onBack: () => void
}

export default function Settings({ selected, onSelect, onBack }: Props) {
  return (
    <main className="settings" aria-labelledby="settings-title">
      <div className="settings-inner">
        <header className="settings-header">
          <button className="back" aria-label="Volver al reloj" onClick={onBack}>
            <Icon path={mdiArrowLeft} size={20} />
            <span className="back-label">Volver al reloj</span>
          </button>
          <div className="settings-heading">
            <h1 id="settings-title">Ritmo de juego</h1>
            <p className="settings-current" aria-live="polite">
              <Icon path={mdiTimerOutline} size={18} />
              <span>
                {selected.timeLeft / 60000} min · +{selected.increment / 1000} s
                <span className="settings-per-move"> por jugada</span>
              </span>
            </p>
          </div>
        </header>
        <div className="settings-grid">
          {(Object.keys(categories) as Category[]).map((type) => {
            const { label, icon, rotate } = categories[type]
            const categoryId = `category-${type.toLowerCase()}`
            return (
              <section
                key={type}
                className="settings-group"
                data-category={type}
                aria-labelledby={categoryId}
              >
                <h2 id={categoryId} className="category">
                  <span className="category-icon">
                    <Icon path={icon} size={19} rotate={rotate} />
                  </span>
                  {label}
                </h2>
                <div className="options">
                  {timeControls
                    .filter((control) => control.type === type)
                    .map((control) => {
                      const isSelected = control.name === selected.name
                      return (
                        <button
                          key={control.name}
                          className="option"
                          aria-pressed={isSelected}
                          onClick={() => onSelect(control)}
                        >
                          {control.timeLeft / 60000}
                          <span className="option-increment">+{control.increment / 1000}</span>
                          {isSelected && (
                            <span className="option-check">
                              <Icon path={mdiCheck} size={12} />
                            </span>
                          )}
                        </button>
                      )
                    })}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </main>
  )
}
