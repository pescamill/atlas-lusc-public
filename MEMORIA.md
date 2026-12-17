# ATLAS LUSC 2.5 · Memoria inmune y seguimiento

16 de diciembre de 2026 · [Abrir el módulo](https://pescamill.github.io/atlas-lusc-public/#memoria) · [Resultados agregados](spatial/memory.json) · [Reanálisis](auditoria/memory.py) · [Análisis de una cohorte](src/longitudinal.ts)

**¿Qué sostiene una respuesta de más de 24 meses?** Buscamos evidencia en carcinoma pulmonar escamoso (LUSC) metastásico con PD-L1 inferior al 1 %. Ninguna de las series revisadas enlaza en las mismas personas memoria T, persistencia de clonotipos, maduración de estructuras linfoides terciarias (TLS), ADN tumoral circulante (ctDNA) y duración desde la primera respuesta. En la serie metastásica de Ito solo tres casos coinciden en histología y PD-L1. Hay sangre pareada en dos.

**El hallazgo que merece una prueba independiente** es si, entre personas cuyo ctDNA ya se hizo indetectable y sigue así, la redetección de los mismos clones T vinculados al tumor distingue las respuestas que duran más de dos años. La persistencia por sí sola es insuficiente para demostrar control tumoral. La reaparición de señal molecular también puede ocurrir después de un aclaramiento inicial. Los datos públicos permiten estudiar fragmentos de esta hipótesis. El módulo incluye una comparación condicionada al aclaramiento mantenido para datos autorizados.

Este trabajo es exploratorio. El conjunto de fuentes es dirigido y no exhaustivo. No combinamos registros de estudios distintos ni usamos estos resultados para estimar el pronóstico de una persona.

## Qué podemos medir

| Fuente | Mediciones y población | Límite principal |
|---|---|---|
| [Ito, figuras 4 y 6](https://pmc.ncbi.nlm.nih.gov/articles/PMC13022356/) | Ocho adenocarcinomas con análisis unicelular pareado y una serie clínica de 70 cánceres pulmonares no microcíticos (CPNM) metastásicos | La serie clínica mide fenotipos en sangre. La duración de respuesta y la persistencia prolongada de clones individuales quedan abiertas. |
| [Murray, S1, S6 y S10](https://pmc.ncbi.nlm.nih.gov/articles/PMC10792359/) | 30 CPNM avanzados con trayectoria molecular. Seis con PD-L1 negativo. Hay datos del repertorio T en un subconjunto. | Falta histología en S1 y fecha de la primera respuesta. |
| [Schmid, figura 3d](https://pmc.ncbi.nlm.nih.gov/articles/PMC12484868/) | Tamaño de TLS en biopsia y resección de estadio IIIA | El tamaño y la madurez histológica son mediciones diferentes. |
| [Pai, figura 4](https://pmc.ncbi.nlm.nih.gov/articles/PMC10563767/) | Seguimiento clonal en tres CPNM metastásicos con respuesta mixta | Selección por resistencia focal y sin grupo comparador. |
| [Li, tabla 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC12463958/) | Centros germinales después del tratamiento en LUSC localmente avanzado | Biopsias fragmentadas y desenlace posquirúrgico. |
| [Hellmann, figura 4](https://pmc.ncbi.nlm.nih.gov/articles/PMC7299781/) | Vigilancia molecular en 31 personas seleccionadas por beneficio prolongado | Selección por supervivencia sin progresión y tiempos de extracción variables. |

Recalculamos resultados a partir de cinco suplementos de las tres primeras fuentes. Los datos de Pai, Li y Hellmann se citan como resultados publicados. Todas las cifras derivadas son de ATLAS salvo indicación expresa.

## 1 · ¿Se mantiene la señal molecular?

En [Murray](https://pmc.ncbi.nlm.nih.gov/articles/PMC10792359/), cruzamos la clasificación de aclaramiento de la fracción tumoral en plasma con el beneficio clínico a seis meses, definido como ausencia de progresión o muerte. Conservamos las categorías del estudio. Las primeras extracciones pueden ser posteriores al inicio del tratamiento.

| Trayectoria en S1 | Con beneficio a seis meses | Total |
|---|---:|---:|
| Aclaramiento en algún momento | 10 | 13 |
| Progresión molecular sin aclaramiento | 3 | 13 |
| Siempre indetectable | 4 | 4 |

Diferencia entre las dos primeras filas de **53,8 puntos porcentuales** con IC 95 % de 15,4 a 74,9 (Newcombe con límites de Wilson). Fisher bilateral p = 0,0169, q = 0,178. El intervalo es nominal. Los cuatro casos siempre indetectables quedan fuera del contraste. De los 13 con aclaramiento, seis tuvieron recrudescencia y uno emergencia de nueva señal. El seguimiento variable impide considerar permanentes los otros seis aclaramientos.

**La comprobación en respondedores cambia la lectura.** S1 contiene seis respuestas parciales y dos completas como mejor respuesta radiológica. Entre esas ocho personas, siete tuvieron evento de supervivencia libre de progresión (SLP) antes o al mes 24 y una quedó censurada. Ninguna documentó SLP superior a 24 meses. Falta duración desde la respuesta. Además, clasificar según toda la trayectoria puede usar información posterior al mes seis y favorecer a quienes permanecen en seguimiento. El contraste es retrospectivo.

[Hellmann y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC7299781/) seleccionaron 31 personas con SLP de al menos 12 meses y una muestra de vigilancia al menos seis meses después de iniciar tratamiento. De las cuatro con ctDNA detectable, cuatro progresaron. De las 27 con señal indetectable, dos progresaron. Es un recuento publicado con seguimiento desigual. No es una evaluación prospectiva a plazo fijo ni una estimación de curación.

## 2 · Repertorio T y persistencia de clones

En Murray comprobamos identificadores únicos dentro de S1 y S6 y dos tiempos ordenados en sangre por persona enlazada en S10. S6 y S10 contienen 54 personas cada una, con 53 identificadores comunes. S1 coincide con 19 en cada tabla por separado y con 18 en ambas. De las 18, 16 tienen trayectoria molecular clasificable. No corregimos los identificadores discordantes ni enlazamos por posición.

En S6 dividimos los clones con aumento significativo entre todos los de las tres categorías de cambio y comprobamos el porcentaje publicado. En S10 restamos la clonalidad inicial de la posterior. Se usa el máximo de pares válidos para cada comparación. El complemento sin clasificar en el visor se refiere a la unión de casos con alguna medida T y trayectoria clasificable.

| Con aclaramiento frente a sin aclaramiento | n | Medianas | δ de Cliff [IC 95 %] | q |
|---|---:|---:|---:|---:|
| Porcentaje de clones en expansión | 8 y 9 | 0,591 y 0,742 | −0,11 [−0,67, 0,47] | 0,815 |
| Cambio de clonalidad | 7 y 9 | −0,005 y −0,008 | −0,03 [−0,62, 0,56] | 0,941 |

La expansión global y el cambio de clonalidad no distinguieron con precisión los dos grupos. Los intervalos son compatibles con cambios en ambos sentidos. El visor también permite comparar según beneficio clínico dentro de esta selección. Ninguna de estas métricas identifica el mismo clon en varios controles.

[Pai y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC10563767/) sí rastrearon clonotipos. Hallaron 287, 137 y 438 clones CD8 observables en todos los tiempos de cada caso. En una persona el seguimiento alcanzó casi tres años. Son recuentos seleccionados por presencia continuada, sin denominador basal común y sin especificidad tumoral demostrada para todos. En una persona con progresión rápida persistieron clones con especificidad tumoral comprobada. Esto limita la interpretación de la mera presencia de clones como protección.

## 3 · Memoria y duración en sangre

En la figura 4F de [Ito](https://pmc.ncbi.nlm.nih.gov/articles/PMC13022356/) calculamos para cada muestra el porcentaje de células pTR-T en los grupos 3 y 8 del estudio, asociados a un perfil de memoria efectora con IL7R y TCF7. Sumamos los recuentos de los 15 grupos para reconstruir el denominador porque las filas de grupos vacíos pueden informar total cero. Las células posteriores comparten receptor con pTR-T basales. La unidad es la persona. **Siete de ocho aumentaron** tras la primera dosis, con cambio mediano de +10,0 puntos, p = 0,0703 y q = 0,246. Son adenocarcinomas, cuatro por categoría de respuesta. El resultado agrupado evalúa cambio temprano. No demuestra diferencias entre respondedores ni función de memoria a largo plazo.

Para la figura 6 validamos la coincidencia de clasificación, SLP, evento y CD38 en las 65 parejas de 70 casos. Identificamos 16 escamosos, 20 con PD-L1 inferior al 1 % y tres con ambas características. Los ausentes de PD-L1 quedan fuera del grupo negativo. En estos tres publicamos solo cobertura. Los marcadores pTR-T en sangre identifican células con posible reactividad tumoral. Usamos la diferencia numérica entre la segunda y la primera medición. CD38 puede reflejar activación y no es específico de memoria.

| CD38 positivo entre pTR-T basales | SLP > 730 días | Evento hasta el día 730 | Censura hasta el corte | δ [IC 95 %] | q |
|---|---:|---:|---:|---:|---:|
| Toda la serie metastásica | 7 · mediana 16,9 % | 58 · mediana 42,4 % | 5 | −0,65 [−0,89, −0,35] | 0,088 |
| Solo etiqueta de respondedor a seis meses | 5 · mediana 22,1 % | 13 · mediana 31,8 % | 3 | −0,48 [−1,00, 0,08] | 0,346 |

La diferencia se atenúa al restringir a respondedores según la etiqueta original `Responder(6M)`. Conservamos esa etiqueta sin reinterpretarla como respuesta RECIST confirmada. La SLP se cuenta desde el tratamiento. Al asignar los desenlaces desconocidos en ambos sentidos y variar los rangos, δ de CD38 va de −0,66 a −0,41 en toda la serie y de −0,59 a −0,29 en los respondedores. Esos extremos evalúan la incertidumbre del seguimiento observado. Los intervalos de confianza también reflejan variación entre muestras. En los 16 escamosos solo dos superaron 730 días sin progresión. No estimamos ese contraste.

## 4 · ¿Maduraron las TLS?

La figura 3d de [Schmid](https://pmc.ncbi.nlm.nih.gov/articles/PMC12484868/) contiene 13 pares con seguimiento, cinco sin tamaño evaluable en ambos momentos. Entre los ocho pares evaluables el tamaño medio aumentó en cinco y disminuyó en tres (p = 0,727, q = 0,815). Dos cambiaron de cero a positivo y uno de positivo a cero. Un valor ausente se conserva como ausente. La cantidad de tejido cambia entre biopsia y resección.

[Li y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC12463958/) midieron TLS con centro germinal en resecciones de tumores escamosos. En el subgrupo de 38 personas que recibieron hasta dos ciclos de quimioinmunoterapia neoadyuvante, el recuento bajo en regiones de mayor densidad se asoció con peor supervivencia libre de enfermedad (HR ajustada publicada 3,99, IC 95 % de 1,10 a 14,5). El intervalo es amplio y la fragmentación de las biopsias limita evaluar la transición. En la [serie de Peyraud de v2.4](INMUNIDAD.md) conocemos el estado basal de TLS maduras en cinco casos escamosos negativos. En ninguna de estas series podemos atribuir la respuesta excepcional metastásica a maduración.

## Protocolo para una cohorte autorizada

En **Mi cohorte**, descarga la plantilla de v2.5. Una fila por persona, hasta 2 000 filas y 4 MB, separadas por comas, con punto decimal. No incluyas identificadores clínicos, fechas, texto libre ni secuencias. Mantén vacíos los datos desconocidos. El archivo se procesa en la pestaña. Los resultados agregados pueden incluir celdas pequeñas. Revisa el riesgo de identificación antes de compartirlos.

1. Conserva las primeras 18 columnas de la [plantilla molecular](MOLECULAR.md). Crea un `row_id` entero positivo único para este análisis. Se selecciona `histology=LUSC`, `stage=IV` inicial, `tps_pct` medido inferior a 1, `line=1`, `regimen=407` y `response` CR o PR confirmada. El esquema es pembrolizumab, carboplatino y taxano. Esta definición estricta excluye recaídas tras diagnóstico en estadios anteriores. El mínimo opcional de neoantígenos clonales requiere `baseline=1` y `neo` válido.
2. `dor_months` empieza en la primera respuesta luego confirmada. `dor_event` vale 1 ante progresión o muerte y 0 para censura. Deja ambos vacíos si faltan. El análisis exige respuesta aún vigente después del mes seis. El grupo A supera 24 meses. El grupo B tiene evento después del mes seis y hasta el 24 inclusive. La censura hasta el mes 24 deja el desenlace abierto. Este diseño condiciona la pregunta a haber llegado en respuesta al corte. Excluye fracasos tempranos.
3. La muestra basal precede al tratamiento. M1 y M6 se refieren a uno y seis meses desde la primera respuesta. Define ventanas antes del análisis y cierra los predictores al mes seis. Verifica tiempos y calidad en origen. La plantilla no incluye fechas y no puede comprobarlos. Selecciona muestras comparables con criterios independientes del desenlace.

| Columnas adicionales | Registro y cálculo |
|---|---|
| `memory_pre_pct`, `memory_m6_pct` | 0 a 100. Mismo fenotipo de memoria entre células T vinculadas al tumor, denominador y compartimento en ambas muestras. Cambio en puntos porcentuales. |
| `tracked_tcr`, `shared_m1_m6` | Número de clonotipos basales vinculados al tumor y número de ese mismo conjunto detectado tanto en M1 como en M6. Porcentaje compartido sobre total basal positivo. Deja el numerador vacío si falta un control. Ajusta por profundidad en origen y documenta cómo se atribuyó especificidad. |
| `tls_pre`, `tls_m6`, `same_lesion` | A ausente tras evaluación adecuada, I inmadura, M madura con centro germinal según revisión patológica predefinida. Lesión igual 1 o distinta 0. Entre lesiones iguales con I inicial y evaluación posterior, se mide transición a M. Una muestra insuficiente queda vacía. El cambio de estado de la lesión no demuestra evolución de una estructura individual. |
| `ctdna_pre`, `ctdna_m1`, `ctdna_m6` | 1 detectable y 0 indetectable con sensibilidad comparable. Exige tres evaluaciones. Se distingue señal siempre indetectable, nueva, persistente, aclaramiento tardío, reaparición y aclaramiento mantenido. Entre detectables basales se compara la proporción con ambos controles negativos. |

El quinto contraste evalúa la fracción de clones persistentes **dentro de quienes tuvieron aclaramiento mantenido**. Los denominadores cambian por medición. Es un análisis condicional exploratorio, sujeto a selección y confusión. No estima un efecto causal o una interacción. El ejemplo de 32 personas es sintético.

## Estadística y límites

Se requieren cinco personas por grupo para estimar contrastes. δ de Cliff mide la probabilidad de que A tenga mayor valor menos la inversa. Para indicadores binarios equivale a diferencia de proporciones. El análisis público usa intervalos percentiles del 95 % con 5 000 remuestreos por grupo y pruebas bilaterales de rangos con hasta 19 999 permutaciones, semilla 21407. Para cambios pareados usamos signos bilaterales sin empates. La familia de 21 pruebas incluye 14 de la serie clínica de Ito, una de su subestudio, cinco de Murray y una de Schmid. Ajustamos los valores p redondeados a seis decimales con Benjamini–Hochberg. **Ninguna alcanzó q < 0,05.** Los contrastes se solapan y se eligieron de forma exploratoria. La ausencia de significación deja incertidumbre sobre el tamaño y la dirección del efecto.

El análisis de la pestaña utiliza el [motor molecular](src/markers.ts) con 2 000 remuestreos y 9 999 permutaciones, semilla 4072026 y ajuste separado de los contrastes estimables en cada ejecución. No ajusta por múltiples elecciones del usuario. El seguimiento incompleto puede sesgar los resultados. Una validación independiente debería fijar ventanas y contrastes antes del acceso, documentar pérdidas, evaluar sensibilidad a censura informativa y considerar carga tumoral inicial, tratamiento, exposición a corticoides y calidad de las muestras.

**Próxima comprobación para [KEYNOTE-407](KEYNOTE-407-validation.txt).** Averiguar primero cuántas respuestas confirmadas en cada brazo y estrato de TPS conservan fechas de seguimiento, plasma y muestras de células inmunitarias en ventanas compatibles. Verificar por separado disponibilidad de tejido seriado de la misma lesión. Si faltan biopsias pareadas, mantener la madurez basal como pregunta independiente. No se solicitó acceso ni se asumió disponibilidad de material.

## Reproducción

Desde la raíz del repositorio, con Python 3.12, curl y el [entorno de desarrollo](DESARROLLO.md).

```sh
python -m pip install -r spatial/requirements.txt
python -m auditoria.memory --check
python -m unittest discover -s auditoria
npm run verify
```

El [script](auditoria/memory.py) obtiene los cinco suplementos públicos de PubMed Central en `.local/memory/` y verifica SHA-256. Usa las hojas 10, 15 y 16 de Ito, S1, S6 y S10 de Murray y la hoja 3 de Schmid. `npm run memory` regenera [los agregados](spatial/memory.json) y `--check` comprueba su igualdad byte por byte. El CSV público exporta medidas numéricas del reanálisis y recuentos publicados de vigilancia. Los suplementos y registros individuales quedan fuera de la publicación.
