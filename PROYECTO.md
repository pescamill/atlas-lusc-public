# ¿Qué sabemos a los 24 meses?

[Análisis conjunto v1.1 · Cohortes externas, neoantígenos y actividad inmune](CONJUNTO.md)

[Descubrimiento molecular v1.0 · Resultados de SU2C-MARK, método y reproducción](MOLECULAR.md)

[Patología computacional v0.5 · análisis de IGNITE y protocolo para vincular imágenes y respuesta](PATOLOGIA.md)

[Cribado de 14 fuentes, análisis de disponibilidad y prioridades de acceso](INVESTIGACION.md)

La pregunta de ATLAS LUSC es qué proporción de las personas que respondieron al tratamiento conserva la respuesta más allá de dos años. Primero hay que identificar quiénes entran en el cálculo, cuándo empieza el seguimiento y cuántas personas siguen bajo observación.

[Explorar resultados](https://pescamill.github.io/atlas-lusc-public/#neg/dor) · [Explorar la cohorte](https://pescamill.github.io/atlas-lusc-public/#cohortes)

## Población de interés

Carcinoma pulmonar escamoso en estadio IV al diagnóstico, PD-L1 tumoral inferior al 1 % y primera línea con pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel. El TPS mide el porcentaje de células tumorales viables con tinción de membrana para PD-L1. Se conserva la diferencia entre cero medido, resultado inferior al 1 % y medición ausente.

El estadio al diagnóstico, al inicio del tratamiento y al ingreso en un ensayo puede diferir. [KEYNOTE-407](https://clinicaltrials.gov/study/NCT02775435) exigió estadio IV al ingreso y pudo incluir recaídas metastásicas. Su [tabla 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#tbl1) incluye histologías mixtas. Los resultados publicados por TPS son una referencia próxima a nuestra pregunta. El cruce exacto de características sigue pendiente.

## Cómo leer el ensayo

Usamos el análisis a cinco años con corte del 23 de febrero de 2022. Las comparaciones por PD-L1 son exploratorias. El total de 559 personas incluye 12 sin TPS evaluable.

| Medida | Quién entra | Desde cuándo |
|---|---|---|
| Respuesta objetiva | Todas las personas asignadas al grupo | Se cuentan las respuestas completas o parciales confirmadas |
| Duración de respuesta | Quienes respondieron | Primera evidencia de esa respuesta hasta progresión o muerte |
| Supervivencia libre de progresión | Todas las personas asignadas | Asignación al azar hasta progresión o muerte |
| Supervivencia global | Todas las personas asignadas | Asignación al azar hasta la muerte |

En el brazo con pembrolizumab y quimioterapia, la [figura 2A](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#fig2) estima un 30,6 % de respuesta mantenida a dos años entre 173 respondedores. A ese plazo quedaban 49 en riesgo. La estimación usa el seguimiento disponible mediante Kaplan–Meier.

La [tabla A2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#tblA2) registra seis respuestas de al menos cuatro años entre los 64 respondedores con TPS inferior al 1 % del mismo brazo. Esos seis casos superaron dos años. El recuento por sí solo deja abierto el porcentaje a dos años. El visor conserva por separado los recuentos, los porcentajes informados y los plazos sin estimación.

La [figura 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#fig1) proporciona las tasas de supervivencia, los números en riesgo, los intervalos a cinco años y la razón de riesgos (HR) durante el seguimiento. Los porcentajes puntuales y el HR resumen aspectos distintos de la evolución. Seleccionar a quienes respondieron puede introducir [sesgo en la comparación entre tratamientos](https://pmc.ncbi.nlm.nih.gov/articles/PMC12113349/).

## Una segunda fuente

La auditoría de [SU2C-MARK](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/) comprueba si se puede reconstruir la población de interés en una cohorte observacional independiente del análisis del ensayo. Los pasos son acumulativos.

| Selección | Personas |
|---|---:|
| Participantes únicos de S1 | 393 |
| Histología escamosa | 77 |
| Estadio IV al diagnóstico | 29 |
| Medición numérica de TPS | 16 |
| TPS inferior al 1 % | 3 |
| Primera línea | 2 |
| Esquema completo documentado | 0 |

El último recuento describe lo registrado en `Agent_PD1`. Podrían faltar componentes del tratamiento. S1 ofrece tiempo libre de progresión y carece del inicio de respuesta necesario para estudiar su duración. La vinculación de S1 con S5 solo comprueba si hay mediciones de carga mutacional tumoral (TMB). Los dos estudios se analizan por separado.

Para reproducir el recuento, abre [la selección del proyecto](https://pescamill.github.io/atlas-lusc-public/#cohortes?stage=IV&tps=neg&line=first&regimen=407). Quita un filtro para ver cómo cambia la cobertura. La web omite desenlaces en grupos de menos de diez participantes y agrupa los recuentos positivos pequeños, salvo la secuencia publicada arriba.

## Análisis en el navegador y siguientes pasos

En una cohorte autorizada se puede calcular la duración si se conocen la respuesta confirmada, el tiempo y el indicador de progresión, muerte o censura. Una persona que deja de tener seguimiento al octavo mes sin progresión contribuye ocho meses de observación. Su estado a dos años queda indeterminado. Un evento en el mes 24 no supera el umbral de 24 meses.

El [cálculo de la curva](src/cohort.ts) usa Kaplan–Meier con eventos antes de censuras en los empates, varianza de Greenwood e intervalos puntuales del 95 % con transformación log-log. Se omiten los intervalos en los extremos cero y uno. La curva no se prolonga tras agotar el seguimiento si la estimación sigue por encima de cero. Se presupone censura independiente. Los resultados con pocos casos o seguimiento incompleto requieren especial cautela.

1. Obtener para el subgrupo la estimación a 24 meses con intervalo, eventos, censuras y personas en riesgo. Verificar el estadio al diagnóstico y la histología.
2. Examinar si existen muestras basales comparables vinculadas al seguimiento. [Un análisis previo de tTMB](https://pubmed.ncbi.nlm.nih.gov/36793385/) estudió supervivencia global y libre de progresión. La duración entre respondedores de este subgrupo es otra pregunta.
3. Si hay información suficiente, definir de antemano hipótesis, manejo de faltantes y validación independiente con personal de oncología y bioestadística.

Este documento describe una investigación en curso. La asociación entre biomarcadores y duración de respuesta en la población objetivo sigue sin estimarse.
