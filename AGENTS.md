# ZAPP REEL · VUELA

- La experiencia principal es el CRT de ZAPP REEL en creative/on-air. Conservá la composición, la navegación física, el movimiento reducido y la reproducción explícita de tráileres. El catálogo anterior y el laboratorio no forman parte de la navegación principal.
- Verificá el recorrido con scroll reversible, teclado, gestos, control de período y apertura y cierre del reproductor. Evitá duplicados por ID de TMDB.
- Respondé en español. Mantené toda la interfaz en inglés y explicá brevemente los cambios para quien aprende Spring.
- Revisá ROADMAP.md y los archivos relevantes. Trabajá incrementalmente, evitá relecturas, dependencias y reescrituras innecesarias.
- Respetá los créditos del proyecto UTN. Este repositorio es independiente. No modifiques el grupal ni hagas push sin autorización.
- Usá Java 21, Maven Wrapper, Spring MVC, DTO, validación e inyección por constructor. Organización y decisiones en DECISIONS.md.
- TMDB_TOKEN solo en Spring. Nunca imprimas, registres ni versiones secretos. No simules un catálogo real. Usá imágenes de TMDB, mantené la atribución y reproducí únicamente trailers oficiales autorizados. Nada de streaming de películas.
- Next.js reenvía las rutas admitidas de /api a BACKEND_URL en tiempo de ejecución. En Compose solo se publica el frontend. GET /health debe funcionar sin consultar TMDB.
- Conservá trailer para compatibilidad y trailers para alternativas oficiales sin duplicados. El reproductor requiere acción explícita. Respetá las restricciones de YouTube, el origen real y el enlace externo. Al cerrar, comprobá canal, scroll y fin del audio.
- Ejecutá Maven verify en backend y npm run build en frontend. Verificá el flujo de Compose en CI si no hay Docker local. Documentá el alcance real de las pruebas y mantené docs/DEPLOYMENT.md al día. No guardes credenciales ni datos locales en capturas.
- No empieces otra etapa sin indicación. Ejecutá las comprobaciones afectadas de README.md y actualizá ROADMAP.md y DECISIONS.md al cambiar alcance o arquitectura.
