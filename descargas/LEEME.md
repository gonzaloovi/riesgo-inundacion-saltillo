# Peligro por inundación en Saltillo, Ramos Arizpe y Arteaga

Estudio elaborado por CEDIL a solicitud de El Coahuilense. Modelo hidráulico 2D de lluvia sobre el terreno con tormentas de 6 horas de 10, 50 y 100 años de periodo de retorno (58, 84 y 95 mm).

## peligro_por_codigo_postal.csv

Una fila por código postal de Saltillo, Ramos Arizpe y Arteaga que cae, al menos en parte, dentro del área modelada.

| Columna | Qué contiene |
|---|---|
| cp | Código postal (texto de 5 dígitos). |
| municipio_sepomex | Municipio según el Catálogo Nacional de Códigos Postales. |
| zona | Urbano o rural, según el catálogo. |
| asentamientos | Colonias y asentamientos del código postal, separados por punto y coma. |
| area_ha | Superficie del polígono del código postal (SEPOMEX), en hectáreas. |
| ha_modelado | Superficie del código postal dentro del área modelada, en hectáreas. |
| pct_modelado | Porcentaje del código postal dentro del área modelada. Si es menor de 95, los porcentajes que siguen solo valen para la parte modelada. |
| inund_10, inund_50, inund_100 | Porcentaje de la superficie modelada con 15 cm de agua o más en algún momento de la tormenta de 10, 50 o 100 años. No incluye las hondonadas cerradas. |
| alto_10, alto_50, alto_100 | Porcentaje de la superficie modelada en peligro alto o muy alto (clases H4 a H6 de AIDR 2017). No incluye las hondonadas cerradas. |
| alto_ha_10, alto_ha_50, alto_ha_100 | Las mismas superficies en hectáreas. |
| hondonada_ha | Hectáreas del código postal en hondonadas cerradas que se llenan con la tormenta de 100 años. Se reportan aparte porque no sabemos si hoy drenan. |
| ranking | 1 si el código postal es urbano y tiene al menos 20 ha modeladas (entra en el ranking del sitio); 0 si no. |
| lon, lat | Punto de referencia dentro del polígono (WGS84). |

## Rásters (GeoTIFF, celdas de 20 m, EPSG:4487, UTM zona 14N ITRF92)

- `peligro_TR10_20m.tif`, `peligro_TR50_20m.tif`, `peligro_TR100_20m.tif`: nivel de peligro máximo durante la tormenta. 0 = sin agua relevante (menos de 15 cm), 1 = bajo (H1), 2 = medio (H2–H3), 3 = alto (H4), 4 = muy alto (H5–H6).
- `profundidad_max_TR100_20m.tif`: profundidad máxima del agua, en metros. −1 fuera del área modelada.
- `velocidad_max_TR100_20m.tif`: velocidad máxima del agua, en m/s, calculada solo donde hubo más de 5 cm de agua y limitada a 6 m/s. −1 fuera del área modelada.

## hondonadas_cerradas.geojson

Hondonadas cerradas de más de 1.5 m de profundidad en el terreno de 2009 (ya corregido) que se llenan de agua con la tormenta de 100 años. Pueden ser hondonadas reales, rellenos posteriores a 2009 o zonas con drenaje que el terreno no muestra.

## Advertencias

- El modelo no incluye drenaje pluvial, puentes, alcantarillas ni edificios.
- En los arroyos grandes las profundidades están sobreestimadas: la lluvia de una estación se aplicó a toda la cuenca sin reducción por área, y las celdas de 20 m angostan los cauces.
- El terreno es el LiDAR de INEGI de 2009. Se le abrieron pasos de agua en terraplenes, se conectaron por un lado los cauces que avanzaban en diagonal y se eliminó un escalón de unos 7 m entre bloques del LiDAR en la latitud 25.4986°.
- Es un mapa de peligro, no de riesgo: no cruza el agua con población ni viviendas.
- Un código postal agrupa varias colonias; su porcentaje es un promedio.

Fuentes: LiDAR terreno 5 m y Marco Geoestadístico (INEGI); lluvia diaria del Servicio Meteorológico Nacional (CONAGUA), estaciones Saltillo DGE, Saltillo Observatorio, Ramos Arizpe y Arteaga; polígonos de códigos postales (SEPOMEX, datos.gob.mx); Catálogo Nacional de Códigos Postales (Correos de México).
