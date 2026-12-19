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
- [x] Cuatro tráileres reales en escritorio y uno en móvil emulado. Se observó el avance del video, pausa, reanudación, retirada del iframe al cerrar y conservación de canal y scroll. No se midió la salida de audio por separado.
- [x] Prueba aislada del cambio de alternativa y de eventos 100, 101, 150, 153 y bloqueo de autoplay. El servidor local con acceso a TMDB aún devuelve un único ID.
- [x] Comprobación de errores y respuesta vacía en el navegador. Axe no detectó infracciones en las comprobaciones automáticas de tres estados del CRT. No equivale a una auditoría manual completa.
- [x] [GitHub Actions](https://github.com/Regui9/cinegestor-2/actions/runs/50544789910) construyó ambas imágenes, esperó los controles de salud y verificó la conexión de Next.js con Spring sin credenciales.

## Antes de compartir el sitio

- [ ] Elegir alojamiento, configurar el secreto de TMDB en Spring y el origen del backend en Next.js. Publicar con HTTPS y verificar los dos endpoints de salud.
- [ ] Probar las consultas directas de período y un título con varios tráileres oficiales con el nuevo Spring conectado a TMDB. Las pruebas locales con datos reales conservaron el proceso anterior y la ruta de compatibilidad.
- [ ] Verificar en el dominio público el origen, la referencia HTTP, los controles de reproducción, el audio al cerrar y el enlace externo. Completar la prueba en un teléfono físico y en navegadores adicionales.

## Alcance

ZAPP REEL es público y sin registro. Las antiguas propuestas de cuentas, persistencia, administración y expansión del catálogo quedan descartadas. Se mantienen los créditos del proyecto universitario original y la atribución de TMDB.
