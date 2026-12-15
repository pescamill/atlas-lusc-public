# Foto rápida · ATLAS LUSC v0.6

[Abrir Foto rápida](https://pescamill.github.io/atlas-lusc-public/#foto) · [Algoritmo](pathology/photo.ts) · [Interfaz](src/photo.ts) · [Resultados agregados](pathology/photo-check.json)

En v0.7, la vista predeterminada muestra [Estructuras](ESTRUCTURAS.md). Elige **Zonas oscuras** o **Violeta** para reproducir las lecturas de color descritas aquí.

**¿Qué se conserva en una foto de baja calidad?** En 14 campos públicos, el sector con mayor concentración de tonos oscuros se conservó en los 14 al comprimirlos a JPEG y en 8 al combinar reducción, desenfoque y compresión. Incluso con la imagen original, ese sector coincidió con el máximo de inflamación anotada en solo 2 de 6 campos evaluables. Estas observaciones sirven para revisar el encuadre y el color de la foto.

## Cómo leer una foto

1. Recorta nombres, códigos y datos clínicos antes de abrir el archivo. Elige un PNG, JPEG o WebP de hasta 20 MB o prueba el ejemplo sintético. La aplicación procesa la imagen dentro de la pestaña. El lado más largo se reduce a 2200 píxeles si lo supera.
2. Revisa **Original**. El detector propone hasta cuatro campos mediante regiones conectadas de color y busca separadores verticales oscuros en paneles anchos. También puede seleccionar papel, texto u otros objetos de color similar. En **Ajustar recortes** se ve el documento completo. Arrastra sobre la imagen o introduce las coordenadas para corregir, añadir o quitar campos.
3. En **Zonas oscuras**, el recuadro verde señala el sector con la mayor proporción de tonos oscuros. Cambiar el encuadre mueve los límites de los sectores. El control repite el cálculo quitando el 5 % y el 10 % de cada borde del original por separado. Comprueba si el resultado cambia. Una coincidencia indica que se conserva la posición relativa en la cuadrícula.
4. En **Violeta**, el amarillo identifica los píxeles que cumplen el filtro principal. Revisa los resultados con umbrales alternativos. Si se superponen los intervalos de A y B, la comparación es sensible a la definición de violeta. Aun si se separan, un cambio de iluminación podría alterar el resultado.
5. **CSV** guarda dimensiones, mediciones, sectores y advertencias. Omite imagen, metadatos, coordenadas y nombre de archivo. Protégelo como cualquier resultado de investigación. **Cerrar foto** descarta la imagen y las mediciones de la vista. El módulo no las añade al cuaderno ni a la URL.

## Método de color

Todos los límites son heurísticos. El algoritmo trabaja en RGB de 8 bits. Los píxeles de color compatible cumplen `R ≥ 55`, `B ≥ 45`, `R − G ≥ 9`, `B − G ≥ 3` y `G < 235`. El denominador de las fracciones es el número de píxeles compatibles. Se calculan el brillo `L = (R + 2G + B) / 4` y el contraste de color `V = B − (0,8R + 0,2G)`.

- El campo queda sin estimación si algún lado mide menos de 64 píxeles, la cobertura es inferior al 35 %, la desviación estándar de L es menor que 9 o la diferencia absoluta media de G respecto de los vecinos superior e izquierdo es inferior a 1,2. El ruido puede pasar estos controles.
- En la cuadrícula de 3 × 3, se toma el 20 % de menor brillo del campo completo, con brillo redondeado hacia abajo y peso proporcional en los empates del corte. Cada sector informa la fracción de sus píxeles compatibles que pertenece a ese grupo. Se omiten sectores con cobertura inferior al 35 %. Para marcar un máximo se necesitan al menos cinco sectores utilizables, un máximo único y una distancia de cinco puntos porcentuales o más entre extremos.
- La fracción violeta oscura usa `V ≥ 0` y `L < 155`. La regla estricta usa `V ≥ 6` y `L < 145`. La flexible usa `V ≥ −6` y `L < 165`. El intervalo muestra sensibilidad al filtro. Carece de interpretación probabilística.

## Prueba con imágenes públicas

Se eligió el campo H&E de menor identificador de región por persona entre los casos escamosos del conjunto de prueba de [IGNITE, Spronck y colaboradores](https://doi.org/10.5281/zenodo.17735903). Se analizaron los 14 campos completos con el mismo algoritmo. Cada intervención se compara con el PNG original. Las columnas de cambio expresan diferencias absolutas en puntos porcentuales de la fracción violeta.

| Intervención | Mismo sector oscuro | Cambio mediano | Cambio máximo | Coincidencia con máximo de inflamación |
| --- | ---: | ---: | ---: | ---: |
| Original | Referencia | — | — | 2/6 |
| JPEG con calidad 0,45 | 14/14 | 1,31 | 2,45 | 2/6 |
| Cada lado a un tercio y JPEG | 10/14 | 7,75 | 13,02 | 2/5 |
| Reducción, desenfoque de 1,5 px y JPEG | 8/14 | 9,57 | 23,82 | 3/6 |
| Original con R + 8 y B − 8 | 13/14 | 19,10 | 34,49 | 2/6 |

La última columna compara el máximo oscuro con el sector que tiene la mayor proporción de tejido anotado como inflamación (etiqueta 5 entre etiquetas ≥ 2). Se exigen al menos cinco sectores con ≥ 35 % de tejido anotado, un máximo de inflamación positivo y único y un sector oscuro con suficiente tejido anotado. Seis campos cumplieron los criterios en el original. En la reducción con JPEG, un máximo oscuro cayó fuera de los sectores evaluables. Los cocientes son descriptivos y no miden exactitud diagnóstica. Una muestra tan pequeña tampoco permite concluir que el desenfoque mejore la detección.

Los ensayos controlan transformaciones digitales. Quedan por estudiar fotos emparejadas con el original tras imprimir, fotografiar con distintas luces y variar la perspectiva. El detector de recortes se prueba por separado con ejemplos sintéticos. La literatura sobre [control de calidad en patología digital](https://pubmed.ncbi.nlm.nih.gov/30990737/) describe problemas de enfoque, tono y contraste. Los límites usados aquí son propios de ATLAS.

**Límite para la investigación clínica.** El mapa no cuantifica linfocitos, necrosis, células tumorales ni respuesta al tratamiento. Para medir PD-L1 se requiere [inmunohistoquímica validada según CAP](https://www.cap.org/wp-content/uploads/documents/pdl1_summary_recommendations.pdf?download=true). IGNITE no aporta la combinación de TPS clínico, estadio, tratamiento y duración de respuesta que requiere la pregunta sobre respondedores excepcionales. Estos resultados no se incorporan a la [comparación clínica de cohortes](PATOLOGIA.md).

## Reproducción

Con Node ≥ 22.18, Chrome, Python con NumPy y Pillow, y curl, desde la raíz del repositorio ejecuta

```sh
npm ci
python3 pathology/tiles.py --download
node pathology/photo-check.mjs
node --test tests/photo.test.mjs
```

El primer script usa el catálogo y archivos de anotaciones de [la auditoría](pathology/ignite.py) y descarga rangos del ZIP de imágenes, con verificación CRC. El segundo procesa los campos en Chrome sin red y compara las cuadrículas con las [anotaciones](pathology/sectors.py). El resumen de referencia se obtuvo con Chrome 159.0.8154.59. El escalado y el codificador JPEG pueden variar entre versiones. Las imágenes quedan en `.local/`, fuera del repositorio.

El código original del módulo se distribuye bajo [MIT](pathology/LICENSE). El resumen agregado transformado de IGNITE conserva la licencia [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). No se redistribuyen microfotografías ni registros individuales.
