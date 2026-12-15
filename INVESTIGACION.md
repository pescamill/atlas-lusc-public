# ¿Dónde estudiar respuestas excepcionales en LUSC con PD-L1 negativo?

[Análisis conjunto v1.1 · Cohortes externas, neoantígenos y actividad inmune](CONJUNTO.md)

[Descubrimiento molecular v1.0 · Resultados de SU2C-MARK, método y reproducción](MOLECULAR.md)

[Actualización v0.9 · Límites a dos años, sensibilidad y solicitud de datos](DURACION.md)

[Patología computacional v0.5 · análisis de IGNITE y protocolo para vincular imágenes y respuesta](PATOLOGIA.md)

**ATLAS LUSC v0.4 · 14 de diciembre de 2026** · [Repetir el cribado](https://pescamill.github.io/atlas-lusc-public/#investigar) · [Protocolo](PROYECTO.md)

**Ninguna de las 14 fuentes revisadas permite estimar con datos públicos individuales la duración de respuesta en el subgrupo exacto.** El primer paso útil es solicitar el desglose de KEYNOTE-407. CANOPY-1 ofrece una segunda vía para investigar el mismo esquema. Ya se pueden estudiar la cobertura de biomarcadores en dos cohortes abiertas y la respuesta objetiva en una.

## Pregunta y regla de decisión

En carcinoma pulmonar escamoso metastásico, TPS de PD-L1 medido < 1 % y primera línea con pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel, ¿qué proporción de los respondedores mantiene la respuesta **más de 24 meses**? Es una definición operativa del proyecto. El análisis principal exige estadio IV al diagnóstico. Una segunda selección incluye recaídas metastásicas al iniciar tratamiento. No se halló una fuente pública completa en ninguna de las dos. La TMB en tejido es opcional.

- **Origen del tiempo.** Primera documentación de una respuesta completa o parcial luego confirmada según RECIST 1.1. Evento por progresión o muerte. Censura en la última evaluación adecuada según las reglas de cada ensayo. [Definición del ensayo](https://clinicaltrials.gov/study/NCT02775435?tab=results).
- **Clasificación observada.** Un seguimiento de la respuesta superior a 24 meses documenta que superó el umbral. Un evento hasta el mes 24, inclusive, indica que no lo superó. Se mantienen separadas la censura hasta el mes 24 y la duración ausente. La supervivencia, el tiempo bajo tratamiento y el beneficio clínico duradero no resuelven esas categorías.
- **Estimación.** Calcular Kaplan–Meier a 24 meses en respondedores, junto con el IC del 95 %, eventos, censuras y número en riesgo. Evaluar si existe seguimiento suficiente. Documentar las respuestas sin tiempos y los motivos de pérdida. No contar las observaciones incompletas como fracasos ni usar la proporción bruta como estimación de supervivencia.
- **Viabilidad.** Una fuente se considera analizable cuando cada variable exigida es utilizable, hay acceso público y se verificó un conjunto de personas con los datos vinculados. Las categorías «Parcial» y «Sin verificar» impiden ese dictamen. Un registro de intercambio de datos expresa una política sujeta a revisión. No acredita que el subgrupo exista ni que la solicitud vaya a aprobarse.

## Hallazgo directo y prioridades de acceso

1. **KEYNOTE-407 global.** En el brazo con pembrolizumab, 64 de las 95 personas con TPS < 1 % tuvieron respuesta confirmada. Se documentaron **seis respuestas de al menos 48 meses**. Son un mínimo de respuestas que superaron 24 meses en ese subgrupo del ensayo. La [tabla A2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#tblA2) no identifica cuántas correspondían a histología escamosa pura y estadio IV inicial. El 30,6 % a dos años de la [figura 2A](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#fig2) mezcla los niveles de PD-L1. El [resumen a ocho años](https://pubmed.ncbi.nlm.nih.gov/43172629/) informa supervivencia. No resuelve la duración del subgrupo. El [análisis molecular](https://pubmed.ncbi.nlm.nih.gov/36793385/) incluyó 312 casos evaluables para tTMB entre los dos brazos. Falta el enlace con los respondedores de interés.
2. **CANOPY-1, parte 2, brazo placebo con pembrolizumab y quimioterapia.** Hubo [323 asignados al brazo](https://pubmed.ncbi.nlm.nih.gov/38039427/) y [147 en la tabla de duración](https://clinicaltrials.gov/study/NCT03631199?tab=results), con histologías y niveles de PD-L1 combinados. La ventana indicada alcanza unos 26 meses. Hay que verificar cuántos casos recibieron el triplete exacto y tuvieron 24 meses de observación desde la respuesta, además de comprobar la confirmación radiológica. La revisión local requiere una comparación metodológica con la revisión central de KEYNOTE-407. El registro describe acceso por solicitud a Novartis.
3. **KEYNOTE-407 China.** El [registro](https://clinicaltrials.gov/study/NCT03875092?tab=results) incluye 25 de 65 casos con TPS < 1 % en el brazo experimental. De los 125 participantes en total, [15 pertenecen al ensayo global y 110 a su extensión](https://pmc.ncbi.nlm.nih.gov/articles/PMC8503629/). Pedir una selección sin duplicados con el [seguimiento posterior](https://www.sciencedirect.com/science/article/pii/S2666364326000925). No sumar las poblaciones completas.
4. **Otras vías de acceso.** [MK-3475-A86](https://clinicaltrials.gov/study/NCT04956692?tab=results) define duración confirmada pero la medida figura como `NOT_POSTED`. Verificar el brazo intravenoso y el TPS. En [AcceleRET-Lung](https://clinicaltrials.gov/study/NCT04222972?tab=results) el brazo A admite varios tratamientos y tiene 47 casos en la medida de duración. La selección por fusión RET exige un análisis separado. En la [serie de Alessi y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC10500613/) hay 146 casos escamosos entre 1.285. Verificar fechas radiológicas, línea, esquema, acceso y solapamiento institucional.

### Solicitud mínima a preparar

Empezar por un resultado agregado. Para cada brazo y por separado para IV inicial y recaída, pedir los números sucesivos con histología escamosa pura, TPS basal medido inferior al 1 %, primera línea, triplete exacto y respuesta confirmada. Solicitar la curva y la estimación a 24 meses con IC, pacientes en riesgo, eventos, censuras, fecha de corte y definición radiológica. Pedir también cuántos tienen tTMB basal vinculable.

Si se necesita investigar predictores, solicitar en un entorno autorizado un identificador seudónimo por participante, variables basales, método y fecha relativa del TPS, componentes del esquema, respuesta y confirmación, tiempo desde la primera evidencia, indicador de evento, regla de censura y cobertura molecular. Verificar antes el número de respuestas prolongadas y la precisión. Evitar un modelo predictivo con pocos eventos o datos incompletos. [MSD solicita propuesta, revisión y participación de un bioestadístico](https://engagezone.msd.com/wp-content/uploads/sites/518/2024/11/ProcedureAccessClinicalTrialData.pdf). No se ha enviado una solicitud.

## Análisis que ya se pueden reproducir

Recuento propio de las [tablas S1 y S5 de SU2C-MARK](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/#associated-data). Los vínculos se verificaron por muestra tumoral. Se comparó disponibilidad de mediciones. Los tratamientos y las líneas son heterogéneos.

| Población | n | TPS medido | TMB disponible | Ambas mediciones | RC o RP entre evaluables |
|---|---:|---:|---:|---:|---:|
| Escamosos | 77 | 38 | 57 | 30 | 31/73 |
| Escamosos con IV inicial | 29 | 16 | 20 | 12 | 14/28 |

Exigir ambos biomarcadores conserva 12/29 (41,4 %) en el segundo grupo. En los 16 con TPS medido, tres tenían TPS < 1 % y dos de los tres recibieron primera línea. Ninguno de los dos tiene documentado el triplete completo. Falta la fecha de inicio de la respuesta. La fracción 14/28 incluye otros niveles de PD-L1 y tratamientos. No mide la frecuencia de respuestas excepcionales. [Explorar el grupo de 29](https://pescamill.github.io/atlas-lusc-public/#cohortes?stage=IV).

En [MSK-IMPACT de Rizvi](https://www.cbioportal.org/study/summary?id=nsclc_pd1_msk_2018) hay 34 casos LUSC entre 240. Doce de los 34 tienen `PDL1_SCORE`. Sirve para estudiar la cobertura. Hay que validar escala y ensayo antes de compararlo con TPS. La variable de beneficio clínico duradero no equivale a la duración de una respuesta confirmada.

## Motivos de exclusión del análisis principal

| Fuente examinada | Limitación de la versión pública |
|---|---|
| [Flatiron](https://pmc.ncbi.nlm.nih.gov/articles/PMC9900616/) y [seguimiento en práctica clínica](https://pubmed.ncbi.nlm.nih.gov/41104445/) | 94 negativos de 364 escamosos en la primera publicación. Tiempo bajo tratamiento y supervivencia. Pueden solaparse los periodos de inclusión. |
| [CheckMate 012](https://www.cbioportal.org/study/summary?id=nsclc_mskcc_2018) | Discrepancia de histología en 16 de 75 entre HISTOLOGY y ONCOTREE_CODE. |
| [MSK-CHORD](https://www.cbioportal.org/study/summary?id=msk_chord_2024) | La máxima etapa registrada y la positividad de PD-L1 no identifican estadio inicial ni TPS negativo medido. Se revisó el diccionario de atributos, sin auditar todas las tablas longitudinales. |
| [KEYLYNK-008](https://clinicaltrials.gov/study/NCT03976362?tab=results) | Selección tras inducción para mantenimiento. Faltan tiempos desde la respuesta inicial para toda la población. |
| [BO44178](https://clinicaltrials.gov/study/NCT05775289?tab=results) | La medida registrada tiene un horizonte de unos 15 meses. |
| [MK-7684A-007](https://clinicaltrials.gov/study/NCT05226598?tab=results) | Figura `POSTED` con denominadores cero y sin análisis de duración tras la evaluación de futilidad. |

## Alcance y trazabilidad

La [captura reproducible](discovery/index.json) contiene 294 registros de PubMed, 133 de ClinicalTrials.gov y 15 estudios pulmonares de cBioPortal. Se comprobaron los 133 módulos de resultados y 16 diccionarios, incluido MSK-CHORD por búsqueda dirigida. Se deduplicó por identificador dentro de cada fuente. Se conservaron los términos, fecha UTC, enlaces y huellas SHA-256 de las respuestas. [Resultados de la auditoría](discovery/checks.json).

El rastreo del nombre de la medida detectó duración de respuesta en 18 registros. Doce contenían alguna cifra y un denominador positivo en una medida marcada como publicada. El filtro puede incluir otros brazos, desenlaces intracraneales o histologías incompatibles. También puede perder sinónimos. [Reglas y priorización](src/screen.ts).

Las [14 fichas](src/evidence.ts) son una selección dirigida con verificación adicional de los ensayos más próximos, análisis relacionados y fuentes conocidas, incluidas algunas fuera de la consulta. No se revisaron 442 textos completos ni se demostró que cada publicación represente una cohorte independiente. Los dictámenes se restringen a estas fichas y a los datos disponibles en la fecha de corte. [Cómo reproducir y actualizar el índice](DESARROLLO.md).
