# Duración de respuesta a dos años · ATLAS LUSC v0.9

[Abrir el análisis interactivo](https://pescamill.github.io/atlas-lusc-public/#duracion) · [Cálculo](src/bounds.ts) · [Verificación independiente](tests/bounds.test.mjs) · [Solicitud en inglés](KEYNOTE-407-request.txt)

**Hallazgo publicado.** En el brazo de pembrolizumab con quimioterapia de KEYNOTE-407 hubo 95 participantes con TPS de PD-L1 inferior al 1 %. De los 64 que respondieron, seis documentaron al menos cuatro años de respuesta. El estudio no publica el número exacto de respuestas de más de 24 meses en este subgrupo. Véanse la [tabla A2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#tblA2) y las [figuras 1 y 2A](https://ascopubs.org/doi/pdfdirect/10.1200/JCO.22.01990#page=4) de Novello y colaboradores, corte del 23 de febrero de 2022.

**Cálculo exploratorio de ATLAS.** Los recuentos de duración por sí solos delimitan de forma conservadora entre 6 y 31 respuestas observadas de más de 24 meses. Si el seguimiento de los dos desenlaces es compatible según el supuesto siguiente, el máximo baja a 14. La población del ensayo admite otras histologías y estadio IV al ingreso. No se puede aislar el subgrupo de histología escamosa pura y estadio IV desde el diagnóstico.

## Cómo se obtienen los límites

El tiempo de supervivencia libre de progresión (SLP) empieza en la asignación al azar. La duración de respuesta (DOR) empieza más tarde, en la primera evidencia de una respuesta completa o parcial que se confirma después. Ambas medidas consideran progresión o muerte por revisión central. Las diferencias en las fechas de censura podrían romper la relación entre sus tiempos observados. Véanse el [registro](https://clinicaltrials.gov/study/NCT02775435?tab=results) y el [protocolo, tabla 8 y sección 8.6.1.3](https://cdn.clinicaltrials.gov/large-docs/35/NCT02775435/Prot_SAP_001.pdf#page=94). La tabla 8 describe censura para SLP. No garantiza la inclusión individual de quienes aún aportan seguimiento de DOR en el grupo en riesgo de SLP.

| TPS del brazo experimental | Respondieron | DOR ≥ 48 meses | En riesgo para SLP a 24 meses | En riesgo para DOR a 24 meses si hay compatibilidad |
|---|---:|---:|---:|---:|
| < 1 % | 64 | 6 | 14 | 7–14 |
| 1–49 % | 56 | 8 | 23 | 16–23 |
| ≥ 50 % | 47 | 8 | 17 | 10–17 |
| No evaluable, por diferencia | 6 | 2 | 2 | 2 |
| Total publicado | 173 | 24 | 56 | 49 |

1. La [figura 2A](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#fig2) cuenta a 49 respondedores en riesgo para DOR al mes 24. Al menos 18 de esos 49 pertenecen a otras categorías de TPS porque alcanzaron 48 meses. Quedan como máximo 31 para el grupo negativo. Los seis casos de cuatro años dan el mínimo observado.
2. El escenario de compatibilidad exige que cada persona en riesgo para DOR al mes 24 también esté en riesgo para SLP al mes 24 desde la asignación. Con este supuesto, los grupos distintos del negativo admiten a lo sumo 56 − 14 = 42 de los 49. Así, al menos 7 y como máximo 14 corresponden al grupo negativo en la tabla de riesgo de DOR.
3. Estar en riesgo justo antes del mes 24 permite eventos o censuras exactamente en ese momento. Para el criterio estricto **más de 24 meses observados**, el mínimo respaldado sigue siendo seis. Incluso en el escenario compatible no se puede afirmar que siete superaron el plazo.
4. El programa enumera los repartos enteros de los 49 que respetan el total de respondedores y el mínimo de cuatro años en cada categoría. La suma de excesos positivos sobre las capacidades de SLP no puede superar el presupuesto de excepciones del brazo. Una excepción permite un máximo de 15 para TPS negativo y dos permiten 16. Se repite el procedimiento por separado para el brazo de control. Son escenarios hipotéticos, sin ponderaciones ni probabilidades.

Los intervalos son restricciones de recuentos basadas en esos márgenes. No son intervalos de confianza ni estimaciones de Kaplan–Meier. El 30,6 % a dos años corresponde al brazo experimental completo. Dividir los límites por 64 tampoco estima la probabilidad poblacional. El seguimiento censurado puede ocultar duraciones mayores. No se reconstruyeron historias individuales ni se evaluó el tratamiento de una persona.

## Verificación y próximos datos

Se corrigió la transcripción de [figura 1G](https://ascopubs.org/doi/pdfdirect/10.1200/JCO.22.01990#page=5) del brazo placebo con quimioterapia, TPS de 1 a 49 %. A 48 meses había cuatro personas en riesgo para SLP. En la versión anterior aparecían dos. Este cambio no modifica el análisis del grupo negativo a 24 meses. Se comprueba ahora que los recuentos residuales sin TPS evaluable sean coherentes a los cinco plazos para ambos brazos y desenlaces.

Con Node ≥ 22.18 ejecuta `node --test tests/bounds.test.mjs tests/risk.test.mjs`. La segunda implementación recorre todos los repartos posibles y compara cada extremo con el cálculo del visor. El CSV contiene los dos brazos, cuatro categorías de TPS y cuatro supuestos.

La [solicitud propuesta](KEYNOTE-407-request.txt) pide contrastar las tablas de riesgo por participante y devolver únicamente resultados agregados, con eventos y censuras en el límite exacto, intervalos y disponibilidad de biomarcadores y tejido basal. Es un borrador sin enviar.
