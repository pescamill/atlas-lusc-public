# ATLAS LUSC 2.0 · Neoantígenos, activación y exclusión inmune

15 de diciembre de 2026 · [Abrir el módulo](https://pescamill.github.io/atlas-lusc-public/#espacial) · [Resultados numéricos](spatial/summary.json) · [Análisis molecular previo](CONJUNTO.md)

**Sigue sin demostrarse si los tres marcadores juntos distinguen las respuestas excepcionales en LUSC metastásico con PD-L1 negativo.** La revisión dirigida encontró evidencia sobre partes de la pregunta. Ninguna de las fuentes revisadas permitió medir los tres componentes y la duración de respuesta en las mismas personas con el perfil definido. Tampoco podemos estimar una probabilidad individual a partir de una foto de biopsia.

La hipótesis que merece probarse es que dos tumores con muchos neoantígenos clonales pueden diferir en la entrada de linfocitos al tumor y en la actividad citotóxica local. La distribución espacial podría explicar parte de esa diferencia. Antes de contrastar la hipótesis hay que saber cuánto cambia la clasificación al muestrear otra región.

| Pregunta | Fuente y unidad de análisis | Resultado de ATLAS | Límite principal |
|---|---|---|---|
| ¿Cuánto depende la exclusión del muestreo? | TRACERx, 11 personas con varias regiones clasificadas | En 7 cambia el patrón. Entre las 6 con exclusión en algún sitio, una región al azar omitiría en promedio el 52,8 % de los casos | Cirugía de enfermedad temprana |
| ¿Es distinta la vecindad de los CD8 en quienes responden? | Queensland, 30 personas con tratamiento y estadio IV documentados | Los seis intervalos del delta incluyen cero | Histologías mixtas, sin duración de respuesta |
| ¿Qué pasa con la señal de granzima B en respondedores excepcionales? | Lung-MAP S1400I, 8 frente a 21 | p nominal 0,027 y q 0,350 al ajustar la familia completa de S7 | Otros tratamientos y definición de respuesta excepcional |
| ¿Se conserva la tendencia de respuesta con TPS negativo? | Guegan, dos series de 144 y 117 personas | Los totales publicados permiten incluso invertir el orden | Faltan cruces de respuesta con TPS por patrón |

No sumamos los denominadores. Los análisis son exploratorios y las decisiones de selección y sensibilidad se tomaron con conocimiento de los estudios. No se verificó la independencia entre todos los proyectos. Ninguna comparación aquí establece beneficio diferencial del tratamiento.

## 1 · Neoantígenos y heterogeneidad espacial

[Enfield y cols., figura 3 y tablas S2 y S4](https://pmc.ncbi.nlm.nih.gov/articles/PMC11145179/). En LUSC, los autores asociaron la carga de neoantígenos clonales expresados con unión predicha a HLA íntegro con la comunidad C9 de células B y plasmáticas (modelo mixto, p < 0,03). Esta comunidad era más frecuente en regiones con exclusión de linfocitos y macrófagos. La asociación con la comunidad de células T y macrófagos correspondió al adenocarcinoma. No se puede deducir una relación causal entre carga clonal y exclusión a partir de estas asociaciones.

**Reanálisis de ATLAS.** S2 aporta etiquetas regionales y disponibilidad del análisis de neoantígenos. No usamos esa disponibilidad como recuento. De 54 regiones tumorales escamosas en 24 personas se excluyen cuatro sin clase y dos indeterminadas. Las 48 restantes proceden de 23 personas. S4 aporta medianas de CD8 por compartimento y clase. No dividimos medianas para simular un cociente individual.

Para una persona con N regiones clasificadas y E con exclusión, la probabilidad de detectar al menos una al elegir k sin reemplazo es `1 − C(N−E,k)/C(N,k)`. Promediamos las probabilidades con igual peso por persona entre quienes tienen al menos dos regiones. La comparación conserva el mismo grupo para todas las estrategias.

| Selección | Personas con varias regiones | Patrones discordantes | Una región | Dos regiones | Todas | Discordancia de dos regiones al azar |
|---|---:|---:|---:|---:|---:|---:|
| Todas las clasificadas | 11 | 7 | 25,8 % | 40,9 % | 54,5 % | 45,5 % |
| Imagen paninmune y análisis de neoantígenos con datos de HLA | 9 | 6 | 28,7 % | 44,4 % | 55,6 % | 50,0 % |

Al condicionar a las seis personas con exclusión en al menos una región, la probabilidad media de omitirla con una sola es 52,8 %. Al retirar a una persona por turno varía entre 48,3 % y 63,3 %. Es sensibilidad al muestreo de las regiones disponibles. Las muestras no cubren todo el tumor y este rango no es un intervalo de confianza ni una tasa de error clínico. En la selección restringida hay 35 regiones clasificadas de 17 personas, cinco con varias regiones y exclusión. La omisión media es 48,3 %.

En las regiones con clase y estado de pérdida de heterocigosidad en HLA conocidos, 5 de 13 personas con alguna pérdida y 3 de 7 sin pérdida observada tenían exclusión en algún sitio. Estos recuentos dependen de cuántas regiones se estudiaron. La pérdida y la exclusión pueden ocurrir en regiones diferentes. No se ha estimado una interacción.

## 2 · Vecindades celulares en tejido quirúrgico

[Monkman y cols.](https://doi.org/10.1186/s12967-024-05035-8) · [Matriz CODEX, Zenodo, CC BY 4.0](https://zenodo.org/records/10258578) · [Aung y cols., datos suplementarios 2](https://doi.org/10.1038/s41588-025-02351-7). ATLAS calculó nuevas medidas a partir de las anotaciones y coordenadas publicadas. Las dos publicaciones aportan partes de la misma serie UQTMA-4301 y cuentan como una sola fuente para este análisis.

Se enlazaron las 36 muestras de la matriz de 210 945 células con coordenadas únicas de la tabla clínica, con 36 códigos de muestra distintos. Se exigieron inmunoterapia documentada, estadio IV al tratamiento y etiqueta de respuesta disponible. Se conservaron 30 muestras, 11 con respuesta y 19 sin ella. Tras retirar artefactos quedaron 184 369 células y 10 847 con la etiqueta CD8 Cells. La muestra quirúrgica es anterior al tratamiento de la recaída y puede diferir biológicamente de la metástasis. El estadio al tratamiento no establece estadio IV inicial. Se usa la etiqueta de los autores sin interpretar su duración ni asumir respuesta RECIST confirmada.

En cada muestra calculamos la fracción de células tumorales entre las k vecinas más cercanas, omitiendo la propia célula y distribuyendo el peso entre empates a igual distancia en el borde. Para cada persona se restaron las medias de dos poblaciones. El primer contraste compara CD8 frente al conjunto de células no tumorales, que incluye los CD8. El segundo compara CD8 por encima de la mediana local de señal CD107a frente al resto de CD8. Las diferencias están en puntos porcentuales. Este marcador de tinción no demuestra degranulación funcional y la vecindad geométrica no sustituye una máscara de tumor y estroma.

| Contraste con 10 vecinas | Mediana con respuesta | Sin respuesta | Delta de Cliff e intervalo del 95 % | q |
|---|---:|---:|---:|---:|
| CD8 frente al contexto no tumoral | −0,59 | 0,78 | −0,062 [−0,483, 0,349] | 0,8566 |
| CD107a alto frente al resto de CD8 | −4,42 | −0,58 | −0,359 [−0,732, 0,053] | 0,6630 |

Se estimó la diferencia entre las probabilidades de que el valor de quien responde sea mayor o menor que el de quien no responde. Se remuestrearon personas por grupo 5 000 veces y se permutaron etiquetas sobre rangos 19 999 veces, con semilla 20407. Ajuste Benjamini–Hochberg de dos contrastes por tres escalas (5, 10 y 20 vecinas). La sensibilidad sin la muestra con menos de 20 CD8 conserva deltas de −0,074 y −0,316 para k = 10. Los 11 casos escamosos se presentan juntos porque un grupo tiene menos de cinco. El tamaño y los intervalos amplios impiden descartar efectos relevantes.

## 3 · Respuesta excepcional y granzima B

[Parra y cols., Lung-MAP S1400I, figura 2 y tabla S7](https://pmc.ncbi.nlm.nih.gov/articles/PMC11016892/). LUSC metastásico previamente tratado con nivolumab o nivolumab más ipilimumab en el ensayo. Los autores exigieron al menos 18 meses sin progresión y supervivencia hasta el mes 24 para el grupo excepcional. El otro grupo sobrevivió más de un mes y presentó progresión y muerte dentro de seis meses. De los 11 y 44 casos originales, respectivamente, 8 y 21 tenían inmunofluorescencia para esta comparación.

La mediana intratumoral de CD3+ CD8+ GZB+ fue 3,62 frente a 0 células/mm². ATLAS transcribió las 17 filas en tumor, estroma y tejido total y aplicó Benjamini–Hochberg a los 51 valores p publicados, redondeados. El mínimo ajustado fue 0,34971. Esta sensibilidad retrospectiva depende de la familia elegida. No invalida el hallazgo descriptivo ni prueba ausencia de efecto. No hay cruce público suficiente con TPS, carga clonal y duración desde la respuesta.

## 4 · Exclusión y TPS negativo

[Guegan y cols., tabla S2](https://doi.org/10.1038/s41392-026-02980-2). Se mantuvieron por separado las series de descubrimiento y validación interna sin solapamiento del mismo estudio. Los autores clasificaron los patrones por distribución de CD8 con un umbral del 2 %. Los denominadores incluyen distintas histologías y tratamientos.

| Serie | Desierto | Excluido | Infiltrado |
|---|---:|---:|---:|
| Respuesta objetiva en descubrimiento | 10/50 | 24/63 | 18/31 |
| Respuestas posibles en TPS < 1 % documentado | 0–10 de 36 | 0–24 de 35 | 0–10 de 10 |
| Respuesta objetiva en validación | 15/47 | 13/30 | 23/40 |
| Respuestas posibles en TPS < 1 % documentado | 0–15 de 20 | 0–7 de 7 | 0–5 de 5 |

Si hay R respuestas y T casos negativos entre N personas, el cruce está entre `max(0,R+T−N)` y `min(R,T)`. Se usaron recuentos publicados y se mantuvieron fuera de T los ocho TPS desconocidos de validación. Son límites de compatibilidad con esos totales. No corresponden a tasas observadas del subgrupo ni a intervalos estadísticos.

## 5 · Protocolo para un contraste directo

**Población principal.** Se mantiene el criterio de [v1.1](CONJUNTO.md). LUSC, estadio IV al diagnóstico, TPS basal cuantificado < 1 %, primera línea de pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel. Entre respuestas completas o parciales confirmadas por RECIST 1.1, comparamos duración superior a 24 meses frente a progresión o muerte hasta el mes 24 inclusive. El reloj empieza con la primera evidencia de la respuesta luego confirmada. Censura hasta el mes 24 y duración ausente quedan sin resolver y se cuentan por separado. Este estimando está condicionado a haber respondido.

En **Analizar cohorte** se descargan dos plantillas CSV con coma como separador y punto decimal. Se admiten hasta 4 MB por archivo. La demostración usa 32 personas ficticias y 64 regiones. No contribuye a los resultados de los estudios.

- **Personas**. Una fila por persona, máximo 2 000. Usar la [plantilla molecular](MOLECULAR.md) con `row_id` numérico aleatorio y único, `stage=IV`, `tps_pct` medido, `line=1`, `regimen=407`, `histology=LUSC`, `baseline=1`, `response=CR` o `PR` y `neo` como recuento clonal basal. En `dor_months` y `dor_event` indicar meses y evento (1 para progresión o muerte, 0 para censura). Dejar ambos vacíos si se desconocen. Evitar registrar una medida ausente como cero.
- **Regiones**. Hasta 20 000 filas de la misma cohorte. Enlazar por `row_id`. Asignar `region_id` entero positivo único dentro de la persona. `baseline=1` incluye regiones previas al tratamiento, 0 las descarta. Indicar áreas positivas en `tumor_mm2` y `stroma_mm2`, recuentos CD3+ CD8+ en `tumor_cd8` y `stroma_cd8`, y el subconjunto CD3+ CD8+ GZB+ en `tumor_active_cd8`. Exigir zonas no solapadas de la misma lesión basal, segmentación revisada y unidades comparables. El programa no verifica estas condiciones biológicas.
- **Mediciones**. Sumar recuentos y áreas antes de calcular densidades por persona. El acceso CD8 es la densidad tumoral dividida entre la suma de las densidades tumoral y estromal. Sin CD8 en ambos compartimentos queda indefinido. La actividad es la densidad tumoral del subconjunto GZB+. Un acceso bajo indica predominio estromal relativo. Las dos medidas usan recuentos relacionados. Ninguna equivale por sí misma a las clases de TRACERx o Guegan.
- **Contraste**. Ordenar los tres marcadores entre todos los respondedores con mediciones completas, con rango promedio en empates. El mínimo de los tres rangos expresa la hipótesis conjunta y la media permite compensación. Se comparan estos dos índices y los tres componentes en las mismas personas. Se exigen cinco por grupo como mínimo operativo. Para cada delta, 2 000 remuestreos por grupo con puntuaciones fijas y 9 999 permutaciones bilaterales, semilla 4072026 y ajuste Benjamini–Hochberg sobre cinco pruebas. Estos intervalos son exploratorios y condicionados a los rangos observados.
- **Seguimiento**. Para cada cantidad k posible de respuestas prolongadas entre los casos pendientes, asignarlas a los k rangos más bajos o más altos produce los extremos del delta por la identidad de suma de rangos. Se toman los extremos globales. Esto cubre todas las asignaciones binarias sin inventar fechas. No resuelve sesgo por mediciones ausentes ni sustituye el análisis de supervivencia.
- **Exportación**. Los CSV contienen agregados. En el archivo local, `m,n` indican tamaños de grupo, `a,b` medianas, `low,high` intervalo por remuestreo y `lo,hi` límites por seguimiento. En Queensland, `sqMedian` resume los casos escamosos y `robust` excluye muestras escasas. La aplicación no conserva las filas ni las envía. Revisar la confidencialidad de grupos pequeños antes de compartir cualquier agregado.

**Decisión propuesta.** Primero solicitar al custodio de KEYNOTE-407 o de una serie equivalente los tamaños de la intersección, la cobertura de tejido y el seguimiento. El módulo descarga un borrador en inglés. No se envía automáticamente. Si hay cobertura, fijar antes del análisis el método de carga clonal, expresión y presentación por HLA, los compartimentos, el muestreo multirregional y los desenlaces. Evaluar en una segunda cohorte sin participantes compartidos, con ajuste por factores clínicos y censura, si añadir acceso y actividad mejora la estimación frente a carga clonal sola. Una asociación en tratados no prueba capacidad de seleccionar tratamiento.

## Reproducción

El navegador consume solo [agregados](spatial/summary.json). El [análisis Python](auditoria/spatial.py) conserva las cinco URL y sus huellas SHA-256 en el mismo orden que `digests`. Descarga solo entradas ausentes bajo `.local/spatial` y verifica cada archivo antes de usarlo. La transcripción de S7 es manual y el programa comprueba la huella del PDF. Las pruebas de navegador y el procesamiento local se describen en [Desarrollo](DESARROLLO.md).

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r spatial/requirements.txt
python -m unittest auditoria.test_spatial
python -m auditoria.spatial --check
```

Para regenerar el resumen ejecutar `npm run spatial` en ese entorno. Las pruebas de JavaScript comprueban los límites por enumeración exhaustiva en ejemplos con empates y la exclusión de registros incompletos. La prueba espacial de Python compara el índice de vecinos con distancias calculadas entre todos los pares en una cuadrícula sintética.
