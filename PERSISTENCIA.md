# ATLAS LUSC 3.0 · Persistencia clonal después del aclaramiento

16 de diciembre de 2026 · [Abrir el análisis](https://pescamill.github.io/atlas-lusc-public/#persistencia) · [Informe del proyecto](INFORME.md) · [Datos agregados](spatial/persistence.json) · [Propuesta de viabilidad para MSD](KEYNOTE-407-persistence.txt)

**El contraste principal aún no puede estimarse en las fuentes revisadas.** El calendario de KEYNOTE-407 no garantiza dos controles de plasma negativos después del basal y otras dos mediciones de los mismos clones después de confirmar el aclaramiento. En dos casos publicados de carcinoma escamoso con trayectorias distintas, volvieron a detectarse todos los clones seleccionados. Su frecuencia conjunta evolucionó en direcciones opuestas. Esto justifica distinguir presencia, abundancia y función.

## 1 · KEYNOTE-407 primero

En [Novello y cols., tabla A2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#tblA2), en el brazo de pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel, 95 personas tenían TPS < 1 %, 64 respondieron y seis mantuvieron la respuesta al menos cuatro años. No se publicó el cruce con ambos biomarcadores. El estudio permite estadio IV al ingreso y no permite separar aquí las recaídas de quienes ya tenían estadio IV al diagnóstico. Los [límites de v0.9](DURACION.md) acotan entre 6 y 31 las respuestas observadas superiores a 24 meses a partir de los márgenes de duración, con los supuestos allí descritos.

Revisamos las enmiendas públicas [407-05 de 2018, sección 7.1.3.4](https://cdn.clinicaltrials.gov/large-docs/35/NCT02775435/Prot_SAP_000.pdf#page=74) y [407-08 de 2022, sección 7.1.3.4](https://cdn.clinicaltrials.gov/large-docs/35/NCT02775435/Prot_SAP_001.pdf#page=75), además del [registro NCT02775435](https://clinicaltrials.gov/study/NCT02775435). Cotejamos visualmente las columnas del calendario inicial de la enmienda 08 en las páginas 55 y 57 del PDF.

| Muestra en la fase inicial | Ciclos programados, día 1 antes de la dosis | Al suspender | Interpretación |
|---|---|---|---|
| Plasma y suero de biomarcadores | 1 y 2 | Sí | Solo una segunda visita fija. Una extracción al suspender depende de la evolución y la tolerancia. |
| Sangre para ARN | 1, 2 y 5 | Sí | La disponibilidad de ARN no demuestra que haya repertorios TCR enlazados ni especificidad tumoral verificada. |
| Tejido tumoral | Selección inicial | Sin pareja fija en esas tablas | Se necesita vincular al conjunto de clones basales y comprobar su especificidad. |

La sección 7.1.3.6 contempla material remanente para investigación futura, sujeto a consentimiento. El protocolo describe planes. No determina qué se conservó, quién autorizó su uso, si hubo extracciones adicionales o si se superaron controles de calidad. Las muestras de farmacocinética y las de suspensión no se cuentan como visitas fijas de biomarcadores.

**Qué se puede acotar sin el cruce.** Para un número hipotético m de los 64 respondedores que superan todos los filtros, el solapamiento con los seis casos documentados de cuatro años está entre max(0, m + 6 − 64) y min(m, 6). Incluso si hubiera datos para 32, serían compatibles de cero a seis. Son límites de conjuntos, sin asumir muestreo aleatorio. El control interactivo no inventa un denominador de personas evaluables. El objetivo primario sigue siendo duración superior a 24 meses.

**Decisión práctica.** La [propuesta no enviada](KEYNOTE-407-persistence.txt) pide primero un inventario agregado, fechas relativas y disponibilidad conjunta por brazo. Si solo existen los tiempos del calendario público, evaluar el cambio molecular temprano por separado y reservar la pregunta longitudinal para una serie con visitas adecuadas. La comparación entre respondedores seleccionados no conserva la aleatorización.

## 2 · El experimento que sí permiten los datos abiertos

[Anagnostou y cols., Cancer Research, figura 2 y texto](https://pmc.ncbi.nlm.nih.gov/articles/PMC6432636/) · [Tablas S1–S18 en AACR Figshare](https://doi.org/10.1158/0008-5472.22422375.v1) · [Figuras S1 y S11](https://doi.org/10.1158/0008-5472.22422378.v1). Las tablas son de los autores, CC BY. ATLAS recalculó los agregados siguientes. No se trasladaron secuencias al visor, al CSV ni al repositorio.

Usamos las cinco series para las que los autores describen una respuesta sostenida o resistencia adquirida y hay frecuencias periféricas comparables en dos visitas. S1 confirma histología y estadio IV. S2 documenta las tomas de plasma, S3 identifica las visitas de sangre y S8 permite comprobar que existen plantillas productivas. En las tablas de frecuencias se sigue la misma fila a través de columnas. Las semanas cuentan desde el inicio del tratamiento, no desde la respuesta. La comparación usa la visita de respuesta indicada o su aproximación publicada y la última disponible. En S9 elegimos la semana 18 señalada en S13 de las **figuras** suplementarias y la 76. Las tablas S9 a S14 y las figuras con esos números son recursos distintos.

| Tabla | Histología y contexto publicado | Semanas | Clones redetectados | Suma de frecuencias en sangre, % | Cambio, puntos | Cambio omitiendo un clon por vez |
|---|---|---:|---:|---:|---:|---:|
| S9 | Escamoso, respuesta mantenida | 18 → 76 | 10/10 | 38,08 → 46,07 | +7,98 | +4,39 a +8,85 |
| S10 | Adenocarcinoma, resistencia | 8 → 37 | 7/8 | 7,93 → 1,62 | −6,31 | −6,27 a −2,31 |
| S11 | Adenocarcinoma, resistencia | 18 → 30 | 7/9 | 7,36 → 6,02 | −1,34 | −2,04 a +1,38 |
| S13 | Escamoso, resistencia | 44 → 110 | 48/48 | 50,93 → 32,79 | −18,14 | −20,20 a −1,02 |
| S14 | Adenocarcinoma, resistencia | 26 → 34 | 10/10 | 5,17 → 3,55 | −1,63 | −2,02 a −0,08 |

En S9 los diez clones estuvieron presentes en sangre basal y en las semanas 4, 18, 23, 30 y 76. El artículo registra aclaramiento de ctDNA en la semana 4 y respuesta completa radiológica en la 30. Que existan extracciones de plasma posteriores no acredita por sí solo negatividad en cada una. La semana 76 tampoco alcanza dos años desde la primera respuesta. En S13 faltó plasma basal. En S10 la mejor respuesta RECIST en S1 fue enfermedad estable y el tejido de referencia para los clones se obtuvo durante resistencia. Conservamos estos contrastes ilustrativos fuera de la prueba principal.

**Dos comprobaciones cambian la interpretación.**

- En S13 aumentaron 25 de 48 frecuencias individuales. Al excluir el clon que más cayó, el descenso agregado pasa de 18,14 a 1,02 puntos. En S11 incluso cambia el signo al omitir algún clon. Para cada fila se resta su contribución al cambio de la suma, sin renormalizar. El rango resultante mide influencia, no incertidumbre estadística.
- Contar cualquier valor positivo da redetección completa en ambos casos escamosos. Si se exige al menos 0,01 %, 0,1 % o 1 % en ambas visitas, en S9 se conservan 10/10 en cada umbral. En S13 se conservan 44/45, 25/32 y 7/8 respectivamente. El denominador es el conjunto que ya alcanzaba el umbral en la primera visita. Los umbrales son análisis de sensibilidad elegidos por ATLAS. No representan límites de detección validados.

Las series se seleccionaron por cambios de abundancia y evolución clínica. Las muestras no tienen profundidad ni intervalos uniformes, las frecuencias son relativas y los clones de un individuo están correlacionados. Una coincidencia con tejido tumoral puede incluir linfocitos sin reactividad antitumoral. Los encabezados de las tablas no bastan para demostrar especificidad funcional individual. No inferimos TPS, duración ni aclaramiento sostenido de campos ausentes. No calculamos significación, AUC ni efecto clínico con estos cinco casos. Tampoco asumimos independencia de otras publicaciones del mismo grupo.

[En v2.5](MEMORIA.md) se revisaron Murray, Hellmann, Ito, Pai, Schmid y Li. La serie clínica de Ito tiene dos muestras en solo dos de tres casos escamosos negativos y carece de la trayectoria conjunta. Murray aporta expansión del repertorio y ctDNA, con histología ausente de S1. Pai ofrece seguimiento de clones con ejemplos de especificidad y resistencia. Ninguna completa el cruce. Esta actualización dirigida no es una revisión sistemática ni descarta datos bajo acceso controlado.

## 3 · Prueba temporal en una cohorte autorizada

[Abrir Mi cohorte](https://pescamill.github.io/atlas-lusc-public/#persistencia) · [Código de análisis](src/clearance.ts)

Esta es una propuesta exploratoria para datos ya medidos. Las ventanas son decisiones de diseño de ATLAS, no visitas oficiales de KEYNOTE-407. A diferencia de v2.5, **ambas visitas de TCR deben ocurrir después del segundo plasma negativo**. Los filtros se fijan antes de comparar desenlaces.

1. Usa una fila por persona, sin identificadores clínicos, fechas, secuencias ni texto libre. Hasta 2 000 filas y 4 MB. Mantén las primeras 18 columnas de la [plantilla molecular](MOLECULAR.md) y usa un `row_id` entero único creado para el análisis. Separa con comas, usa punto decimal y deja vacíos los datos ausentes. El procesamiento ocurre en la pestaña.
2. Se selecciona `histology=LUSC`, `stage=IV` inicial, TPS medido de 0 a menos de 1, `line=1`, `regimen=407` y respuesta completa o parcial confirmada. El mínimo de neoantígenos de v2.5 no forma parte de esta pregunta. Prepara una sola cohorte y un solo brazo por análisis. Verifica tratamiento, histología, fechas, confirmación y calidad en origen.
3. Usa como tiempo cero la primera respuesta luego confirmada. `dor_months` y `dor_event` indican tiempo hasta progresión o muerte (1) o última evaluación (0). Para entrar se exige seguimiento en respuesta superior a seis meses. A supera 24 meses. B tiene evento después del sexto mes y hasta el 24 inclusive. Una censura después de seis meses y hasta el 24 inclusive es incierta. Las pérdidas hasta el mes seis y la falta de seguimiento se informan por separado.
4. Congela todas las exposiciones al mes seis. Escoge visitas según una regla anterior a conocer el desenlace, por ejemplo la más cercana al centro de cada ventana y, en empate, la anterior. El mes seis debe terminar antes de la evaluación posterior de duración. Estas reglas condicionan el análisis a seguir en respuesta a esa fecha. No permiten inferir el efecto en fracasos tempranos.

| Campo adicional | Definición exigida |
|---|---|
| `pre_positive` | ctDNA detectable antes del tratamiento, 1 sí, 0 no. Un basal indetectable no acredita aclaramiento. |
| `plasma_m1`, `positive_m1` | Mes real relativo entre 0,75 y 1,25, seguido del estado detectable 1 o indetectable 0. |
| `plasma_m3`, `positive_m3` | Mes real entre 2,75 y 3,25 y estado según el mismo criterio. Ambos controles deben ser negativos. |
| `rebound_to_m6`, `plasma_qc` | 1 indica nueva detección después del primer negativo y hasta el corte, 0 indica ausencia documentada de reaparición en los controles disponibles. Si se desconoce, deja vacío. Se exige calidad comparable de plasma (1). El aclaramiento observado no descarta señal entre visitas. |
| `specificity` | `verified` solo para un conjunto basal con especificidad tumoral sustentada por evidencia funcional independiente y previamente revisada. `linked` si solo existe coincidencia con el tumor. Se excluyen los conjuntos no verificados y los mixtos sin separación. El visor no valida por sí mismo la evidencia biológica. |
| `tcr_m4`, `tcr_m6`, `tcr_qc` | Meses reales entre 3,75 y 4,25 y entre 5,5 y 6,0, ambos inclusive. Calidad comparable de ambos controles, denominadores y profundidad revisados en origen (1). |
| `baseline_clones`, `both_late` | Total positivo del conjunto basal fijado antes del seguimiento y número de esos mismos clones detectados en ambas visitas posteriores al aclaramiento. No sumar recuentos de visitas. Una visita ausente no equivale a cero. |
| `freq_m4_pct`, `freq_m6_pct` | Sumas de frecuencias de todo el conjunto basal fijado, en porcentaje del repertorio productivo de cada visita. Opcionales para el contraste secundario. Incluir los ceros de ausencias medidas y evitar seleccionar el conjunto según el resultado. |

**Análisis.** Medida principal = 100 × `both_late` / `baseline_clones`. Secundaria = frecuencia en M6 menos frecuencia en M4 en puntos porcentuales. La unidad es la persona. Para cada variable se comparan las medianas y se calcula la probabilidad de superioridad (AUC) como (1 + δ de Cliff) / 2, con medio punto por empate. La dirección se mantiene fija. Se necesitan cinco personas con resultado conocido por grupo para mostrar el contraste. Este mínimo operativo no garantiza potencia estadística.

El [motor de rangos](src/markers.ts) aplica 2 000 remuestreos estratificados, intervalo percentil nominal del 95 %, 9 999 permutaciones bilaterales y ajuste de Benjamini–Hochberg entre pruebas estimables de la ejecución. Semilla 4072026. Sin modelo entrenado ni validación externa. Para cada posible número de censuras que acabaría en A, asignar a A los rangos inferiores o superiores da los extremos de AUC. Se toma el mínimo y el máximo globales y se comprueba contra enumeración exhaustiva en ejemplos con empates. No se imputan biomarcadores ausentes. Esos extremos no corrigen el sesgo por selección ni sustituyen el intervalo de confianza.

El ejemplo de 32 personas es completamente sintético. Las exportaciones separan ejemplo, datos públicos y resultados locales. Revisa los recuentos pequeños antes de compartir. Para una validación externa, fija ensayo, medidas, tiempos y criterios sin mirar desenlaces, evalúa pérdidas, profundidad, carga tumoral basal, exposición a corticoides y disponibilidad de visitas. Compara además frente al seguimiento por ctDNA solo en una serie independiente, con tiempo a evento y manejo de censura. No uses estos contrastes para decidir tratamiento.

## Reproducción

Desde la raíz con Python 3.12, curl y el [entorno de desarrollo](DESARROLLO.md).

```sh
python -m pip install -r spatial/requirements.txt
python -m auditoria.persistence --check
python -m unittest discover -s auditoria
npm run verify
```

[El script](auditoria/persistence.py) verifica SHA-256 de los dos protocolos y la hoja de cálculo, descargados a `.local/persistence/`. `npm run persistence` regenera el JSON. La clasificación clínica de las series procede de la lectura de las figuras y el texto. La comprobación automática verifica el calendario narrativo y los cruces de las hojas. La inspección visual del calendario es complementaria. El CSV público contiene recuentos del ensayo y sumas por tabla publicada, sin secuencias ni identificadores.
