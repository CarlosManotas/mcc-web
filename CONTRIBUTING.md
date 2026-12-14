# Contribuir

Gracias por tu interés en Mutesi Chess Clock.

## Antes de empezar

- Para errores, abre una incidencia con los pasos para reproducirlos y lo que
  esperabas que ocurriera.
- Para cambios grandes o nuevas funcionalidades, abre primero una incidencia
  para comentar el enfoque.
- Al contribuir, aceptas que tu contribución se distribuya bajo la
  [licencia MIT](LICENSE). Asegúrate de tener derecho a enviarla.

## Preparar el entorno

Sigue las instrucciones de [desarrollo](README.md#desarrollo) del README.
Antes de enviar un pull request, ejecuta:

```bash
pnpm format:check
pnpm lint
pnpm test
pnpm build
```

Ejecuta `pnpm format` para aplicar el formato automáticamente.

## Pull requests

1. Crea una rama para tu cambio y mantén el alcance enfocado.
2. Añade o actualiza tests cuando cambie el comportamiento, y documenta los
   cambios relevantes.
3. Describe qué cambia, por qué y cómo lo has probado. Enlaza la incidencia
   relacionada, si existe.
4. Si el cambio afecta al reloj o al sensor, incluye los resultados de las
   pruebas reales disponibles y sus limitaciones. Para el sensor, indica el
   dispositivo, el navegador, la versión y la orientación.

No incluyas datos personales ni información sensible en las incidencias,
capturas o registros.
