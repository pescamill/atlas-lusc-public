# ATLAS LUSC v1.0 · Descubrimiento molecular

[Análisis conjunto v1.1 · Cohortes externas, neoantígenos y actividad inmune](CONJUNTO.md)

14 de diciembre de 2026 · [Abrir el análisis](https://pescamill.github.io/atlas-lusc-public/#molecular) · [Resultados agregados](molecular/summary.json) · [Solicitud para KEYNOTE-407](KEYNOTE-407-request.txt)

**Sigue abierta la pregunta de qué distingue molecularmente a los respondedores excepcionales con LUSC metastásico y PD-L1 negativo.** En la cohorte pública SU2C-MARK hay una asociación entre mayor número de neoantígenos clonales y respuesta objetiva en cáncer pulmonar de células no pequeñas con TPS inferior al 1 %. Se mantiene al excluir los casos escamosos. En los respondedores escamosos con exoma y seguimiento, los datos son compatibles con distintas direcciones de asociación entre la carga de neoantígenos y el tiempo sin progresión.

## A quién pudimos estudiar

El [protocolo del proyecto](INVESTIGACION.md) exige carcinoma pulmonar escamoso, estadio IV inicial, TPS basal medido < 1 % y primera línea con pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel. Entre las respuestas completas o parciales confirmadas, comparamos duración **superior a 24 meses** desde la primera evidencia de respuesta frente a progresión o muerte hasta el mes 24 inclusive. La censura hasta ese momento y la ausencia de duración se registran por separado.

En [SU2C-MARK, Ravi y cols.](https://doi.org/10.1038/s41588-023-01355-5), el filtro secuencial deja 393 participantes, 77 escamosos, 29 en estadio IV inicial, 16 con TPS medido, 3 con TPS < 1 %, 2 en primera línea y **0 con la combinación documentada**. No hay duración individual de respuesta (DOR). La ausencia de casos vinculados impide estimar el contraste. Se desconoce si todas las mediciones fueron basales.

Incluso al admitir cualquier estadio, línea y tratamiento hay solo 10 casos escamosos con TPS negativo, 9 de ellos con exoma y respuesta evaluable. Ningún marcador alcanza cinco casos por grupo. Para el ARN, solo dos de los diez tienen puntuaciones utilizables y respuesta evaluable. Los casos sin TPS quedan fuera de las selecciones negativas. En la tabla S1 el TPS es una fracción y el umbral estricto es 0,01. No se incluyeron valores exactamente iguales a 1 %.

## Resultado secundario · Respuesta objetiva

A representa CR o PR confirmada. B representa enfermedad estable o progresiva. Las respuestas no evaluables y ausentes se excluyen. Las medianas son recuentos de la tabla S5. El delta de Cliff (δ) va de −1 a 1. Un valor positivo indica que en pares A–B hay más comparaciones con un valor superior en A que con uno superior en B.

| Población | Marcador | n A / B | Medianas A / B | δ [IC bootstrap 95 %] | q |
|---|---|---:|---:|---:|---:|
| CPNM, TPS < 1 % | Neoantígenos clonales | 10 / 39 | 137 / 34 | 0,78 [0,47 a 0,98] | 0,0018 |
| CPNM, TPS < 1 % | TMB clonal | 10 / 39 | 517 / 169 | 0,66 [0,31 a 0,92] | 0,0036 |
| CPNM, TPS < 1 % | TMB total | 10 / 39 | 678 / 194 | 0,63 [0,24 a 0,92] | 0,0048 |
| TPS < 1 %, excluyendo LUSC | Neoantígenos clonales | 7 / 33 | 149 / 28 | 0,75 [0,35 a 1,00] | 0,0068 |
| LUSC, cualquier TPS | Neoantígenos clonales | 26 / 31 | 86,5 / 57 | 0,20 [−0,11 a 0,50] | 0,4452 |
| LUSC, cualquier TPS | TMB total | 26 / 31 | 422 / 338 | 0,23 [−0,08 a 0,53] | 0,3677 |

Al observar el resultado agrupado, repetimos el análisis sin LUSC y por separado en adenocarcinoma. Esta última comparación no alcanzó el mínimo. Las comprobaciones son posteriores y comparten participantes con el análisis principal de CPNM. La persistencia de la señal sin LUSC impide atribuirla específicamente a los casos escamosos. No se probó una interacción entre histologías. Los tres recuentos de ADN están relacionados y no constituyen tres replicaciones independientes.

En los 77 casos de LUSC, 73 tuvieron respuesta evaluable. Los análisis de ARN incluyeron 8 respondedores y 14 sin respuesta objetiva. Ninguno de los seis marcadores en todo LUSC o en el subconjunto de estadio IV inicial tuvo q < 0,05. Las tablas completas, incluidos resultados insuficientes, están en **Todos los análisis** en la aplicación.

## Seguimiento de quienes respondieron

La supervivencia libre de progresión (SLP) se mide desde el inicio del tratamiento según S1. El tiempo hasta la primera respuesta forma parte de ese intervalo. **No permite reconstruir la DOR**. Para explorar un punto de corte se comparó SLP > 730 días frente a evento registrado hasta el día 730. Se excluyeron censuras anteriores o iguales al corte y tiempos ausentes. Ninguna de las selecciones alcanzó cinco personas por grupo con medición molecular para esta comparación.

Entre 31 respondedores escamosos de cualquier TPS, 8 tuvieron censura hasta el día 730 y 5 carecían de seguimiento útil. Hubo 14 con exoma y clasificación al corte. Como análisis descriptivo adicional usamos el seguimiento continuo de **21 con exoma y SLP, 13 eventos y 122 pares comparables**. Cada par requiere que el tiempo más corto termine en evento. Se excluyen tiempos iguales y se da medio crédito a empates moleculares. La concordancia es la fracción de pares donde el valor molecular mayor acompaña al tiempo más largo.

| Marcador | Concordancia | IC bootstrap 95 % |
|---|---:|---:|
| TMB total | 0,46 | 0,29 a 0,66 |
| TMB clonal | 0,45 | 0,27 a 0,64 |
| Neoantígenos clonales | 0,43 | 0,27 a 0,62 |

Todos los intervalos incluyen 0,50. Las 122 comparaciones se construyen con las mismas 21 personas. El remuestreo usa personas, no pares. Condicionar por una respuesta futura selecciona a quienes permanecieron en observación hasta responder. La selección, la censura informativa, los datos faltantes, el centro, la exposición al tabaco, la histología, el esquema y la línea pueden afectar los resultados. Los análisis no están ajustados por confusores y carecen de un brazo de control. No estiman beneficio diferencial de un tratamiento ni riesgo individual.

## Decisión de investigación

Priorizar **neoantígenos clonales** como hipótesis exploratoria para una cohorte independiente que enlace muestra basal y DOR. Incluir TMB total como comparación y comprobar qué información añade la clonalidad. No adoptar un umbral clínico. El [análisis de KEYNOTE-407 y KEYNOTE-189](https://pmc.ncbi.nlm.nih.gov/articles/PMC9923193/) incluyó 312 participantes de KEYNOTE-407 con tTMB evaluable entre los dos brazos y no encontró asociación significativa de tTMB continua con SLP o supervivencia global. Esos resultados corresponden a otros desenlaces.

El siguiente paso es verificar con el custodio de KEYNOTE-407 la disponibilidad de mediciones en el mismo subconjunto con respuesta confirmada y DOR. El [borrador de solicitud](KEYNOTE-407-request.txt) separa los casos de duración desconocida y pide primero recuentos de viabilidad. No se envió. Si se obtiene acceso, fijar un protocolo independiente antes de examinar resultados, auditar las fechas y estudiar tiempos con censura desde la respuesta, incluyendo conjuntos de riesgo y sensibilidad a pérdidas. El contraste binario de la aplicación describe solo duraciones clasificables. No estima la probabilidad de mantener respuesta a dos años.

## Reproducción y decisiones del motor

1. Seguir la [preparación del proyecto](DESARROLLO.md). Ejecutar `npm run datos` y `npm run molecular`. La compilación repite el cálculo y comprueba igualdad con el JSON agregado. El suplemento permanece fuera de Git. No publicar la salida individual intermedia del extractor.
2. [Extracción](auditoria/molecular.py) de las [tablas suplementarias](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/#associated-data) S1, S5, S18 y S20 de Ravi y cols., 2023, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se enlazaron, filtraron y agregaron datos del suplemento. La huella SHA-256 está en [su2c.py](auditoria/su2c.py). Se exige unicidad de participante y muestra, y correspondencia completa de 309 exomas y 152 muestras de ARN. Se excluyeron 16 con marca Flag de ARN. Permanecieron 136. No se imputaron valores.
3. [Motor](src/markers.ts) de comparaciones por rangos. Se requiere un mínimo operativo de cinco observaciones en cada grupo para calcular un efecto. Es una decisión exploratoria, sin garantía de potencia ni anonimato. IC percentiles por 2 000 remuestreos estratificados y p bilateral por 9 999 permutaciones de etiquetas con rangos medios y corrección más uno, semilla 4072026. El mínimo p posible es 0,0001. Benjamini–Hochberg se aplica en conjunto a las 18 comparaciones estimables, incluidas las sensibilidades posteriores. Los intervalos son individuales. Las pruebas están correlacionadas. Los valores q son orientativos.
4. [Concordancia](molecular/follow.mjs) adicional con 5 000 remuestreos, semilla 170407. Se informa descriptivamente sin prueba de hipótesis. [Controles](tests/molecular.test.mjs) y comprobación independiente con `python3 tests/molecular.py` tras instalar [las dependencias de contraste](tests/requirements.txt).
5. La web recibe agregados. La plantilla local se procesa en memoria y crea su propia familia de pruebas. El archivo exportado contiene criterios, recuentos y estadísticos. Revisar celdas pequeñas antes de compartirlo. No se utilizan fotografías ni se infieren mediciones moleculares a partir de tejido fotografiado.

## Diccionario de la plantilla molecular

Una persona por fila, hasta 2 000 filas y 2 MB, separador coma, punto decimal y encabezado exacto de la plantilla. Una celda vacía indica dato desconocido. No introducir nombres, fechas, expedientes ni identificadores reales. Asegurar que las mediciones usan el mismo ensayo y las mismas unidades en ambos grupos.

| Columnas | Convención |
|---|---|
| `row_id` | Entero positivo único y artificial, obligatorio. |
| `histology`, `stage` | `LUSC` u `other`. Estadio inicial `IV` o `I-III`. |
| `tps_pct`, `line` | TPS basal de 0 a 100 en porcentaje, línea como entero positivo. |
| `regimen` | `407` para el triplete definido arriba. Otras opciones son `pembro`, `nivo`, `nivo-ipi` y `other`. |
| `smoking` | Opcional. `never`, `former` o `current`. No se usa en el contraste. |
| `response` | `CR` o `PR` confirmada, `SD`, `PD` o `NE`. |
| `dor_months`, `dor_event` | Meses sin redondear desde la primera evidencia de respuesta luego confirmada y evento 1 o censura 0. Solo para CR o PR. Completar ambos o ninguno. |
| `baseline`, `tmb_available` | 1 para sí y 0 para no. Solo se utilizan mediciones con baseline 1. Si el origen temporal difiere, dejar fuera las mediciones posteriores. |
| `tmb`, `clonal`, `neo` | Recuentos enteros equivalentes a TMB, TMB_clonal y Neoantigens_clonal de S5. Se usan los números originales de la tabla sin dividir por megabases ni aplicar la transformación logarítmica del artículo. No introducir mut/Mb. |
| `cyto`, `ifng`, `inflamed` | Puntuaciones continuas de las firmas Cytotoxic cells de S18 e IFNG y T Cell Inflamed de S20. Se admiten valores negativos. No mezclar escalas. |
