export type Category = 'Bullet' | 'Blitz' | 'Rapid' | 'Classical'

export type TimeControl = {
  name: string
  // Times in ms
  timeLeft: number
  increment: number
  type: Category
}

const tc = (minutes: number, seconds: number, type: Category): TimeControl => ({
  name: `${minutes}+${seconds}`,
  timeLeft: minutes * 60000,
  increment: seconds * 1000,
  type,
})

export const timeControls: TimeControl[] = [
  tc(1, 0, 'Bullet'),
  tc(1, 1, 'Bullet'),
  tc(2, 0, 'Bullet'),
  tc(2, 1, 'Bullet'),
  tc(3, 0, 'Blitz'),
  tc(3, 2, 'Blitz'),
  tc(5, 0, 'Blitz'),
  tc(5, 3, 'Blitz'),
  tc(7, 0, 'Blitz'),
  tc(7, 3, 'Blitz'),
  tc(10, 0, 'Rapid'),
  tc(10, 5, 'Rapid'),
  tc(15, 0, 'Rapid'),
  tc(15, 10, 'Rapid'),
  tc(20, 0, 'Rapid'),
  tc(20, 10, 'Rapid'),
  tc(30, 0, 'Classical'),
  tc(30, 20, 'Classical'),
  tc(45, 0, 'Classical'),
  tc(45, 20, 'Classical'),
]

export const defaultTimeControl = timeControls.find((t) => t.name === '3+2')!
