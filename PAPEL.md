# ATLAS LUSC v0.8 · Del microscopio al papel

[Abrir la prueba](https://pescamill.github.io/atlas-lusc-public/#papel) · [Algoritmo](pathology/paper.ts) · [Pruebas](tests/paper.test.mjs) · [Detector de v0.7](ESTRUCTURAS.md)

**Estado de la evidencia.** Se compararon las anotaciones digitales con las detecciones del mismo modelo en dos simulaciones. No se han incorporado pares físicos de original y fotografía del papel a estos resultados. La hoja 08-A permite hacer esa medición en un navegador. El visor no recopila las fotos ni sincroniza los resultados.

## Cómo realizar la prueba física

1. Elige **Imprimir hoja**. Imprime una copia a color. Anota aparte tipo de papel, impresora, escala y modo de impresión. Evita marcas sobre los campos.
2. Con la hoja plana, toma una fotografía vertical, bien enfocada y con luz uniforme. Incluye los cuatro cuadrados negros, los nueve campos y las dos escalas de grises. Procura que el papel ocupe el encuadre sin incluir documentos personales.
3. Abre **Foto de mi hoja** y elige la imagen PNG, JPEG o WebP de hasta 20 MB. Si fallan las marcas automáticas, usa **Marcar de nuevo** y señala los cuatro centros negros en sentido horario a partir del superior izquierdo. Si persiste la discrepancia, conserva constancia del intento fallido y repite la toma.
4. Compara los tres paneles. Elige un campo y alterna las marcas para inspeccionar las coincidencias. Cambia entre linfocitos y todos los núcleos. Descarga un CSV por objetivo antes de cerrar la foto. Cada archivo incluye los nueve campos y el total por condición, sin imagen, metadatos, nombres ni coordenadas.
5. Para evaluar repetibilidad, captura tres veces la misma hoja sin seleccionar la mejor toma. Conserva un registro de las condiciones y los fallos de alineación. Cambia solo una condición a la vez. Las fotos repetidas no añaden personas independientes. El visor no puede verificar si un archivo local proviene de papel, una pantalla o un render digital.

## Resultados de la simulación

Nueve campos de pulmón de siete personas contienen 462 centros anotados, entre ellos 365 linfocitos. El modelo se mantuvo fijo. Las columnas siguientes corresponden a linfocitos y se agrupan antes de calcular las tasas.

| Condición | Aciertos | Detecciones sin pareja | Aciertos originales conservados | Precisión | Sensibilidad | Control desplazado |
|---|---:|---:|---:|---:|---:|---:|
| Digital | 202 | 26 | 202/202 | 88,6 % | 55,3 % | 83,3 |
| Suave, alineada | 282 | 99 | 193/202 | 74,0 % | 77,3 % | 121,3 |
| Suave, ajustada | 223 | 21 | 183/202 | 91,4 % | 61,1 % | 90,5 |
| Intensa, alineada | 305 | 178 | 192/202 | 63,1 % | 83,6 % | 135,7 |
| Intensa, ajustada | 239 | 15 | 173/202 | 94,1 % | 65,5 % | 98,0 |

En la simulación intensa, el ajuste de grises redujo las detecciones sin pareja de 178 a 15. También dejó de encontrar parte de los aciertos previos. Entre las 239 coincidencias posteriores al ajuste, 173 corresponden a centros que ya se detectaban en el original. Las otras 66 corresponden a anotaciones que el detector había omitido. Una mayor cantidad de coincidencias por sí sola no demuestra que se haya recuperado detalle celular. La densidad de los campos permite coincidencias incluso con las posiciones desplazadas.

## Método y límites

- La [selección reproducible](pathology/paper.py) usa únicamente los 22 campos pulmonares de prueba de MoNuSAC utilizados en v0.7. Entre los que admiten un recorte central de 150 × 150 píxeles de trabajo se toma uno por persona según el mayor número de núcleos anotados en el campo fuente. Se añaden los dos restantes de mayor recuento. Esto favorece regiones densas. No es una muestra representativa ni una validación externa. No se exigió histología escamosa, estadio metastásico ni TPS negativo.
- La hoja digital de 600 × 600 píxeles contiene nueve recortes en orden de lectura. Los cuadrados negros determinan la transformación de perspectiva. Se muestrea con interpolación bilineal. La correlación de brillo con el original debe alcanzar 0,48 en cada campo. El ajuste estima una recta por canal con los diez parches grises impresos. Se rechazan geometrías inválidas, ajustes degenerados y ganancias fuera de 0,45 a 3. Estos filtros son heurísticos. Las anotaciones celulares no intervienen en la corrección.
- Las simulaciones aplican la misma perspectiva, una trama sinusoidal, un cambio de color, un gradiente de iluminación y suavizado separable de 3 o 7 píxeles. La simulación intensa duplica la amplitud de los cambios de color, trama e iluminación. Los parámetros no se ajustaron a un teléfono o impresora específicos. Las simulaciones pasan por el mismo registro que una foto de la hoja.
- Se aplica el detector celular de v0.7 sobre la cuadrícula conocida. Se ignoran predicciones en zonas ambiguas de la anotación. Para cada objetivo, se asignan detecciones a centros por distancia creciente, a un máximo de 6 píxeles y sin reutilizarlos. Se considera conservado un acierto si el mismo centro anotado tiene pareja en ambas versiones. F1 es dos veces los aciertos divididos por la suma de detecciones y anotaciones.
- El control traslada las detecciones ya filtradas dentro de su campo con retorno circular y vuelve a emparejarlas. Se promedian las 16 combinaciones de 30, 60, 90 y 120 píxeles por eje. Es una comprobación espacial descriptiva. No equivale a un valor p ni a una tasa clínica de falsos positivos.
- Los recortes no representan la extensión de una biopsia. El desempeño de esta hoja no se transfiere a una foto de un informe desconocido. No se puede derivar un TPS de PD-L1, una medida de infiltración tumoral o una predicción de respuesta de estos resultados.

## Reproducción y licencias

Con Node ≥ 22.18, `node --test tests/paper.test.mjs` verifica el retorno digital, los controles negativos, las dos simulaciones y el emparejamiento. Para regenerar la referencia, prepara los paquetes de Python y el archivo de prueba de MoNuSAC siguiendo [la guía de v0.7](ESTRUCTURAS.md) y ejecuta `python3 pathology/paper.py`. El SHA-256 se verifica antes de la extracción.

Los nueve recortes RGB, las máscaras de exclusión y los centroides transformados se distribuyen en [la referencia de la hoja](pathology/paper-reference.json) bajo [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Proceden de [MoNuSAC 2020, Verma y colaboradores](https://monusac-2020.grand-challenge.org/Data/), imágenes TCGA y representación de [MedOtter](https://huggingface.co/datasets/MedOtter/MoNuSAC2020) a partir de [RationAI](https://huggingface.co/datasets/RationAI/MoNuSAC). Se omiten los identificadores del conjunto. El código original del módulo se distribuye bajo [MIT](pathology/LICENSE).
