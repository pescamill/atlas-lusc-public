# Patología computacional y respuesta excepcional

ATLAS LUSC v0.5 · 14 de diciembre de 2026 · [Abrir el módulo](https://pescamill.github.io/atlas-lusc-public/#patologia) · [Código](pathology/) · [Resultados agregados](pathology/summary.json)

Los [modelos experimentales de v0.7](ESTRUCTURAS.md) se evalúan por separado de las máscaras publicadas por IGNITE.

Para fotos de informes o capturas sin escala, consulta [Foto rápida de v0.6 y su comparación con anotaciones públicas](FOTO.md). Los colores de una foto no se utilizan como etiquetas en los análisis espaciales.

**La selección de la región puede cambiar mucho la medición.** A 50 µm del tumor, la mediana del rango entre regiones de la misma persona fue de 5,77 puntos porcentuales en 26 personas. Recomendamos revisar varias regiones con criterios de muestreo predefinidos. Todavía se desconoce si esta medida se asocia con la duración de la respuesta al tratamiento.

## Pregunta clínica

En personas con carcinoma pulmonar escamoso en estadio IV al diagnóstico, TPS de PD-L1 medido < 1 % y primera línea con pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel, ¿difiere la inflamación basal entre quienes mantuvieron una respuesta confirmada más de 24 meses y quienes presentaron progresión o muerte antes o al cumplir ese plazo?

### Qué dicen los datos clínicos

- En [KEYNOTE-407, tabla A2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#tblA2), 64 de 95 personas con TPS < 1 % respondieron en el brazo con pembrolizumab. Al menos seis respuestas duraron cuatro años. Las tablas públicas no permiten enlazar esos casos con imágenes basales, separar la histología mixta o distinguir estadio IV inicial de recaída. La proporción de respuesta mantenida a 24 meses en el grupo exacto sigue sin estimarse.
- En [Park y cols., figura 4](https://ascopubs.org/doi/full/10.1200/JCO.21.02010) los porcentajes de respuesta publicados para TPS < 1 % permiten reconstruir **1/33** en el grupo inflamado y **4/71** en el no inflamado. Son los únicos recuentos enteros compatibles con 3,0 % y 5,6 % redondeados a una décima. El recálculo con la [prueba exacta de Fisher](pathology/check.py) da p bilateral de 1,00 y una razón de momios condicional de 0,53 (IC exacto del 95 % de 0,01 a 5,61). Con cinco respuestas totales hay gran incertidumbre. No se puede concluir equivalencia. La población mezcla histologías y el estudio usa otro clasificador. El desenlace es respuesta, sin identificar la duración de esas cinco respuestas.
- [Rakaee y cols.](https://jamanetwork.com/journals/jamaoncology/fullarticle/2798850) estudiaron densidad de linfocitos en inmunoterapia sin quimioterapia. [El análisis de múltiples tumores de JITC](https://jitc.bmj.com/content/12/2/e008339) encontró una asociación entre fenotipo inflamado y supervivencia libre de progresión en el subgrupo negativo. Estos resultados motivan estudiar el microambiente, pero no validan nuestra medida.
- [SUNY Upstate](https://pmc.ncbi.nlm.nih.gov/articles/PMC12478338/) describe 652 personas, 292 con inmunoterapia y 230 con información de respuesta. Su definición de beneficio puede incluir enfermedad estable y toma como origen el inicio del tratamiento. Se necesita comprobar si existen imágenes previas al tratamiento y fechas radiológicas reconstruibles para el subgrupo escamoso. No se ha obtenido acceso.
- [IGNITE](https://doi.org/10.5281/zenodo.17735903) proporciona imágenes, anotaciones y predicciones. De las 30 personas con regiones H&E escamosas, cuatro también figuran en la tarea de detección de células positivas para PD-L1. Las regiones son diferentes. El archivo de metadatos carece de TPS clínico, línea, esquema y seguimiento de respuesta. El órgano de la muestra no define por sí solo el estadio al diagnóstico. **No se asignaron etiquetas de respuesta ni de negatividad de PD-L1 a estos casos.**

Los resultados de las distintas fuentes se mantienen separados. No se intentó vincular personas entre estudios.

## Experimento espacial en IGNITE

Se verificaron las sumas MD5 de los cuatro archivos usados contra la versión fijada de Zenodo. Entre 408 regiones H&E de 82 personas, seleccionamos las 152 regiones de 30 personas clasificadas exactamente como `squamous_cell_carcinoma`. Se excluyó la histología adenoescamosa. Se analizaron las máscaras de referencia, sin contexto añadido. Para cada región se verificó que el tamaño y el área física correspondieran a una escala de 0,5 µm por píxel. Las regiones son selecciones de tejido y no representan necesariamente la lámina completa.

**Medida exploratoria.** Para cada píxel de estroma (4) o de inflamación (5), se calcula la distancia euclidiana entre centros de píxeles hasta el epitelio tumoral (2) más próximo dentro de la región. Se suman las áreas de la misma persona antes de dividir. A cada distancia máxima r, la medida es

`100 × área de inflamación a distancia ≤ r / área de estroma e inflamación a distancia ≤ r`.

Las regiones sin tumor o sin superficie válida dentro del radio no aportan área. Un denominador nulo deja el caso sin medida. A 50 µm contribuyeron 90 regiones de 28 personas. Se midió distancia geométrica sin modelar barreras del tejido ni extrapolar fuera de la imagen. Un píxel de inflamación no equivale a un linfocito individual.

| Distancia acumulada | Personas evaluables | Mediana | Percentiles 25–75 |
|---|---:|---:|---:|
| ≤ 25 µm | 28 | 1,19 % | 0–8,47 % |
| ≤ 50 µm | 28 | 3,16 % | 0–11,82 % |
| ≤ 100 µm | 28 | 5,29 % | 0–14,53 % |

Se eligieron estas tres distancias para estudiar la sensibilidad de la medición. Los radios están anidados. No son puntos de corte clínicos. En las 26 personas con al menos dos regiones evaluables a 50 µm, el rango individual máximo menos mínimo tuvo mediana 5,77 y percentiles 25–75 de 0 a 31,11 puntos porcentuales. El rango depende también del número y del tamaño de las regiones. La distribución describe esta muestra de conveniencia, no la prevalencia de un fenotipo en pacientes metastásicos.

### Verificación técnica

Se contrastaron las predicciones de segmentación **publicadas por IGNITE** con sus referencias en las 58 regiones de prueba escamosas de 14 personas. Se usaron los pares con contexto en la misma cuadrícula y se excluyeron los píxeles sin anotación de referencia. El índice Dice es dos veces el área de intersección dividida entre la suma de áreas.

| Compartimento | Dice agrupado por píxeles | Mediana por persona | Personas con denominador positivo |
|---|---:|---:|---:|
| Epitelio tumoral | 0,918 | 0,917 | 14 |
| Estroma | 0,849 | 0,777 | 14 |
| Inflamación | 0,666 | 0,491 | 11 |
| Necrosis | 0,878 | 0,690 | 13 |

En los 14 casos con ambas mediciones, la diferencia absoluta mediana entre el porcentaje espacial de la predicción y el de referencia a 50 µm fue de **1,84 puntos porcentuales** (percentiles 25–75 de 0,35 a 9,68). Conviene revisar manualmente las regiones inflamatorias antes de unirlas al seguimiento. El Dice agrupado da mayor influencia a regiones grandes. Estos valores evalúan predicciones de terceros y no son una validación de eficacia clínica de ATLAS.

Un segundo cálculo con SciPy confirmó exactamente los numeradores y denominadores en las 152 regiones a las tres distancias. También se verificó la lectura en navegador sobre un par real de H&E y máscara. Las pruebas de cruce clínico usan datos ficticios.

## Archivos

El [laboratorio web](https://pescamill.github.io/atlas-lusc-public/#patologia) procesa los archivos en memoria. No hay cuentas, envío de imágenes ni almacenamiento de casos en el cuaderno. Usa exclusivamente archivos anonimizados y autorizados. Revisa los resultados de grupos pequeños antes de compartirlos.

1. **Medir una región.** Introduce la escala en µm/píxel del recorte actual. Abre un PNG H&E y traza polígonos, o importa una máscara gris de 8 bits. En ambos casos puedes corregir áreas con polígonos y deshacerlos. Se emplea la regla par-impar en centros de píxel. La última clase aplicada prevalece. Los recortes pueden tener hasta 10 megapíxeles, 8192 por lado y 32 MiB. La escala es isotrópica. El módulo no abre directamente láminas gigapíxel SVS ni infiere automáticamente un fenotipo inmunitario.
2. **Etiquetas.** El PNG de máscara conserva valores enteros de 0 a 16 según IGNITE. Para área total anotada se excluyen 0 y 1. El editor permite pintar 2, 4, 5, 8 o borrar con 0. La superposición exige el mismo tamaño. Verifica también recorte, orientación y registro anatómico. Se exporta una máscara de un canal sin la imagen original ni sus metadatos. Conserva la escala por separado.
3. **Linfocitos opcionales.** El CSV `x,y` contiene coordenadas enteras de centros ya revisados, una pareja por fila, origen cero arriba a la izquierda. Se divide el recuento en las etiquetas 2 y 4 por sus respectivas áreas en mm². Los centros de otras clases se indican aparte. No se estima densidad de linfocitos a partir del porcentaje de superficie inflamatoria.
4. **Cruzar con respuesta.** Usa la plantilla clínica de la aplicación, una fila por persona con histología escamosa. Para una persona con clave anónima 7, llama a sus máscaras `7_1.png`, `7_2.png` y así sucesivamente. Acepta hasta 300 regiones basales no superpuestas, con la misma escala. Rechaza nombres de región repetidos, archivos idénticos y claves sin fila clínica. La aplicación no puede detectar todo solapamiento espacial ni confirmar la procedencia.

| Columna | Valores |
|---|---|
| row_id | Entero positivo único, sin identificadores clínicos |
| stage | IV al diagnóstico o I-III |
| tps_pct | TPS basal de 0 a 100, vacío si se desconoce |
| line | Línea de tratamiento como entero positivo |
| regimen | 407 solo para el triplete documentado. Otras opciones son pembro, nivo, nivo-ipi y other |
| smoking | never, former o current |
| response | CR o PR confirmada, SD, PD o NE |
| dor_months | Meses desde la primera evidencia de respuesta luego confirmada hasta progresión, muerte o última evaluación adecuada |
| dor_event | 1 para progresión o muerte, 0 para censura. Se exige junto con la duración |
| tmb_available | 1 con dato de TMB, 0 sin dato, vacío si se desconoce |

**Análisis vinculado.** El programa aplica los criterios de la pregunta y separa a quienes superaron 24 meses observados de quienes tuvieron un evento a los 24 meses o antes. Mantiene aparte la censura hasta el mes 24 y las respuestas sin duración. Después registra los casos sin imagen y sin superficie evaluable. Muestra las medianas por grupo y los recuentos. No estima probabilidad de respuesta, supervivencia ni beneficio causal. Un análisis formal debe incluir los tiempos censurados, estudiar sesgo de seguimiento y evaluar sensibilidad al sitio y tipo de biopsia, escala, algoritmo y selección de regiones.

## Próximo paso para la investigación

Solicitar primero un recuento de respondedores con **imágenes H&E basales disponibles y vinculables** en KEYNOTE-407 o, por separado, en [CANOPY-1](https://clinicaltrials.gov/study/NCT03631199?tab=results). Confirmar las condiciones de acceso a imágenes independientemente de los datos del ensayo. Si resulta viable, fijar antes del análisis el muestreo y la distancia primaria, revisar máscaras sin conocer la duración, cuantificar faltantes y estimar la curva de duración desde la primera respuesta confirmada. Con pocos eventos, limitar el trabajo a descripción con incertidumbre. No se ha enviado ninguna solicitud.

## Reproducción y licencias

El código original del módulo en [pathology](pathology/) y [la interfaz](src/pathology.ts) se distribuye bajo [MIT](pathology/LICENSE). Las imágenes, anotaciones y predicciones de Spronck y colaboradores pertenecen al [IGNITE data toolkit](https://doi.org/10.5281/zenodo.17735903), con licencia [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). En esta versión se distribuyen resúmenes agregados transformados bajo esa licencia, sin imágenes ni filas de personas. La licencia del código no cambia la de los datos. No se utilizan pesos ni software de Lunit.

Desde la raíz del repositorio, con Node.js 22.18 o posterior, Python 3.12 y curl, los comandos siguientes descargan unos 39 MB de máscaras, predicciones y metadatos, verifican las sumas publicadas y reproducen el análisis. No requieren descargar el archivo completo de imágenes.

```sh
mkdir -p .local
python3 -m venv .venv
.venv/bin/python -m pip install -r pathology/requirements.txt
.venv/bin/python pathology/ignite.py --download > .local/ignite-result.json
diff -u pathology/summary.json .local/ignite-result.json
.venv/bin/python pathology/check.py
node --test tests/pathology.test.mjs
```

Consulta [la guía de desarrollo](DESARROLLO.md) para compilar el sitio completo y ejecutar las pruebas de Chrome.
