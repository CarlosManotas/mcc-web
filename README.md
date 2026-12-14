# Mutesi Chess Clock (web)

Reloj de ajedrez web que puede usarse de dos formas:

- **Táctil:** en vertical, cada jugador pulsa su lado de la pantalla.
- **Con balancín físico:** coloca el móvil de pie y en horizontal sobre el
  balancín. El sensor de orientación intenta detectar qué lado se baja.

Incluye controles de tiempo predefinidos, incremento Fischer, pausa y
reinicio. El reloj calcula el tiempo transcurrido a partir de un reloj
monotónico; el refresco de la pantalla no determina el tiempo de juego.

> La detección del balancín depende del dispositivo, el navegador, los
> permisos y cómo esté colocado el móvil. No se garantiza que detecte todas
> las pulsaciones ni que funcione en segundo plano. Comprueba su funcionamiento
> con tu dispositivo antes de usarlo en una partida importante.

## Uso

1. Abre la aplicación en el navegador del móvil.
2. Para usar el balancín, coloca el móvil en horizontal sobre él y pulsa
   **Jugar**. En dispositivos que lo soliciten, concede el permiso para el
   sensor de movimiento y orientación.
3. En vertical, pulsa el lado de un jugador para iniciar el tiempo del rival.
4. Usa **Ajustes** para seleccionar el control de tiempo.

El acceso a los sensores requiere un contexto seguro, normalmente HTTPS, y
puede variar según el navegador y sus permisos.

## Desarrollo

Requisitos: Node.js 24 y pnpm 11.24.0. El repositorio incluye un
`packageManager` para usar la versión indicada de pnpm con Corepack.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Para probar el sensor en el móvil, conecta ambos dispositivos a la misma red
y abre la URL `Network` que muestra Vite, por ejemplo
`https://192.168.1.18:5173`. El certificado de desarrollo es autofirmado;
el navegador mostrará un aviso antes de permitir el acceso. En iPhone, al
pulsar **Jugar** se solicita el permiso cuando es necesario.

### Registrar lecturas del sensor

Para diagnosticar la detección del balancín, inicia el servidor con:

```bash
SENSOR_LOG=/ruta/al/log.jsonl pnpm dev
```

El archivo contiene muestras (`sample`), pulsaciones confirmadas (`press`) y
estado del reloj (`clock`). En una pulsación, `delayMs` es el tiempo entre
el cruce del umbral y su confirmación. Revisa el archivo antes de compartirlo.

### Comprobaciones

```bash
pnpm format:check
pnpm lint
pnpm test
pnpm build
```

Ejecuta `pnpm format` para aplicar el formato al código y la configuración.

Los tests automatizados cubren la lógica del reloj y la detección con
lecturas simuladas. No sustituyen las pruebas con un móvil y un balancín
reales.

## Publicar en GitHub Pages

El workflow [Deploy to GitHub Pages](.github/workflows/deploy.yml) ejecuta
formato, lint, tests y build antes de publicar `dist`. Se ejecuta al enviar cambios
a `main` o `master`, y también puede iniciarse manualmente.

En el repositorio de GitHub, selecciona **Settings → Pages → Source:
GitHub Actions**. La aplicación usa rutas relativas para funcionar bajo el
nombre del repositorio. GitHub Pages sirve la página por HTTPS.

## Estructura

- [`src/tiltDetector.ts`](src/tiltDetector.ts): detección del lado bajado.
- [`src/useRocker.ts`](src/useRocker.ts): lectura del sensor del navegador.
- [`src/clockReducer.ts`](src/clockReducer.ts): estado y lógica del reloj.
- [`src/clockTime.ts`](src/clockTime.ts): formato y refresco del tiempo.
- [`src/Clock.tsx`](src/Clock.tsx) y [`src/Settings.tsx`](src/Settings.tsx):
  interfaz.

## Historia y agradecimientos

Este proyecto retoma una idea que comenzó en equipo con
[Gulclock/gulclockweb](https://github.com/Gulclock/gulclockweb), y continuó
en [mutesi-antiklub/mcc-app](https://github.com/mutesi-antiklub/mcc-app).
Ambos proyectos se iniciaron con otros colaboradores, aunque no llegaron a
terminarse. Esta versión web continúa ese trabajo; agradecemos al equipo
original su contribución y su inspiración.

La lógica de `tiltDetector.ts` y `clockReducer.ts` parte de `mcc-app`.

## Contribuir

Las propuestas, informes de errores y contribuciones son bienvenidos.
Consulta [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir un pull request.

## Licencia

Distribuido bajo la [licencia MIT](LICENSE). Al redistribuir el código o
partes sustanciales, conserva el aviso de copyright, que reconoce los
proyectos anteriores, y el texto de la licencia.
