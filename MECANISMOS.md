# ATLAS LUSC 2.2 · Tres explicaciones para la progresión pese a una carga clonal alta

15 de diciembre de 2026 · [Abrir el módulo](https://pescamill.github.io/atlas-lusc-public/#mecanismos) · [Agregados](spatial/escape.json) · [Código](auditoria/escape.py) · [Propuesta para KEYNOTE-407](KEYNOTE-407-mechanisms.txt)

**En los datos estudiados falta el cruce que permitiría distinguir los mecanismos en LUSC metastásico con PD-L1 negativo.** El problema aparece incluso antes de exigir TPS y estadio. En SU2C-MARK, entre los 34 casos escamosos con alta carga de neoantígenos clonales, los siete con progresión como mejor respuesta quedaron fuera del análisis de ARN. Hubo cero progresiones entre los nueve con ARN utilizable y siete entre los 25 restantes. La dirección de la asociación en LUSC sigue abierta.

Las hipótesis pueden coexistir. Un tumor puede mostrar poca expresión de HLA-I en su superficie, fibroblastos próximos al borde del tumor y pocos linfocitos CD8 dentro de los nidos. También es posible que la escasa actividad inmune reduzca la inducción de HLA-I. El orden causal no se resuelve en una biopsia transversal.

## 1 · Qué se pudo medir en las mismas personas

[SU2C-MARK, Ravi y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/) · [Suplemento](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/#associated-data). Reanálisis de ATLAS con filtros acumulados y mejor respuesta evaluable.

| Selección | Exoma | También ARN basal con control de calidad |
|---|---:|---:|
| Cáncer pulmonar no microcítico | 309 | 66 |
| Al menos 57 neoantígenos clonales | 155 | 36 |
| Histología escamosa | 34 | 9 |
| PD-L1 medido, TPS inferior a 1 % | 5 | 0 |
| Estadio IV al diagnóstico | 1 | 0 |
| Primera línea del esquema KEYNOTE-407 | 0 | 0 |

El umbral de 57 es la mediana de los 309 exomas, específica de esta fuente. La población de interés incluye enfermedad metastásica. Para mantener la comparabilidad con v2.1 distinguimos el estadio IV inicial documentado de la recaída metastásica, y separamos el esquema 407 del resto. Ya faltan datos antes de esas dos restricciones. No inferimos TPS negativo a partir de un valor ausente ni asumimos que exoma y ARN de la misma persona procedan de la misma lesión.

Definimos el desenlace como progresión (PD) frente a respuesta completa, parcial o enfermedad estable (CR/PR/SD) según la mejor respuesta confirmada armonizada. Esto no equivale a la definición clínica completa de resistencia. La [duración excepcional de la respuesta](ESPACIAL.md) exige otra población y seguimiento. Se incluyen los casos de PD desde el principio para evitar seleccionar solo a respondedores.

### Tres señales indirectas en 36 personas con carga alta y 30 con carga menor

El delta de Cliff es la probabilidad de observar mayor señal en una persona con PD que en una sin PD menos la probabilidad inversa. Los empates aportan cero. La última columna compara los dos estratos para evitar deducir especificidad de pruebas separadas.

| Señal orientada hacia resistencia | Alta, 7 PD y 29 sin PD · δ [IC 95 %] | Menor, 14 PD y 16 sin PD | Alta menos menor |
|---|---|---|---|
| Expresión baja de MHC-I | 0,13 [−0,29, 0,55] | 0,54 [0,16, 0,85] | −0,40 [−0,93, 0,14] |
| TGF-β | 0,40 [−0,04, 0,78] | 0,04 [−0,39, 0,46] | 0,36 [−0,26, 0,94] |
| Firma de exclusión | 0,11 [−0,32, 0,55] | 0,25 [−0,19, 0,64] | −0,14 [−0,73, 0,46] |

TGF-β tuvo el mayor contraste puntual en carga alta (p = 0,111, q = 0,332). Frente a exclusión, la diferencia entre deltas fue 0,29 [−0,41, 0,96]. Frente a MHC-I bajo fue 0,27 [−0,43, 0,93]. Ninguno permite ordenar con confianza los mecanismos. El menor valor q de las seis pruebas fue 0,068 para MHC-I bajo en carga **menor**. Las diferencias entre estratos son compatibles con ambos sentidos.

**Selección y señales compartidas.** Al retirar los nueve casos escamosos de carga alta, los deltas de MHC-I bajo, TGF-β y exclusión fueron 0,31, 0,34 y 0,21 en 27 personas. Al retirar en cambio la enfermedad estable fueron 0,18, 0,44 y 0,21 en 28. Todos esos intervalos incluyen cero. MHC-I bajo y exclusión correlacionaron estrechamente en carga alta (ρ de Spearman 0,77). Quitar el gen compartido TAP1 mantuvo el delta de exclusión en 0,11. Sustituir TGF-β por la firma EMT redujo el delta de 0,40 a 0,17. El resultado depende de qué aspecto del estroma se mida.

**Método.** Cruzamos identificadores únicos de S1, S5, S10, S13, S18 y S20. De 152 muestras de ARN, 136 pasaron el filtro publicado `Keep`. Usamos el negativo de la puntuación MHC Class I de S20 y la puntuación TGF-B en su sentido original. La primera refleja expresión de genes de presentación y la segunda integra señalización y componentes estromales. La mezcla celular, la pureza tumoral y el estado inflamatorio pueden modificar ambas. Para la tercera se mantuvieron los [40 genes de v2.1](RESISTENCIA.md) seleccionados en BIP sin consultar el desenlace en SU2C. La expresión de tejido completo no revela dónde se encuentran los CD8 ni demuestra pérdida funcional o una barrera física.

Los intervalos son percentiles de 5 000 remuestreos por persona dentro de cada grupo de desenlace. Las pruebas bilaterales usan rangos y hasta 19 999 permutaciones (semilla 21407). Aplicamos Benjamini–Hochberg a los seis contrastes de ARN. Para diferencias de deltas conservamos las tres mediciones de cada persona juntas y hacemos extracciones independientes entre estratos (semilla 22407). Los intervalos son marginales. La aplicación también muestra el rango al retirar una persona cada vez y el delta de los residuos de una regresión lineal del rango de cada señal sobre los otros dos rangos con intercepto. Estas comprobaciones son exploratorias. No controlan los factores clínicos de confusión ni prueban mediación.

### Evidencia genómica sobre la presentación

| Marcador de S10 | Carga | PD con alteración | PD sin alteración | p de Fisher | q |
|---|---|---:|---:|---:|---:|
| Pérdida de heterocigosidad en HLA | Alta | 1/11 | 38/144 | 0,293 | 0,390 |
| Alteración de B2M | Alta | 5/35 | 34/120 | 0,121 | 0,243 |
| Pérdida de heterocigosidad en HLA | Menor | 1/5 | 64/149 | 0,398 | 0,398 |
| Alteración de B2M | Menor | 6/25 | 59/129 | 0,049 | 0,196 |

Los contrastes se orientan en sentido contrario al exceso de progresión planteado. No demuestran protección. Se aplicó Fisher bilateral y ajuste de Benjamini–Hochberg separado para los cuatro contrastes evaluables. En los 34 escamosos con carga alta al menos un grupo de cada comparación tenía menos de cinco personas. `HLA_LOH_present` registra pérdida alélica, compatible con conservación de otros alelos. `B2M_altered` es una etiqueta de alteración del número de copias. No inferimos la dirección del cambio, ausencia de proteína ni pérdida bialélica a partir de ese indicador.

## 2 · Qué añade la ubicación de las células

**TRACERx.** Cruzamos la clasificación espacial y la alteración de clase I o de la maquinaria de presentación de antígenos (APM) en una misma región de [Enfield y cols., S2](https://pmc.ncbi.nlm.nih.gov/articles/PMC11145179/). De las 48 regiones escamosas con clase interpretable de [v2.0](ESPACIAL.md), 41 de 20 personas tenían además información de presentación.

| Clase I/APM | Exclusión de linfocitos y macrófagos | Otras clases |
|---|---:|---:|
| Alterada | 6 | 22 |
| Intacta según S2 | 6 | 7 |

Las seis regiones con ambos rasgos procedían de cinco personas. Al dar el mismo peso a cada persona, la media de su fracción de regiones con ambos rasgos fue 12,9 %. Las regiones se agrupan por persona y las categorías individuales pueden solaparse. Estas son resecciones tempranas sin tratamiento. La clasificación espacial incluye macrófagos y no equivale al patrón de CD8 de BIP. La coexistencia es observable, la resistencia clínica en el perfil objetivo sigue sin medirse.

**BIP.** [Guegan y cols., figuras 1–3 y suplemento](https://pmc.ncbi.nlm.nih.gov/articles/PMC13723571/). En el análisis espacial publicado de ocho tumores (cuatro infiltrados y cuatro excluidos), extraemos de S3 los logFC tumorales de HLA-A, HLA-B, HLA-C, B2M y TAP1. Todos son positivos en el sentido infiltrado frente a excluido. En el estroma de S5, COL1A1 y COL1A2 también son positivos y WNT8A es negativo. La dirección se interpretó con el texto del artículo. El JSON conserva los valores ajustados de los autores. La unidad biológica es la persona. No contamos regiones como réplicas independientes.

En mediciones complementarias del mismo trabajo, los autores observaron mayor densidad de CD8 cerca de células tumorales HLA-ABC positivas a 15 y 50 µm, y mayor proximidad de fibroblastos miofibroblásticos (myCAF) al epitelio en los tumores excluidos. Estos hallazgos motivan medir fenotipo y posición. Un transcrito de colágeno puede proceder de varios tipos de fibroblastos.

**Queensland.** [Monkman y cols.](https://doi.org/10.1186/s12967-024-05035-8) · [Matriz CODEX, Zenodo, CC BY 4.0](https://zenodo.org/records/10258578) · [Aung y cols., datos suplementarios 2](https://doi.org/10.1038/s41588-025-02351-7). ATLAS calculó una medida geométrica nueva usando las coordenadas y etiquetas de las mismas 30 muestras de [v2.0](ESPACIAL.md). Incluimos 184 369 células sin artefactos y 10 847 CD8. El tejido quirúrgico precede al tratamiento de la recaída. Solo 11 personas tenían histología escamosa. Faltan carga clonal y TPS conjuntos.

Para cada CD8 trazamos el disco abierto cuyo diámetro va de su centro al centro tumoral más cercano. Contamos si hay al menos un centro estromal en el interior. Promediamos primero los empates de distancia y después los CD8 en cada muestra. Como referencia redistribuimos conceptualmente la etiqueta estromal entre los centros que no son CD8 ni tumor. Con N centros elegibles, K estromales y m elegibles en el disco, la probabilidad exacta de al menos uno es 1 − C(N−K,m)/C(N,m). La referencia conserva posiciones, ocupación y abundancia total dentro de la muestra, pero rompe la organización local del estroma.

| Grupo | n | Mediana observada | Mediana esperada | Mediana del exceso individual |
|---|---:|---:|---:|---:|
| Todos | 30 | 19,5 % | 25,2 % | −7,0 puntos |
| Sin respuesta | 19 | 26,6 % | 39,3 % | −7,6 puntos |
| Con respuesta | 11 | 16,7 % | 20,8 % | −6,1 puntos |

Una comparación limitada a las fracciones observadas sugeriría más interposición sin respuesta. Tras restar la expectativa en cada muestra, el delta fue −0,27 [−0,67, 0,18], p = 0,233. Al exigir al menos 20 CD8 por muestra fue −0,27 [−0,71, 0,21]. La comprobación es descriptiva. La etiqueta de estroma no identifica myCAF, el disco no reconstruye una trayectoria celular y la respuesta binaria publicada no distingue PD de SD.

## 3 · Próxima prueba y criterios para cambiar de hipótesis

La prioridad sigue siendo [KEYNOTE-407](https://pmc.ncbi.nlm.nih.gov/articles/PMC9923193/). En la [reconstrucción pública de v2.1](RESISTENCIA.md), 12 de 28 observaciones con TPS negativo y carga mutacional total alta en el brazo experimental no mostraban respuesta objetiva. No podemos asignarles PD ni inferir neoantígenos clonales. El [anexo científico](KEYNOTE-407-mechanisms.txt) está preparado y sin enviar. Propone verificar la disponibilidad conjunta antes de acceder a desenlaces individuales.

- Si HLA-I bajo se asocia a PD incluso con CD8 dentro del tumor, conviene priorizar la presentación. Hay que contrastar expresión de membrana, integridad genómica y controles internos.
- Si la concentración de myCAF en la interfaz coincide con exclusión y PD aun con HLA-I conservado, conviene estudiar la arquitectura estromal con independencia de la cantidad global de estroma.
- Si la posición de los CD8 aporta información adicional al considerar los otros dos rasgos y la carga, se fortalece su utilidad como marcador. Esto no determina qué causa la exclusión.
- Comparar carga menor y el brazo aleatorizado de quimioterapia con interacciones formales ayudaría a separar pronóstico de modificación del efecto. Las tres explicaciones deben poder fallar. Serían necesarios suficiente precisión, revisión independiente y replicación.

También verificamos [Lau y cols., datos fuente de las figuras 1B–D](https://doi.org/10.1038/s41467-022-31769-4). De 123 personas, 43 tenían PD-L1 negativo, 33 de ellas contaban con estado HLA-LOH y siete de las 33 con TMB total alta. La serie es exclusivamente no escamosa. Queda fuera de la validación.

## 4 · Diccionario para cohortes autorizadas

La pestaña **Validación directa** ejecuta una comparación descriptiva. El modelo conjunto y las interacciones del anexo requerirían un estudio con suficiente información. La aplicación no envía datos. Revisa los grupos pequeños antes de compartir cualquier resumen.

Usa la plantilla CSV, una fila por persona, hasta 2 000 filas y 4 MB. Separador de coma y punto decimal. Usa `row_id` entero único creado para el análisis y ajeno al expediente. No incluyas nombres, fechas, imágenes ni identificadores clínicos. Las columnas iniciales siguen la [plantilla de v2.1](RESISTENCIA.md). Un campo vacío indica ausencia de medición.

- `stage=IV` al diagnóstico, `tps_pct` medido entre 0 y menos de 1, `line=1`, `regimen=407` (pembrolizumab, carboplatino y taxano), `histology=LUSC`. `response` admite PD, SD, PR, CR, NE o vacío. Los casos con NE o sin registro quedan fuera.
- `baseline=1` y `neo` con el recuento entero de neoantígenos clonales. Fija un corte positivo externo antes de analizar. La plantilla no asigna automáticamente el de SU2C. Las demás mediciones moleculares y de seguimiento pueden quedar vacías.
- `tumor_cells,tumor_cd8,stroma_cells,stroma_cd8` contienen totales de células nucleadas y sus subconjuntos CD8 en nidos y estroma de tejido basal. Suma regiones sin superposición antes de calcular fracciones. Un denominador no evaluable se deja vacío. El patrón infiltrado requiere al menos 2 % de CD8 en nidos. El excluido tiene menos del 2 % en nidos y al menos 2 % en estroma. Los desiertos, con menos de 2 % en ambos, se cuentan aparte.
- `tumor_hla_i_pct` es el porcentaje de células tumorales con HLA-I membranoso positivo, con controles internos válidos. `interface_mycaf_pct` es el porcentaje de células estromales de una banda de interfaz predefinida clasificadas como myCAF. Fija anchura, clasificador, controles y áreas mínimas sin consultar desenlaces. Ambos porcentajes admiten 0 a 100. `same_lesion=1` confirma que todas las mediciones proceden de la misma lesión basal. Un cero o vacío impide el cruce.
- Sobre las mismas personas se comparan 100 menos HLA-I positivo, porcentaje myCAF y exclusión binaria frente a infiltración. Se exigen cinco personas por desenlace. El [motor local](src/markers.ts) usa 2 000 remuestreos, 9 999 permutaciones y ajuste conjunto de las tres pruebas. El CSV contiene recuentos, medianas y contrastes, sin filas individuales. El ejemplo sintético usa un corte ficticio de 60 y su exportación está etiquetada.

## Reproducción

Con Python 3.12, curl y el [entorno del proyecto](DESARROLLO.md), desde la raíz del repositorio se puede ejecutar lo siguiente.

```sh
python -m pip install -r spatial/requirements.txt
python -m auditoria.escape --check
python -m unittest auditoria.test_escape auditoria.test_spatial
npm run verify
```

El análisis descarga seis archivos públicos si faltan en `.local/` y comprueba sus SHA-256. El orden de `digests` es SU2C, TRACERx, BIP, matriz UQ, tabla clínica UQ y Lau. Las rutas están en [su2c.py](auditoria/su2c.py), [spatial.py](auditoria/spatial.py) y [escape.py](auditoria/escape.py). Para regenerar los agregados usa `npm run mechanisms` con el entorno de Python activo. `--check` compara el resultado byte a byte y verifica la continuidad de la firma de exclusión con v2.1. Las series reaprovechadas de v2.0 y v2.1 no constituyen replicaciones nuevas. No se distribuyen las matrices originales.
