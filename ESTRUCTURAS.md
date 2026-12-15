# ATLAS LUSC v0.7 · Estructuras en H&E

[Abrir Estructuras](https://pescamill.github.io/atlas-lusc-public/#foto) · [Código](pathology/structure.ts) · [Entrenamiento](pathology/learn.py) · [Resultados celulares](pathology/cells-scores.json) · [Resultados de tejido](pathology/tissue-scores.json)

## Qué muestra el visor

**Foto o captura sin escala.** El visor encuentra puntos de menor brillo y vuelve a buscarlos tras reducir cada lado a la mitad. Marca en verde los que persisten y en blanco los demás. Para comparar recortes de una misma toma, muestra puntos persistentes por 10 000 píxeles de imagen. En campos de hasta 400 000 píxeles repite la medición al quitar un 5 % y un 10 % de cada borde. La iluminación, el aumento, las tramas de impresión y la resolución alteran esta cifra. No identifica células ni permite comparar densidad celular entre personas.

**H&E digital calibrada.** Selecciona la escala únicamente si conoces los micrómetros por píxel del archivo original. Con 0,50 µm/px se usa el recorte directamente. Con 0,25 µm/px se promedian grupos de 2 × 2 píxeles. El aumento nominal por sí solo no garantiza esa escala. En esta modalidad los puntos indican posibles núcleos. Se colorean en verde los posibles linfocitos y en blanco los demás candidatos. La densidad usa todo el rectángulo, incluido el fondo. La puntuación de apoyo es el promedio de los pesos de clase en las hojas del bosque. Se cuentan como débiles las puntuaciones inferiores a 0,60, un umbral descriptivo sin calibración probabilística.

Los bloques de 96 × 96 píxeles de trabajo indican posible epitelio tumoral o estroma. Los bordes incompletos quedan fuera del análisis de bloques. Las clases mixtas y las predicciones de inflamación se agrupan como sin asignar. Solo 49 de los 217 bloques que el modelo marcó como inflamación coincidieron con la anotación en imágenes digitales. Por ello se excluyó esa categoría del mapa y del CSV de imágenes individuales.

**Control de calidad.** Aplican los filtros de [Foto rápida](FOTO.md). El análisis de estructuras acepta campos de al menos 96 píxeles por lado y hasta 1,6 megapíxeles a escala de trabajo. El modo digital exige además detalle ≥ 3 y desviación de brillo ≥ 14 en el recorte de entrada. Se desactiva cuando el visor ha tenido que reducir el archivo por superar 2200 píxeles de lado. Estas reglas heurísticas no garantizan la calidad de una muestra. Revisa cada recorte y la escala. El CSV de estructuras omite la imagen, el nombre del archivo, los metadatos y las coordenadas.

## Cuánto se conserva al degradar las imágenes

Cada fila compara el mismo conjunto de prueba en tres condiciones. F1 es la media armónica de precisión y sensibilidad. Se agruparon las detecciones antes de calcular los cocientes. Las unidades de una misma persona están correlacionadas.

| Objetivo | F1 digital | F1 JPEG | F1 con reducción, desenfoque y JPEG | Precisión digital | Sensibilidad digital |
|---|---:|---:|---:|---:|---:|
| Centros nucleares | 0,526 | 0,524 | 0,515 | 87,8 % | 37,6 % |
| Linfocitos | 0,753 | 0,755 | 0,670 | 85,0 % | 67,5 % |
| Epitelio tumoral | 0,729 | 0,716 | 0,687 | 72,1 % | 73,7 % |
| Estroma | 0,445 | 0,465 | 0,416 | 49,1 % | 40,8 % |
| Inflamación | 0,343 | 0,296 | 0,111 | 22,6 % | 71,0 % |

El modelo celular recuperó 1130 de 1674 linfocitos anotados en los campos digitales y 881 tras degradarlos. Detectó solo 1221 de 3252 núcleos totales en la prueba digital, con un sesgo fuerte hacia linfocitos. **No uses la razón entre ambos recuentos como proporción de linfocitos.** El modelo de tejido señaló 329 bloques de inflamación tras la degradación y acertó en 22. Los dos modelos trabajan en conjuntos diferentes. La clasificación de un centro celular y la de una región de tejido responden a preguntas distintas.

No se evaluaron fotos impresas, la selección automática de campos, los filtros de admisión del visor ni la combinación espacial entre ambos modelos en esta prueba. No se midió la exactitud por paciente ni la generalización a otro hospital. Las cifras corresponden al algoritmo aplicado al conjunto de prueba completo a escala de trabajo. Ningún resultado valida una determinación de PD-L1, una puntuación de infiltración ni una predicción de respuesta. Para investigar respondedores excepcionales todavía se necesitan muestras previas a tratamiento vinculadas con estadio, TPS, tratamiento y seguimiento de respuesta.

## Datos y diseño

- **Células.** [MoNuSAC 2020, Verma y colaboradores](https://monusac-2020.grand-challenge.org/Data/), versión rasterizada de [MedOtter](https://huggingface.co/datasets/MedOtter/MoNuSAC2020) a partir de [RationAI](https://huggingface.co/datasets/RationAI/MoNuSAC). Se seleccionó pulmón, sin restringir a carcinoma escamoso. En esta copia se detectó un identificador común entre entrenamiento y prueba. Se excluyeron sus cuatro imágenes de entrenamiento antes del ajuste. Quedaron 35 campos de 9 personas para entrenamiento y 22 de 7 para prueba. Los campos de 40× se redujeron a la mitad por eje como aproximación a la escala de trabajo. No se verificó la escala física individual de cada escáner.
- **Tejido.** [IGNITE, Spronck y colaboradores](https://doi.org/10.5281/zenodo.17735903). Se tomaron las dos primeras regiones H&E por identificador numérico de cada caso escamoso de entrenamiento, 32 campos de 16 personas. Se usó una por caso de prueba, 14 campos de 14 personas, los mismos de v0.6. Los identificadores de persona son disjuntos entre entrenamiento y prueba de cada modelo. No hay validación externa.
- **Transformaciones.** Cada imagen de trabajo aporta tres versiones en su partición original. Se conserva la original digital, se comprime una copia a JPEG de calidad 45 y se reduce otra a un tercio por lado con filtro de caja, desenfoque gaussiano de radio 0,8 px, JPEG 45 y reescalado bilineal. Se evalúa cada condición por separado.
- **Centros.** El [extractor compartido](pathology/features.ts) busca mínimos de brillo suavizado en un radio de 4 píxeles, con brillo ≤ 202 y contraste local ≥ 12. Para las fotos exige correspondencia única dentro de 5 píxeles tras proyectar la imagen reducida. Para el modelo usa 51 variables de color y contraste en cinco radios. Se omiten candidatos sobre anotaciones ambiguas. Los centros de referencia son centroides de instancia. Se emparejan por distancia creciente hasta 6 píxeles, uno a uno, por separado para todos los núcleos y para linfocitos. Estos recuentos no son la métrica oficial del reto.
- **Bloques.** Se usan 60 variables de color y textura a tres distancias. Se exige al menos 80 % de anotación. La referencia corresponde a la clase que ocupa al menos el 60 % del área conocida, con las clases 2, 4 y 5 separadas y el resto agrupadas. Los bloques sin mayoría suficiente se agrupan en otros.
- **Ajuste.** Dos bosques ExtraTrees de 24 árboles, profundidad máxima 9, mínimo 5 ejemplos por hoja, mitad de las variables por división, semilla 17. Solo tejido usa ponderación equilibrada. Se evaluaron los árboles exportados con umbrales redondeados a seis decimales y pesos a cinco. La aplicación contiene los parámetros y los resúmenes. Funciona sin enviar imágenes a un servidor.

## Reproducción

Desde la raíz con Python 3.12 en un entorno separado, Node ≥ 22.18 y curl, ejecuta

```sh
python3 -m pip install -r pathology/requirements-models.txt
python3 pathology/fields.py --download
mkdir -p .local/cells
for split in train test
do
  curl --fail --location "https://huggingface.co/datasets/MedOtter/MoNuSAC2020/resolve/097b60ee25ed0c0dd891399dc7cf7fae8748285f/data/${split}-00000-of-00001.parquet" -o ".local/cells/${split}.parquet"
done
python3 pathology/learn.py
node --test tests/structure.test.mjs
```

El entrenamiento verifica SHA-256 de los dos archivos de MoNuSAC y la descarga de IGNITE comprueba el CRC de cada región. Los datos originales se conservan en `.local/`, excluido de Git. La aplicación publicada ya incluye los modelos. No se requiere descargar datos para usarla.

El código original del módulo se distribuye bajo [MIT](pathology/LICENSE). Los parámetros y resúmenes derivados de ambos conjuntos se publican con atribución bajo [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), para uso no comercial y con la misma licencia al compartir adaptaciones. La versión 0.7 no redistribuyó imágenes. La [hoja pública de v0.8](PAPEL.md) incorpora nueve recortes de MoNuSAC y sus anotaciones sin identificadores.
