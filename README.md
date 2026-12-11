# Peligro por inundación en Saltillo, Ramos Arizpe y Arteaga

Mapa interactivo del peligro por inundación con tormentas de 6 horas de 10, 50 y 100 años de periodo de retorno, a partir de un modelo hidráulico 2D de lluvia sobre el terreno LiDAR de INEGI.

Estudio elaborado por **CEDIL** (Centro de Estudios y Divulgación para la Libertad A.C.) a solicitud de **El Coahuilense**.

## Contenido

- `index.html`, `css/`, `js/`: sitio estático (MapLibre GL, sin servidor).
- `data/`: capas del mapa (`capas.json`, códigos postales, manchas urbanas, municipios y hondonadas cerradas en GeoJSON).
- `img/`: capas de peligro en PNG para el mapa web y logotipos.
- `descargas/`: tabla por código postal (CSV), rásters GeoTIFF y diccionario de datos (`LEEME.md`).
- `mapas/`: mapa en alta resolución.
- `vendor/`: MapLibre GL JS.

## Publicar con GitHub Pages

Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)`.

## Método y limitaciones

Se describen en la sección "Cómo se hizo" del sitio y en `descargas/LEEME.md`.

Datos: INEGI (LiDAR terreno 5 m, Marco Geoestadístico), Servicio Meteorológico Nacional (CONAGUA), SEPOMEX y Correos de México. Mapa base: OpenFreeMap, datos de © OpenStreetMap.
