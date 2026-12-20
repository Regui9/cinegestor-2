# ZAPP REEL · Roadmap

La rama de desarrollo es `creative/on-air`. El diseño anterior se conserva en `1cd8489` y la versión del CRT previa a la preparación para despliegue en `55b1ecc`.

## Implementado

- [x] Televisor CRT, encendido, controles físicos, gesto táctil, teclado y recorrido reversible con GSAP. El modo de movimiento reducido mantiene los controles disponibles.
- [x] Hasta diez estrenos por mes o año, con al menos 100 votos y sin IDs repetidos. Las ventanas de fechas se calculan en Spring.
- [x] Reproductor oficial, selección de alternativas, enlace a YouTube, mensajes de restricciones de reproducción y cierre sin perder el canal.
- [x] Spring Cache con Caffeine, validación, timeouts, errores de API, OpenAPI y Swagger UI.
- [x] URL de Spring configurable en ejecución, imágenes de Docker, Compose, controles de salud, GitHub Actions y [guía de publicación](docs/DEPLOYMENT.md).

## Verificación de la versión local

- [x] Maven verify con 21 pruebas. Incluyen límites de fecha, año bisiesto, orden, duplicados, ausencia de resultados, caché, errores, selección de tráileres y salud sin credenciales.
- [x] Compilación de producción de Next.js y ejecución standalone con Chrome. Se probaron encendido, apagado, ambas programaciones, cambios de canal, navegación táctil emulada y por teclado, movimiento reducido y scroll hasta la lista numerada y de regreso.
- [x] Spring y Next.js locales con TMDB real. Se verificaron ocho IDs mensuales y diez anuales únicos, sus fichas y la correspondencia entre `trailer` y `trailers`.
- [x] Chrome de escritorio y móvil emulado reprodujeron dos alternativas reales del mismo título. Se comprobó avance, decodificación de audio, cierre del iframe, canal y scroll. En escritorio también se probó pausa y reanudación. El indicador de audio de Chrome se apagó al cerrar. No se midió el sonido físico.
- [x] Pruebas aisladas de eventos 100, 101, 150, 153 y bloqueo de autoplay. En VS Code se reprodujo la pantalla negra con dos tráileres de Avengers. La referencia HTTP era correcta y la red mostró el documento y los scripts con 200, sin solicitudes de reproducción observadas. El primer tráiler funcionó en Chrome externo en el mismo equipo. No se pudo aislar el componente interno que falló.
- [x] Chrome con errores HTTP inducidos y recuperación contra Spring real. Se verificaron el límite de cinco reintentos, la recuperación manual y automática, el cambio de período y la ausencia de reintentos ante 429.
- [x] Comprobación de errores y respuesta vacía en el navegador. Axe no detectó infracciones en las comprobaciones automáticas de tres estados del CRT. No equivale a una auditoría manual completa.
- [x] [GitHub Actions en a53d664](https://github.com/Regui9/cinegestor-2/actions/runs/50544962024) construyó ambas imágenes, esperó los controles de salud y verificó la conexión de Next.js con Spring sin credenciales. Este resultado corresponde a la versión anterior a los cambios de arranque en frío.

## Antes de compartir el sitio

- [ ] Aplicar el Blueprint de Render Free con el secreto de TMDB e importar el frontend en Vercel Hobby con el origen HTTPS de Spring. Confirmar ambas rutas de salud, períodos y fichas en los dos dominios.
- [ ] Confirmar el arranque en frío real y la ejecución de Compose en CI para la revisión publicada. Agregar al README y a VUELA únicamente la URL de producción verificada.
- [ ] Verificar en el dominio público el origen, la referencia HTTP, los controles de reproducción, el audio al cerrar y el enlace externo. Completar la prueba en un teléfono físico y en navegadores adicionales.

## Alcance

ZAPP REEL es público y sin registro. Las antiguas propuestas de cuentas, persistencia, administración y expansión del catálogo quedan descartadas. Se mantienen los créditos del proyecto universitario original y la atribución de TMDB.
