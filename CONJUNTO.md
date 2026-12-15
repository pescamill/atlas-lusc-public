# ATLAS LUSC v1.1 · Neoantígenos clonales y actividad inmune

14 de diciembre de 2026 · [Abrir la comparación](https://pescamill.github.io/atlas-lusc-public/#conjunto) · [Resultados agregados](molecular/joint.json) · [Hipótesis de origen](MOLECULAR.md)

**No pudimos validar la hipótesis en una cohorte externa de respondedores excepcionales con LUSC metastásico y PD-L1 negativo.** Dos estudios aportaron archivos para reconstruir la cobertura individual y otros dos aportaron resultados publicados. Ninguno permitió contrastar las dos medidas basales con la duración de respuesta en el subgrupo definido. No se combinaron participantes entre estudios. El análisis exploratorio más próximo con datos individuales utilizó neoantígenos sin información de clonalidad y respuesta objetiva en LUSC de cualquier nivel de PD-L1.

## Pregunta y separación de las fuentes

El análisis principal del [proyecto](INVESTIGACION.md) requiere histología escamosa, estadio IV inicial, TPS basal medido < 1 %, primera línea con pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel, respuesta completa o parcial confirmada y dos mediciones basales en la misma persona. Comparamos duración **superior a 24 meses** desde la primera evidencia de respuesta luego confirmada con progresión o muerte hasta el mes 24 inclusive. Una censura hasta ese mes deja la clasificación abierta. Se distinguen los tiempos ausentes. La SLP, la supervivencia global y la mejor respuesta por sí solas no determinan la duración.

Las cuatro fuentes externas se eligieron por disponer de mediciones moleculares y respuesta, o por estudiar el componente inmunitario en enfermedad escamosa avanzada. Es una búsqueda dirigida, sin pretensión de exhaustividad. Se revisaron estudios de inmunoterapia en pulmón con términos sobre carga clonal, expresión de ARN, PD-L1 negativo, quimioterapia y respuesta excepcional, además de sus suplementos y registros. No se verificó la ausencia de pacientes compartidos con SU2C-MARK o entre publicaciones. SU2C-MARK se conserva solo como referencia de descubrimiento. Dentro de cada estudio, las selecciones se solapan.

| Serie | Fuente clínica | Ambas mediciones | Ambas y RECIST | LUSC con ambas | LUSC negativo con ambas |
|---|---:|---:|---:|---:|---:|
| Moscú | 61 | 51 | 47 | 21 de 27 | 2 de 3 por etiqueta |
| CheckMate 153 | 64 | 13 | 11 | 0 de 3 | Sin TPS en la tabla |
| SU2C-MARK, referencia | 393 | 66 | 66 | 11 de 77 | 1 de 10 por TPS |

«Ambas» significa una medida de neoantígenos y una medida de actividad citotóxica, definidas por separado a continuación. Solo la última serie aporta carga clonal completa según la definición de v1.0. Los denominadores corresponden a los archivos revisados. No indican cuántos participantes del ensayo completo tenían material almacenado.

### Moscú · Respuesta objetiva y mediciones alternativas

[Poddubskaya y cols.](https://doi.org/10.3389/fimmu.2024.1493877) · [Tablas 1 y 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC11669362/#supplementary-material1) · [GSE274975](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274975).

La serie original tiene 61 personas con muestras previas a inmunoterapia. No sumamos los casos de validación del artículo. Enlazamos el código numérico LuC de cada biblioteca con Sample_ID, normalizando mayúsculas, guiones y sufijos de laboratorio. Las 61 claves son únicas y coinciden uno a uno. El enlace por convención de nombre no verifica por sí mismo la identidad del tejido. La tabla 2 aporta 51 valores de Neoantigens, sin fracción clonal. El archivo almacena estos valores como texto. El análisis los convierte a números antes de calcular los rangos. La etiqueta de PD-L1 no permite auditar un TPS numérico. No deducimos estadio inicial del lugar de la biopsia.

Para aproximar actividad citolítica usamos la media geométrica de [GZMA](https://www.ncbi.nlm.nih.gov/gene/3001) y [PRF1](https://www.ncbi.nlm.nih.gov/gene/5551) en cuentas por millón de lecturas asignadas a genes ENSG. Es una adaptación de [Rooney y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC4856474/), que usaron TPM. No se interpretó como un recuento celular ni se equipararon valores absolutos entre plataformas.

Se comparó CR/PR frente a SD/PD en la columna RECIST Response según el método del artículo. El indicador Response status available discrepa con la presencia de categorías RECIST. Al exigir también indicador 1 quedan 15 casos escamosos evaluables con ambas mediciones y menos de cinco en uno de los grupos. El contraste de 21 casos depende de esa decisión. No se interpretó el indicador como evento de duración.

### CheckMate 153 · Límites del enlace

[Alban y cols.](https://doi.org/10.1038/s41591-024-03240-y) · [Tablas suplementarias](https://pmc.ncbi.nlm.nih.gov/articles/PMC12066197/#associated-data) · [NCT02066636](https://clinicaltrials.gov/study/NCT02066636).

La cohorte de biomarcadores incluyó 80 personas tratadas con nivolumab después de quimioterapia. Las 100 filas de muestras en la hoja clínica se reducen a 64 personas únicas, con concordancia de histología, estadio y respuesta entre muestras. Una de las tres personas con histología escamosa figura con estadio IV. No consta el TPS en esta hoja.

Sumamos los recuentos basales de neoantígenos por SNV e indels de Mutation_counts en 36 personas. De las 24 columnas basales de ssGSEA, 18 coinciden con la hoja clínica y 6 se mantienen sin enlazar. La firma Cytotoxic cells coincide con el recuento total en 13 personas, todas no escamosas. Once tienen respuesta evaluable, sin cinco en cada grupo. La hoja maf contiene información de clonalidad y unión en una selección de variantes. Solo 5 de las 14 personas con ese panel basal tienen además la firma de ARN. No convertimos ese panel en una carga clonal completa ni imputamos cero a quienes carecían de la prueba. No usamos datos posteriores al tratamiento como mediciones basales.

### Lung-MAP S1400I · Evidencia específica sobre respuesta excepcional

[Parra y cols., figura 2 y tabla S7](https://pmc.ncbi.nlm.nih.gov/articles/PMC11016892/) · [Ensayo](https://www.swog.org/clinical-trials/s1400i) · [Acceso por solicitud phs003412.v1.p1](https://www.ncbi.nlm.nih.gov/projects/gap/cgi-bin/study.cgi?study_id=phs003412.v1.p1).

El ensayo comparó nivolumab con o sin ipilimumab en LUSC metastásico previamente tratado. Los autores identificaron 11 respondedores excepcionales y 44 personas con progresión y muerte tempranas. El primer grupo debía estar sin progresión durante al menos 18 meses y vivo a los 24 meses. Es otra definición. Entre 8 y 21 casos con inmunofluorescencia, respectivamente, informaron medianas intratumorales de 3,6 y 0 linfocitos T citotóxicos GZB+ por mm² (p nominal = 0,027). La expresión génica estaba disponible en 6 y 8 casos. No asumimos que esas personas estuvieran entre las 50 con exoma. El artículo no presenta el contraste conjunto restringido a TPS negativo y duración desde la respuesta.

Actualización de [v2.0](ESPACIAL.md) · Tras ajustar a posteriori las 51 pruebas de S7, el contraste intratumoral de granzima B tiene q = 0,350.

### RATIONALE-307 · Evidencia en primera línea

[Análisis molecular de RATIONALE-307](https://doi.org/10.1016/j.xcrm.2023.101302) · [NCT03594747](https://clinicaltrials.gov/study/NCT03594747) · Acceso descrito en el artículo, HRA005344.

En 360 participantes con LUSC avanzado se estudió tislelizumab con quimioterapia frente a quimioterapia. En el análisis de expresión, el cociente de riesgos de progresión o muerte entre tratamientos fue 0,28 (IC 95 % de 0,18 a 0,46) con la firma de 11 genes igual o superior a la mediana y 0,81 (0,51 a 1,30) por debajo de ella. La interacción comunicada fue p = 0,002. La firma se desarrolló en este análisis. Estos resultados se refieren al efecto relativo del tratamiento sobre SLP, sin demostrar una asociación entre neoantígenos clonales y duración excepcional dentro del grupo negativo. La carga mutacional tumoral no sustituye la carga de neoantígenos clonales.

## Contraste conjunto exploratorio

Ordenamos las dos mediciones dentro de cada selección evaluable, asignando rangos medios a los empates. La medida conjunta es el **mínimo de ambos rangos**. Para obtener un valor alto hacen falta dos rangos altos. Como sensibilidad calculamos su media. Estas reglas son decisiones exploratorias de ATLAS. No se optimizaron umbrales con los desenlaces. No constituyen una prueba formal de interacción o sinergia.

El delta de Cliff es la proporción de pares con un valor mayor en el primer grupo menos la proporción con un valor menor. El primer grupo es CR/PR y el segundo SD/PD. Para cada componente y su combinación se usaron exactamente las mismas personas. Los cambios de delta comparan la combinación principal con cada medida aislada. Se realizaron 2 000 remuestreos de personas dentro de cada grupo, conservando las mediciones emparejadas y recalculando los rangos, semilla 40711. Los intervalos percentiles del 95 % son descriptivos y no están ajustados por multiplicidad. No son métricas de precisión predictiva.

| Serie y selección | CR/PR frente a SD/PD | δ neoantígenos | δ actividad | δ conjunto [IC 95 %] | δ promedio |
|---|---:|---:|---:|---:|---:|
| Moscú, LUSC | 6 / 15 | −0,43 | 0,44 | −0,09 [−0,59 a 0,39] | 0,06 |
| Moscú, todas las histologías | 12 / 35 | 0,06 | 0,38 | 0,21 [−0,19 a 0,60] | 0,31 |
| SU2C-MARK, LUSC | 5 / 6 | 0,37 | −0,80 | −0,20 [−0,70 a 0,33] | −0,47 |
| SU2C-MARK, todas las histologías | 31 / 35 | 0,33 | 0,15 | 0,18 [−0,11 a 0,44] | 0,33 |

En LUSC de Moscú, el cambio frente a actividad aislada fue −0,53 [−1,23 a 0,11] y frente a neoantígenos fue 0,34 [−0,03 a 0,58]. No hay una ventaja clara de combinar los marcadores. Los componentes apuntan en direcciones opuestas entre Moscú y SU2C-MARK. Difieren las mediciones, las poblaciones, los tratamientos y la disponibilidad de muestras. Son grupos pequeños y seleccionados. No extrapolar al grupo negativo, a la duración ni a un paciente individual.

La aplicación muestra también la correlación de Spearman entre marcadores con al menos diez pares y variabilidad en ambas medidas. Esta correlación incluye pares sin respuesta conocida. El delta exige cinco casos por grupo como mínimo operativo. Los resultados insuficientes se conservan en el CSV sin efectos numéricos. Los análisis de Lung-MAP y RATIONALE-307 se citan como evidencia publicada y no se reconstruyeron a nivel individual.

## Próxima decisión

Mantener la hipótesis abierta. Para el esquema exacto, priorizar la [solicitud de KEYNOTE-407](KEYNOTE-407-request.txt). Para la hipótesis biológica en otro tratamiento, el botón **Solicitud para Lung-MAP** descarga un borrador que pide primero el tamaño de la intersección entre exoma, inmunidad, TPS y duración confirmada. No se ha enviado ninguna solicitud. Confirmar fechas, disponibilidad de tejido, definiciones, censura y ausencia de solapamiento con las cohortes previas antes de declarar una replicación. En un análisis confirmatorio deben fijarse las medidas antes de evaluar desenlaces y modelarse la censura y los posibles confusores.

## Repetición y privacidad

- Seguir [la guía de desarrollo](DESARROLLO.md). `npm run datos` descarga cinco archivos externos y el suplemento de SU2C-MARK en `.local/`, con verificación SHA-256. `npm run joint` regenera los agregados. `npm run verify` vuelve a calcularlos y compara el resultado con la versión publicada.
- [Fuentes y enlaces](auditoria/joint.py) · [Motor](src/joint.ts) · [Generador](molecular/joint.mjs) · [Controles](tests/joint.test.mjs) · [Comprobación independiente](tests/joint.py) con `python3 tests/joint.py` y las [dependencias de contraste](tests/requirements.txt). No publicar archivos de entrada ni salidas intermedias individuales.
- Para datos autorizados, utilizar el [diccionario de v1.0](MOLECULAR.md#diccionario-de-la-plantilla-molecular). En `neo` introducir únicamente recuentos clonales. En `cyto` usar una medición citotóxica previamente definida y comparable dentro de la serie. El campo `baseline` debe ser 1. No usar sustitutos como TMB, carga total o una fotografía histológica.
- Una o dos cohortes por ejecución, una por archivo. El motor exige claves numéricas artificiales no repetidas y estables entre archivos. No puede identificar a la misma persona si se le asignaron claves distintas. Se analiza cada cohorte por separado en el navegador. No se exportan filas individuales, nombres de archivo ni claves. Revisar recuentos pequeños antes de compartir. El contraste de duración solo describe casos clasificables y no estima la probabilidad de respuesta a dos años.
