# ATLAS LUSC 2.4 · Organización inmune y duración de la respuesta

16 de diciembre de 2026 · [Abrir el módulo](https://pescamill.github.io/atlas-lusc-public/#inmunidad) · [Resultados agregados](spatial/immune.json) · [Código del reanálisis](auditoria/immune.py)

**Tres de cinco personas con carcinoma pulmonar escamoso, PD-L1 negativo y estructuras linfoides terciarias maduras respondieron a la inmunoterapia** en la tabla S5 de [Peyraud y cols.](https://doi.org/10.1016/j.xcrm.2025.101934). La selección es pequeña. No sabemos cuántas respuestas duraron más de 24 meses, cuántas se produjeron con alta densidad de fibroblastos ni cuántas tenían carga clonal alta.

La pregunta de ATLAS es si la organización de linfocitos B y T permite mantener una respuesta pese al estroma denso. La presencia de una estructura linfoide terciaria madura (TLS) requiere evaluación del tejido. La vecindad de dos señales de ARN, la actividad citotóxica y la respuesta objetiva son observaciones distintas. Analizamos las fuentes por separado.

## 1 · Qué se observó en tumores con TLS maduras

En la serie de [Peyraud y cols., figuras 1E y 3F](https://pmc.ncbi.nlm.nih.gov/articles/PMC11866545/), patólogos evaluaron tejido anterior al tratamiento de personas con cáncer pulmonar no microcítico localmente avanzado o metastásico. Los recuentos por grupo proceden del artículo. ATLAS recalculó diferencias sin ajustar y sus intervalos de confianza de Newcombe con límites de Wilson.

| Comparación | Primer grupo | Segundo grupo | Diferencia de respuesta objetiva, puntos porcentuales [IC 95 %] |
|---|---:|---:|---:|
| Con TLS maduras frente a sin ellas | 83/146 (56,8 %) | 122/363 (33,6 %) | +23,2 [13,7, 32,3] |
| Entre los casos con TLS maduras, alta frente a baja densidad estromal de fibroblastos FAP+ αSMA+ | 25/59 (42,4 %) | 13/18 (72,2 %) | −29,8 [−49,1, −3,5] |

En la segunda comparación restamos los 34 y 5 casos sin respuesta de sus respectivos totales. Las 38 respuestas coinciden con S5. En los agregados, los valores p proceden de pruebas exactas bilaterales de Fisher recalculadas por ATLAS, por lo que pueden diferir de los publicados. Los dos contrastes tienen denominadores distintos y no estiman una interacción. Faltan las dos categorías de fibroblastos entre los casos sin TLS maduras.

**Reanálisis de los suplementos.** Comprobamos la concordancia de RECIST completo o parcial con la variable de respuesta objetiva y excluimos la leyenda final de cada hoja. La [tabla S5](https://pmc-oa-opendata.s3.amazonaws.com/PMC11866545.1/mmc3.xlsx) incluye 77 casos con TLS maduras, siete escamosos y 31 con TPS clasificado como negativo. Cinco satisfacen ambos criterios. Las tres respuestas dan una estimación de 60 % con IC de Wilson del 95 % de 23,1 a 88,2 %. Son categorías de la fuente. No reemplazamos los valores ausentes por negativos ni inferimos estadio IV al diagnóstico.

La [tabla S8](https://pmc-oa-opendata.s3.amazonaws.com/PMC11866545.1/mmc5.xlsx) contiene 64 casos con TLS maduras, con tres que cumplen ambos criterios. Se omite su recuento de respuesta por tamaño. No se suman las tablas ni se intenta identificar personas compartidas. La información clínica detallada y las mediciones biológicas vinculadas están sujetas al procedimiento de acceso del estudio.

**Qué permite deducir el cruce ausente.** Si x de las tres respuestas de interés están en el grupo de alta densidad, las demás respuestas de ese grupo son 25 − x y en el grupo de baja densidad quedan 13 − (3 − x). Todos los enteros de cero a tres son compatibles. El control interactivo muestra escenarios hipotéticos. Ningún escenario se incorpora como dato observado a la exportación.

## 2 · Organización de señales en el tejido

### Visium · 16 biopsias de estadio IV

Reutilizamos la serie de [Behera y cols.](https://doi.org/10.1016/j.xcrm.2026.103013) y los archivos de [GSE292299](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE292299) de [v2.3](INTERACCION.md). Tres muestras son escamosas y cuatro tienen PD-L1 negativo, sin coincidencias. No se dispone de carga clonal. Esta es una nueva pregunta en los mismos datos.

Conservamos 119 412 puntos con al menos 500 cuentas de ARN. Para cada gen usamos logaritmo natural de uno más cuentas por 10 000. Los siguientes paneles exploratorios no son clasificadores clínicos.

| Señal | Genes |
|---|---|
| B | MS4A1, CD79A, CD79B |
| T | CD3D, CD3E |
| Quimiocinas de organización linfoide | CXCL13, CCL19, CCL21 |
| Citotoxicidad | GZMA, PRF1 |
| Respuesta relacionada con interferón γ | IFNG, CXCL9, CXCL10, STAT1 |
| Estroma | Igual peso a la media de ACTA2 y TAGLN y a la media de COL1A1, COL1A2 y POSTN |

El centro aporta la media de los marcadores B. Cada uno de los otros cuatro paneles inmunes se mide en puntos vecinos, excluyendo el centro. En la cuadrícula hexagonal exigimos al menos tres de seis vecinos en el primer anillo y seis de doce en el segundo. En cada corte y anillo separamos centros según si la media estromal de los vecinos alcanza la mediana de los centros evaluables. Una zona con más señal estromal no equivale a una barrera física confirmada.

Calculamos correlaciones parciales de rangos dentro de cada selección, descontando las relaciones lineales entre rangos y profundidad de lectura, señal de PTPRC en centro y vecinos y señal estromal vecina. Cada corte aporta una correlación por comparación. Los puntos próximos comparten vecinos. No se usan como observaciones independientes.

| Primer anillo con señal estromal alta | Mediana de ρ [IC 95 %] | Correlaciones positivas | q |
|---|---:|---:|---:|
| B con T | 0,048 [0,025, 0,097] | 14/16 | 0,025 |
| B con quimiocinas | 0,068 [0,013, 0,097] | 13/16 | 0,046 |
| B con citotoxicidad | 0,034 [0,013, 0,075] | 13/16 | 0,046 |
| B con interferón γ | 0,002 [−0,025, 0,031] | 8/16 | 1,000 |

Las asociaciones son pequeñas. La diferencia de correlación B–T entre zonas de más y menos estroma tuvo mediana +0,030 y q = 0,142. Ninguna diferencia entre zonas superó la corrección por comparaciones múltiples. Los intervalos usan 10 000 remuestreos de personas. Las pruebas bilaterales de signos omiten ceros. Aplicamos Benjamini–Hochberg a 24 contrastes entre cuatro paneles, dos anillos y tres comparaciones.

**Relación con respuesta.** En el primer anillo de mayor señal estromal, el delta de Cliff para la correlación B–T fue +0,21 entre 12 personas con respuesta y cuatro sin respuesta, con p ajustada de 0,948. Para citotoxicidad fue +0,50 con p ajustada de 0,430. Usamos el máximo absoluto de los cuatro deltas en las 1 820 permutaciones posibles. Como en v2.3, al conservar simultáneamente sitio de biopsia, histología y categoría de PD-L1 solo queda la asignación observada. Los datos no separan estos factores.

### Queensland · CD8, células B y CD107a

[Monkman y cols.](https://doi.org/10.1186/s12967-024-05035-8) · [Matriz CODEX, CC BY 4.0](https://zenodo.org/records/10258578) · [Datos clínicos de Aung y cols.](https://doi.org/10.1038/s41588-025-02351-7). Reanalizamos los 10 847 CD8 de las 30 muestras de [v2.0](ESPACIAL.md). El tejido quirúrgico precede al tratamiento de la recaída. La etiqueta estromal de estas células no identifica específicamente myCAF.

En cada muestra identificamos los 5, 10 y 20 vecinos más próximos de cada CD8 sin incluir la propia célula. Los empates en el borde comparten peso. Entre los CD8 con algún vecino estromal, comparamos CD107a con y sin un vecino B, exigiendo cinco CD8 en cada grupo. Un delta positivo indica mayor tinción cerca de B. No acredita citotoxicidad funcional.

| Vecinos | Muestras evaluables | Mediana de δ | q | Mediana en las mismas 16 muestras |
|---|---:|---:|---:|---:|
| 5 | 16 | +0,022 | 0,105 | +0,022 |
| 10 | 24 | −0,026 | 0,839 | −0,009 |
| 20 | 26 | −0,074 | 0,113 | −0,069 |

La dirección cambia con el tamaño de la vecindad incluso al mantener las mismas muestras. Se ajustaron las tres pruebas de signos de cada serie por separado. Las dos comparaciones clínicas evaluables con al menos cinco personas por desenlace tampoco diferenciaron claramente respuesta de ausencia de respuesta.

## 3 · Seguimiento de quienes respondieron

[SU2C-MARK, Ravi y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/). Se enlazaron las tablas S1, S5 y S13 con la selección de ARN basal de [v2.2](MECANISMOS.md). En las 136 muestras que pasaron control de calidad calculamos las mismas medias génicas usando logaritmo natural de uno más TPM. El índice conjunto promedia los rangos relativos de las cinco señales inmunes. La firma estromal se divide por la mediana de las 136 muestras. La carga clonal alta usa el corte exploratorio de 57 neoantígenos de v2.3.

**El tiempo disponible es la supervivencia libre de progresión (SLP) desde el inicio del tratamiento.** No equivale a la duración desde la primera respuesta luego confirmada. Seleccionamos CR y PR y dividimos la SLP a los 730 días y, como sensibilidad, a los 365. No inferimos la probabilidad de responder de este subconjunto.

| Selección entre respondedores | Total | SLP > 730 días | Evento hasta 730 | Censura hasta 730 | Sin dato |
|---|---:|---:|---:|---:|---:|
| Todos con ARN | 48 | 8 | 23 | 15 | 2 |
| Señal estromal alta | 21 | 5 | 11 | 4 | 1 |
| Señal estromal menor | 27 | 3 | 12 | 11 | 1 |
| Carga clonal alta | 21 | 2 | 10 | 8 | 1 |
| LUSC | 8 | 0 | 4 | 4 | 0 |
| LUSC y TPS negativo | 0 | 0 | 0 | 0 | 0 |

Las selecciones se solapan. Entre los 31 con desenlace conocido, el delta del índice conjunto fue −0,16 [−0,55, 0,28]. Con señal estromal alta fue −0,45 [−0,85, 0,09]. Ninguna de las 36 pruebas evaluables alcanzó q inferior a 0,05. Con cuatro censuras entre ocho casos escamosos, el cero observado no descarta beneficio prolongado.

El delta de Cliff es la probabilidad de mayor valor en el grupo de SLP larga menos la probabilidad inversa. Exigimos cinco personas por desenlace, con intervalos por 5 000 remuestreos estratificados y hasta 19 999 permutaciones bilaterales. Se corrigió la familia de 36 pruebas por Benjamini–Hochberg. Para los 17 desenlaces indeterminados del grupo completo, probamos todos los tamaños posibles del grupo de SLP larga, asignando los rangos inferiores y superiores a ese grupo para obtener los extremos. El intervalo de posibilidades del índice conjunto fue −0,50 a +0,46. Son límites por incertidumbre de seguimiento y no intervalos de confianza.

## 4 · Prueba directa con datos autorizados

En **Duración en mi cohorte**, usa la plantilla CSV de v2.4. Una fila por persona, separada por comas, con punto decimal, sin datos identificables. Se admiten hasta 2 000 filas y 4 MB. Las filas se procesan en la pestaña.

- Mantén la parte inicial de la [plantilla molecular](MOLECULAR.md). Asigna un entero positivo único creado para el análisis en `row_id`. El filtro exige `histology=LUSC`, `stage=IV` al diagnóstico, `tps_pct` medido inferior a 1, `line=1` y `regimen=407`. El esquema corresponde a pembrolizumab, carboplatino y taxano. Esta selección estricta excluye recaídas con estadio inicial inferior.
- Registra `response` como CR o PR confirmada para entrar en el análisis. `dor_months` cuenta desde la primera respuesta luego confirmada hasta progresión, muerte o última evaluación. `dor_event` es 1 para evento y 0 para censura. Deja ambos vacíos si faltan. Más de 24 meses cuenta como respuesta prolongada. Un evento en el mes 24 pertenece al grupo temprano. Una censura hasta el mes 24 inclusive queda abierta.
- `baseline=1`, `neo` y `same_lesion=1` exigen recuento clonal basal y mediciones de una misma lesión. `mature_tls` admite 1 con TLS maduras, 0 sin ellas tras evaluación válida o vacío si no se evaluaron. No uses una firma de ARN para completar este campo.
- `interface_mycaf_pct` y `distal_mycaf_pct` son porcentajes de fibroblastos miofibroblásticos entre células estromales en dos bandas no superpuestas, según el [protocolo de v2.3](INTERACCION.md). Fija la definición de las bandas, suficientes células, controles y cortes externos antes de analizar. El enriquecimiento exige que interfaz menos distal alcance el umbral en puntos porcentuales. No es la clasificación de densidad global de Peyraud.
- Compara la proporción de respuestas prolongadas con TLS maduras menos la proporción sin ellas dentro de cada estrato. Resta el contraste sin enriquecimiento del contraste con enriquecimiento. Los límites aproximados combinan márgenes de Wilson de grupos independientes y se muestran por separado de los escenarios de seguimiento incompleto. Se exigen cinco evaluables por grupo para cada comparación y en los cuatro grupos para exportar. Revisa siempre los grupos pequeños antes de compartir.
- El ejemplo de 48 filas y cortes 60 y 15 es sintético. No constituye evidencia ni una recomendación de umbrales clínicos.

**Siguiente prueba prioritaria.** Confirmar primero si [KEYNOTE-407](KEYNOTE-407-mechanisms.txt) conserva tejido adecuado para clasificar TLS y myCAF con criterios uniformes, exoma suficiente y fechas de respuesta y última evaluación enlazadas. Solicitar inicialmente denominadores agregados por brazo, calidad y sitio de biopsia. Si solo se dispone de bloques pequeños sin región de margen, documentar la falta de evaluación. La ausencia de TLS en una muestra limitada puede reflejar muestreo. No se presentó una solicitud de acceso.

## Reproducción

Con Python 3.12, curl y el [entorno de desarrollo](DESARROLLO.md), desde la raíz del repositorio se puede ejecutar lo siguiente.

```sh
python -m pip install -r spatial/requirements.txt
python -m auditoria.immune --check
python -m auditoria.interaction --check
python -m unittest discover -s auditoria
npm run verify
```

El script comprueba los archivos de [Peyraud](auditoria/immune.py), [SU2C](auditoria/su2c.py), [Queensland](auditoria/spatial.py) y los [33 hashes de Visium](spatial/gse292299.json). Descarga en `.local/` los archivos públicos ausentes. `npm run immune` regenera los agregados con el entorno de Python activo. `--check` los compara byte a byte. No se publican matrices, imágenes, registros individuales ni identificadores clínicos.
