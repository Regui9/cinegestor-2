# ZAPP REEL · Roadmap

## Experiencia CRT · creative/on-air
- [x] Identidad tipográfica, favicon, metadatos y créditos. El estado anterior se recupera desde 1cd8489.
- [x] Cámara reversible con GSAP ScrollTrigger, selección directa de canales y controles adaptados a móvil. Con movimiento reducido se conserva el televisor sin recorrido.
- [x] Eliminar duplicados por ID, validar la clasificación y verificar el reproductor en Chrome. Se probaron teclado, controles táctiles emulados, cierre, scroll y reintento. Para el estado vacío se usó una respuesta de prueba sin películas.
- [ ] Verificar en dispositivos físicos y otros navegadores. La prueba de reproducción cubre una muestra de los tráileres.


## Prototipo anterior · On Air
- [x] Preservar la interfaz anterior y el laboratorio en Git. Reemplazar la entrada principal por un CRT con controles físicos y cámara CSS.
- [x] Seleccionar hasta diez estrenos por mes o año. Probar el encendido, la sintonización, el cambio de período y el reproductor oficial.
- [ ] Verificar la consulta directa de períodos contra TMDB tras reiniciar Spring con la nueva versión.

Las etapas siguientes corresponden al concepto anterior y quedan pausadas.

## Beyond the Frame · Rediseño de frontend
- [x] Iteración 1. Sistema visual global, navegación y Home con película central, vistas laterales, tira de fotogramas y cuatro colecciones reales. Navegación por teclado, arrastre, gesto táctil, desplazamiento horizontal y controles visibles. Respeta la preferencia de movimiento reducido.
- [ ] Explore · The Film Archive. Conservar filtros, búsqueda y paginación. Incorporar resultados numerados, modos Gallery e Index y vista previa de póster al pasar el cursor o enfocar.
- [ ] Movie Details · The Frame. Componer póster, fotograma, datos, sinopsis, reparto y similares. Integrar un control de tráiler con transición de proyección y reproductor oficial de YouTube.
- [ ] What should I watch? Convertir el formulario en cuatro pasos de ánimo, géneros, tiempo y resultados. Conservar la nota mínima y las preferencias. Mostrar el puntaje del recomendador como una medida de compatibilidad, sin interpretarlo como probabilidad.

## Etapa 1 · MVP
- [x] Analizar CineGestor UTN y crear repositorio independiente con créditos.
- [x] Configurar Java 21, Spring Boot, Maven Wrapper, REST, validación, manejo de errores y Swagger.
- [x] Implementar cliente TMDB, Home, Explore, ficha, reproductor de YouTube y recomendación ponderada.
- [x] Ejecutar pruebas Java y build de producción Next.js. Comprobar en Chrome ambas resoluciones y la conexión con Spring sin credenciales.
- [ ] Con TMDB_TOKEN válido, verificar datos, imágenes de resultados, paginación, filtros, video oficial reproducible y recomendaciones de punta a punta.

## Etapa 2 · Pendiente
- [ ] MySQL, JPA, Hibernate, usuarios y referencias locales a películas.
- [ ] Spring Security, registro, inicio de sesión, roles y permisos.
- [ ] Favoritos, watchlist, vistas, preferencias, administración de usuarios, estadísticas y contenido local.

## Etapa 3 · Pendiente
- [ ] Ampliar pruebas, optimizar consultas y revisar accesibilidad y responsive.
- [ ] Docker, Compose, documentación de producción y preparación para despliegue.
