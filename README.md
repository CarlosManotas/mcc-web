# Mutesi Chess Clock (web)

Reloj de ajedrez web pensado para usarse con el reloj físico (balancín):
el móvil va de pie en horizontal y el giroscopio detecta qué lado se baja.
En vertical funciona como reloj táctil.

## Desarrollo

```bash
pnpm install
pnpm dev
```

Abre en el móvil la URL `Network` que muestra Vite (por ejemplo
`https://192.168.1.18:5173`). El certificado es autofirmado: acepta el aviso
del navegador. Hace falta HTTPS para que el navegador permita usar el sensor.
En iPhone, al pulsar ▶ la primera vez se pide permiso para el sensor.

Para registrar las lecturas del sensor (ajuste del detector), arranca con:

```bash
SENSOR_LOG=/ruta/al/log.jsonl pnpm dev
```

## Estructura

- `src/tiltDetector.ts`: detección del lado bajado del balancín (posición de reposo).
- `src/clockReducer.ts`: lógica del reloj (un único lado activo, incrementos).
- `src/useRocker.ts`: lectura del sensor del navegador (`deviceorientation`).
- `src/Clock.tsx`, `src/Settings.tsx`: interfaz.

`tiltDetector.ts` y `clockReducer.ts` son copia de los de `mcc-app`.
