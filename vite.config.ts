import { appendFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

// Dev only: receives sensor samples from the phone (POST /log) to tune the
// rocker detection. Set SENSOR_LOG to the output file to enable it.
const sensorLog = (): Plugin => ({
  name: 'sensor-log',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/log', (req, res) => {
      let body = ''
      req.on('data', (chunk) => (body += chunk))
      req.on('end', () => {
        if (process.env.SENSOR_LOG && body) {
          appendFileSync(process.env.SENSOR_LOG, body.trim() + '\n')
        }
        res.end('ok')
      })
    })
  },
})

export default defineConfig({
  // Relative paths: works on GitHub Pages under any repository name
  base: './',
  plugins: [react(), basicSsl(), sensorLog()],
  // Reachable from the phone on the local network; HTTPS is required by the
  // browser to access the motion sensors
  server: { host: true },
  test: { include: ['src/**/*.test.ts'] },
})
