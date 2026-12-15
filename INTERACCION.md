# ATLAS LUSC 2.3 · Presentación de antígenos y organización de los fibroblastos

15 de diciembre de 2026 · [Abrir el análisis](https://pescamill.github.io/atlas-lusc-public/#interaccion) · [Resultados agregados](spatial/interaction.json) · [Código](auditoria/interaction.py)

**La evidencia disponible no establece que los dos mecanismos expliquen juntos la resistencia en LUSC metastásico con PD-L1 negativo y carga clonal alta.** En una serie espacial observamos una diferencia entre grupos que también podría explicarse por el sitio de biopsia o por PD-L1. En la serie con recuento clonal, agregar la interacción al modelo aumentó el error al evaluar a personas excluidas del entrenamiento.

La hipótesis parte de las observaciones de [Guegan y cols.](https://doi.org/10.1038/s41392-026-02980-2) sobre HLA-I y fibroblastos miofibroblásticos (myCAF) cerca de tumores con exclusión inmune, y del trabajo de [Grout y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC9633420/) sobre arquitectura de los fibroblastos en pulmón. La coincidencia espacial, la mejora de una predicción y la interacción de riesgos son tres preguntas diferentes.

| Fuente | Qué se analiza | Límite decisivo |
|---|---|---|
| [GSE292299](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE292299) | Señales vecinas en 16 biopsias basales de estadio IV y respuesta posterior | Sin carga clonal ni casos escamosos con PD-L1 negativo documentado |
| [SU2C-MARK](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/) | Dos señales de ARN y progresión en 66 personas con exoma, 36 con carga alta | Sin coordenadas. En carga alta, ninguna progresión escamosa tenía ARN evaluable |
| [BIP](https://pmc.ncbi.nlm.nih.gov/articles/PMC13723571/) | Evidencia publicada de expresión y proximidad | Los datos individuales vinculados requieren revisión y acceso institucional |
| [KEYNOTE-407](https://pmc.ncbi.nlm.nih.gov/articles/PMC9923193/) | Objetivo de validación en primera línea | La carga mutacional total de la figura pública no identifica neoantígenos clonales ni vincula HLA-I y myCAF |

No se combinaron personas ni se imputaron mediciones entre estudios. Los resultados de ATLAS son reanálisis exploratorios. No se registró previamente un plan confirmatorio.

## 1 · ¿Dónde coinciden las señales?

Usamos la serie de [Behera y cols.](https://doi.org/10.1016/j.xcrm.2026.103013) depositada en [GEO](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE292299). Los metadatos indican 16 personas distintas con cáncer pulmonar no microcítico en estadio IV, sin tratamiento previo a la biopsia. Incluyen tres carcinomas escamosos, dos con PD-L1 positivo y uno sin dato. Los cuatro con PD-L1 por debajo de 1 % eran adenocarcinomas. Se excluyeron dos muestras de linfoma. Usamos las etiquetas publicadas R y NR. NR no identifica progresión como mejor respuesta ni resistencia clínica confirmada.

### Del punto a la persona

1. Vinculamos los códigos de cada matriz con las coordenadas de tejido de esa muestra. De 122 327 puntos, 119 412 tenían al menos 500 cuentas de expresión génica. Separamos las filas de captura de anticuerpos. Para cada gen usamos logaritmo natural de uno más las cuentas por 10 000.
2. Seleccionamos como centros los puntos con expresión epitelial positiva en el cuartil superior de la media de EPCAM, KRT5, KRT8 y KRT19 por corte. Esto enriquece la selección en epitelio, pero no confirma malignidad. Cada punto Visium puede incluir varios tipos celulares.
3. Medimos el déficit de procesamiento como el negativo de la media de B2M, TAP1 y TAP2 en el centro. Las matrices carecen de HLA-A, HLA-B y HLA-C. Esta aproximación no mide la presentación de un péptido ni la pérdida de HLA-I de membrana.
4. Dimos pesos iguales al componente contráctil (media de ACTA2 y TAGLN) y al de matriz (media de COL1A1, COL1A2 y POSTN). Esta firma de trabajo puede incluir músculo liso, pericitos y otras células. No permite contar myCAF individuales.
5. Calculamos la media estromal en los seis vecinos inmediatos de la cuadrícula hexagonal y, por separado, en los doce del segundo anillo. Excluimos el centro. Exigimos al menos tres y seis vecinos disponibles, respectivamente. Quedaron 29 732 centros para el primer anillo. La diferencia entre anillos usa centros válidos en ambos.
6. Dentro de cada muestra, correlacionamos los residuos de los rangos de ambas señales tras ajustar linealmente por profundidad, señal epitelial y PTPRC en el centro y por profundidad, RGS5 y PECAM1 en los vecinos. Para la diferencia se incluyen las variables vecinales de ambos anillos. El ajuste busca reducir la influencia de mezcla leucocitaria y vascular. El análisis sin ajuste y el que controla además la señal estromal del centro se muestran por separado.
7. Cada persona tiene el mismo peso. Los intervalos de la mediana usan 10 000 remuestreos de personas (semilla 23407). La prueba de signos bilateral omite ceros. Ningún punto ni región se cuenta como participante independiente.

### Resultado y prueba de explicaciones alternativas

| Medición | ρ mediana entre 16 personas [IC 95 %] | ρ positiva | δ de NR frente a R | p bilateral | p ajustada |
|---|---|---:|---:|---:|---:|
| Primer anillo | −0,064 [−0,124, 0,013] | 5/16 | 0,750 | 0,030 | 0,158 |
| Segundo anillo | −0,026 [−0,122, 0,021] | 6/16 | 0,667 | 0,058 | 0,267 |
| Primero menos segundo | −0,023 [−0,049, −0,005] | 4/16 | 0,500 | 0,170 | 0,601 |
| Media de señal estromal vecina | No aplica | — | 0,833 | 0,013 | 0,076 |
| Media de déficit de procesamiento | No aplica | — | −0,417 | 0,262 | 0,771 |

La mayoría de las biopsias no mostró una correlación positiva. El contraste entre los cuatro NR y los doce R indica que las correlaciones tendían a ser mayores en NR. Una correlación menos negativa también puede producir esa diferencia. Al omitir una persona cada vez, el delta del primer anillo osciló entre 0,72 y 0,91. La concentración estromal media tuvo una diferencia numérica incluso mayor. La diferencia entre anillos no respalda específicamente una concentración próxima a los centros con procesamiento bajo. Su intervalo de remuestreo es estrecho y negativo mientras que la prueba de signos da p = 0,077. En una serie tan pequeña, la magnitud y la dirección requieren replicación.

El delta de Cliff mide la probabilidad de que NR supere a R menos la probabilidad contraria. Calculamos la distribución exacta bajo intercambio de las etiquetas de las 16 personas, manteniendo cuatro NR. Para cada una de las 1 820 asignaciones tomamos el máximo valor absoluto de los diez deltas. La p ajustada compara cada contraste observado contra este máximo y conserva la dependencia entre mediciones. La familia exploratoria incluye los cinco controles adicionales de la aplicación (sin ajuste, TAP sin B2M, solo matriz, solo contracción y ajuste por estroma del centro). No abarca todas las decisiones analíticas. La intercambiabilidad sin restricciones es especialmente dudosa aquí.

**El problema decisivo es la composición de los grupos.** Las ocho biopsias cerebrales correspondían a R. Tres de los cuatro NR tenían PD-L1 negativo y el restante carecía de la medición. Al restringir las permutaciones del primer anillo para respetar los márgenes observados, medimos la distancia bilateral respecto a la media de la distribución condicional.

| Características conservadas | Asignaciones posibles | p condicional |
|---|---:|---:|
| Histología y categoría de PD-L1, incluido el dato ausente | 4 | 0,500 |
| Sitio de biopsia | 4 | 0,750 |
| Las tres características | 1 | No estimable |

En la última fila no se puede intercambiar ninguna etiqueta. La falta de comparación dentro de esos estratos impide atribuir la diferencia a los dos mecanismos. Tampoco demuestra que el sitio de biopsia la cause.

## 2 · ¿Añade información la interacción con carga clonal alta?

Reutilizamos los filtros de [v2.2](MECANISMOS.md) sobre el suplemento de [Ravi y cols.](https://doi.org/10.1038/s41588-023-01355-5). Vinculamos S1, S5, S13 y S20 por persona y muestras únicas. El umbral exploratorio de 57 neoantígenos clonales es la mediana de 309 exomas. Entre los 34 casos escamosos de carga alta, ninguno de los siete con progresión tenía ARN evaluable. Los nueve con ARN eran casos sin progresión como mejor respuesta. Entre los cinco escamosos con TPS negativo y carga alta, ninguno tenía ARN evaluable. Esta ausencia ya existe antes de filtrar por estadio y tratamiento.

El análisis más amplio compara PD como mejor respuesta con CR, PR o SD. Usamos el negativo de la puntuación publicada de MHC Class I y la misma combinación de componentes contráctil y de matriz, con logaritmo natural de uno más TPM. El ARN de tejido completo no localiza fibroblastos. Es posible que las biopsias de ADN y ARN no correspondan a una misma lesión.

**Presencia simultánea.** Calculamos el menor de los dos rangos relativos dentro del estrato. Este valor solo es alto cuando ambas señales lo son. En carga alta, el delta de la combinación fue 0,32 [−0,15, 0,74], frente a 0,35 para la señal estromal y 0,13 para MHC-I bajo. La diferencia entre la combinación y el estroma fue −0,03 [−0,53, 0,42]. Se mantuvieron fijos los rangos de referencia y se remuestrearon juntas las mediciones de cada persona 5 000 veces dentro de los grupos de desenlace, con semilla 23407. Los intervalos son marginales.

**Predicción interna.** En cada iteración apartamos a una persona y entrenamos cinco modelos con las demás. El índice de Brier es la media del error cuadrático de la probabilidad de PD. Menor es mejor.

| Modelo | Carga alta, 7 PD de 36 | Carga menor, 14 PD de 30 |
|---|---:|---:|
| Frecuencia de PD en entrenamiento | 0,1657 | 0,2664 |
| MHC-I bajo | 0,1690 | 0,2127 |
| Señal estromal | 0,1671 | 0,2813 |
| Ambas señales sin producto | 0,1706 | 0,2296 |
| Ambas y su producto | 0,1857 | 0,2362 |

Estandarizamos cada señal con la media y desviación típica del entrenamiento. Ajustamos regresión logística con penalización cuadrática de 4 veces la mitad de la suma de los coeficientes al cuadrado, sin penalizar el intercepto. El último modelo incorpora el producto de los dos valores estandarizados. La interacción está en la escala de logaritmo de momios. La validación interna comprueba el ajuste del modelo a partir de las mediciones disponibles. No valida cómo se construyeron las firmas publicadas ni la selección de hipótesis en versiones previas.

En carga alta, añadir el producto aumentó el error en 0,0151. Con penalizaciones de 1 y 16 aumentó en 0,0234 y 0,0034. El cambio también fue desfavorable al sustituir la señal estromal por TGF-β, al usar el panel reducido B2M/TAP o al excluir enfermedad estable. **Al retirar los nueve escamosos, el error bajó en 0,0146.** La dirección depende de la composición de la cohorte. Las particiones de entrenamiento se solapan y no tratamos sus errores como observaciones independientes. En el JSON, `gain` es el error sin producto menos el error con producto. La interfaz muestra el cambio de error con signo inverso. Ninguno de estos resultados permite predecir la evolución individual.

## 3 · Prueba directa y próxima decisión

Priorizar [KEYNOTE-407](KEYNOTE-407-mechanisms.txt) si se confirma disponibilidad conjunta. Para otra serie, conviene buscar respuesta y progresión dentro de cada estrato de sitio de biopsia. Primero se debe comprobar si hay representación de los cuatro grupos, cobertura del tejido y seguimiento suficiente. El análisis por brazo y la comparación con quimioterapia siguen siendo necesarios para evaluar especificidad del tratamiento.

El módulo **Probar una cohorte** permite estimar la interacción aditiva sobre riesgo absoluto. Es una herramienta descriptiva para datos autorizados. Usa una fila por persona, sin datos identificables, un máximo de 2 000 filas y 4 MB. Los archivos se procesan en la pestaña.

- Usa la plantilla de la versión 2.3 con un `row_id` entero único ajeno al expediente. Las columnas clínicas y moleculares siguen el [diccionario anterior](MECANISMOS.md). Se exige `histology=LUSC`, `stage=IV` al diagnóstico, `tps_pct` medido inferior a 1, `line=1` y `regimen=407`. Es una definición estricta de primera línea que deja fuera las recaídas con estadio inicial inferior.
- `baseline=1` y `neo` indican recuento basal clonal. Establece un corte externo positivo. `same_lesion=1` confirma la vinculación de las mediciones a la misma lesión basal. Las columnas opcionales ajenas a este contraste pueden quedar vacías.
- `tumor_hla_i_pct` es el porcentaje de células tumorales con expresión membranosa de HLA-I y controles válidos. El grupo bajo exige un valor estrictamente menor que el corte. No sustituir esta medición por HLA-DR, pérdida de un alelo o ARN.
- `interface_mycaf_pct` y `distal_mycaf_pct` son porcentajes de myCAF entre células estromales en dos bandas no superpuestas. Define las distancias físicas, áreas mínimas, criterios de calidad y clasificador celular antes de analizar desenlaces. Consolida regiones mediante recuentos dentro de cada banda. Un denominador ausente se deja vacío. El enriquecimiento requiere que interfaz menos distal alcance el umbral en puntos porcentuales. No condicionamos la inclusión a la distribución de CD8, que podría formar parte del mecanismo.
- Calculamos el riesgo de PD entre PD, SD, PR y CR. El contraste es `riesgo(ambos) − riesgo(solo HLA-I bajo) − riesgo(solo enriquecimiento) + riesgo(ninguno)`. Un resultado positivo sugiere exceso sobre la suma de las dos diferencias. El intervalo aproximado combina en cuadratura los márgenes asimétricos de Wilson de cuatro grupos independientes, invirtiendo los lados de los términos que se restan. El rango por desenlaces NE o vacíos asigna los desconocidos a extremos opuestos según el signo. Este rango no cubre la ausencia de biomarcadores.
- Si un grupo tiene menos de cinco personas evaluables, se muestran denominadores y se bloquean estimación y exportación. Este mínimo operativo no garantiza precisión. Revisa la confidencialidad antes de compartir agregados. El ejemplo con 80 filas y cortes de 60, 50 y 15 es sintético y no propone umbrales clínicos.

Para sostener una explicación conjunta haría falta replicar un exceso de progresión con intervalos estrechos dentro de estratos comparables de sitio, medir ubicación además de abundancia y evaluar qué aporta cada rasgo en otra cohorte. Un resultado preciso cercano a cero debilitaría la hipótesis aditiva. La falta de superposición entre grupos exige más datos.

## Reproducción

Desde la raíz y con el [entorno de desarrollo](DESARROLLO.md) preparado, usar Python 3.12 y las versiones indicadas.

```sh
python -m pip install -r spatial/requirements.txt
python -m auditoria.interaction --check
python -m unittest auditoria.test_interaction auditoria.test_escape auditoria.test_spatial
npm run verify
```

El script descarga en `.local/` los archivos públicos ausentes. Comprueba los [33 hashes SHA-256 de GEO](spatial/gse292299.json) y el [suplemento SU2C](auditoria/su2c.py). Reserva espacio para unos 1,1 GiB de datos espaciales además del suplemento. Solo se lee la tabla de coordenadas dentro de cada archivo espacial. Los identificadores de acceso del manifiesto son públicos. No se distribuyen matrices, imágenes, filas clínicas ni predicciones individuales. Para regenerar los agregados con el entorno activo usa `npm run interaction`. La verificación compara el JSON byte a byte.
