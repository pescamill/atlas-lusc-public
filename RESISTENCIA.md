# ATLAS LUSC 2.1 · Progresión pese a una carga alta de neoantígenos clonales

15 de diciembre de 2026 · [Abrir la investigación](https://pescamill.github.io/atlas-lusc-public/#resistencia) · [Resultados agregados](spatial/resistance.json) · [Propuesta para MSD](KEYNOTE-407-validation.txt)

**Los análisis disponibles no permiten atribuir la resistencia a la exclusión espacial.** En el estudio con medición directa de CD8, el exceso de progresión observado en la primera serie se redujo considerablemente en la segunda. En otra cohorte, un indicador indirecto basado en ARN no distinguió claramente la progresión en el estrato de carga clonal alta. KEYNOTE-407 permite acotar la población donde convendría realizar la prueba directa.

## Qué pregunta responde cada análisis

| Fuente | Qué coincide en las mismas personas | Qué falta |
|---|---|---|
| KEYNOTE-407 | Brazo, TPS, carga mutacional total y respuesta objetiva en la figura publicada | Recuento clonal, distribución CD8 y progresión separada de estabilidad y casos no evaluables |
| BIP | Localización de CD8 y progresión por grupo | Cruce con neoantígenos clonales, LUSC y TPS negativo |
| SU2C-MARK | Carga clonal, ARN y mejor respuesta | Localización medida y casos suficientes del perfil objetivo |

La pregunta principal exige LUSC en estadio IV al diagnóstico, TPS basal medido inferior al 1 %, primera línea de pembrolizumab con carboplatino y paclitaxel o nab-paclitaxel, y tejido basal vinculado. Separamos la progresión como mejor respuesta (PD) de la enfermedad estable (SD) y de una respuesta completa o parcial (CR/PR). El desenlace es una aproximación operativa. La [definición clínica de resistencia a quimioinmunoterapia de SITC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10016262/) requiere información adicional sobre exposición y tiempo. La [duración excepcional entre respondedores](ESPACIAL.md) es otra pregunta. Restringir esta investigación a quienes respondieron eliminaría de entrada los casos con PD.

## 1 · KEYNOTE-407 como primera opción

[Garassino y cols., tabla 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC9923193/) · [Suplemento, figuras 1B, 2B y 3B](https://pmc-oa-opendata.s3.amazonaws.com/PMC9923193.1/mmc1.pdf) · [NCT02775435](https://clinicaltrials.gov/study/NCT02775435).

En el corte del 9 de mayo de 2019, 559 personas fueron aleatorizadas, 544 tenían muestra enviada, 516 tenían ADN suficiente, 313 tenían exoma evaluable y 312 entraron en el análisis de carga mutacional. La figura 1B indica 285 con muestra normal emparejada para el análisis por gen. La tabla 1 informa 111 personas con TPS negativo entre las 312, frente a 194 en el ensayo completo. La suma de sus tres categorías de TPS en la columna de 312 es 311. La tabla indica cero no evaluables en esa columna. No asignamos la observación discordante a ningún TPS.

**Reconstrucción exploratoria de la figura 2B.** Contamos marcas vectoriales del PDF. Cada círculo azul relleno indica respuesta y cada cuadrado rojo indica ausencia de respuesta según la leyenda. Se omiten leyendas y contornos dobles. Dos marcas superpuestas se cuentan por separado. Se usa el centro de cada símbolo en relación con las líneas de 1 % y 175 mutaciones por exoma. El primer nivel negativo está una unidad de TPS a la izquierda de la línea de 1 %. Se incluye en el estrato alto un punto de control sobre la línea de 175. En el subgrupo negativo ningún punto toca esa línea.

| Brazo | TPS | Respuesta con tTMB ≥ 175 | Respuesta con tTMB < 175 |
|---|---|---:|---:|
| Pembrolizumab + quimioterapia | Todos los puntos | 43/73 | 45/70 |
| Placebo + quimioterapia | Todos los puntos | 40/89 | 31/79 |
| Pembrolizumab + quimioterapia | < 1 % | 16/28 (57,1 %) | 17/25 (68,0 %) |
| Placebo + quimioterapia | < 1 % | 13/31 (41,9 %) | 15/27 (55,6 %) |

Son cifras inferidas del gráfico, pendientes de confirmación por el custodio. Se recuperaron 143 y 168 símbolos por brazo. La figura 3B usa 80 controles con carga menor. Los cuatro numeradores reconstruidos reproducen las tasas publicadas redondeadas al usar los denominadores de 3B. Las 53 y 58 marcas negativas suman 111. Dos lectores independientes del mismo PDF reproducen los 16 recuentos. Esto verifica la extracción, sin constituir una réplica clínica.

En el brazo experimental negativo la diferencia de respuesta entre carga alta y menor es −10,9 puntos porcentuales (IC 95 % de −34,2 a 14,7). En control es −13,6 (−36,5 a 11,5). El recuento prioritario para verificar con MSD es **12 de 28** con carga mutacional alta y sin respuesta objetiva en el brazo experimental. No sabemos cuántos tuvieron PD, cuántos tenían muchos neoantígenos clonales ni cuántos mostraban exclusión. Los cortes y subconjuntos difieren del [seguimiento a cinco años](https://doi.org/10.1200/JCO.22.01990). No se imputa duración ni se intentan enlazar puntos con otros gráficos.

## 2 · Medición directa de exclusión en BIP

[Guegan y cols., figura 1 y tabla S2](https://doi.org/10.1038/s41392-026-02980-2). Analizamos dos series sin solapamiento del mismo estudio. Incluyen diversas histologías de cáncer pulmonar no microcítico y tratamientos con inmunoterapia con o sin quimioterapia. Usamos el recuento de PD publicado por patrón y mantuvimos el desierto separado.

| Serie | PD en excluido | PD en infiltrado | PD en desierto | Diferencia excluido menos infiltrado, puntos e IC 95 % |
|---|---:|---:|---:|---:|
| Descubrimiento | 26/63 | 4/31 | 26/50 | 28,4 [8,8, 42,9] |
| Validación interna | 10/30 | 12/40 | 22/47 | 3,3 [−17,6, 24,8] |

El segundo contraste es impreciso y considerablemente menor. Un intervalo que cruza cero no demuestra ausencia de asociación y la diferencia entre ambas series requeriría su propio contraste. La aplicación permite revisar también PD más SD. El acceso público no permite estratificar esos recuentos por la carga clonal y el TPS de cada persona.

## 3 · Prueba indirecta en SU2C-MARK

[Ravi y cols., S1, S5 y S13](https://doi.org/10.1038/s41588-023-01355-5) · [Guegan y cols., S4](https://doi.org/10.1038/s41392-026-02980-2). El indicador es una construcción exploratoria de ATLAS. No se entrenó para predecir los desenlaces de SU2C. Tampoco se calibró contra imágenes de esas mismas personas.

1. Ordenamos los genes de S4 de BIP por p ajustada y símbolo, con p ajustada < 0,05. En cada dirección elegimos los primeros 20 con correspondencia única por símbolo en la tabla de TPM de SU2C. Usamos coeficiente negativo para el componente asociado con exclusión y positivo para el de infiltración. La lista está en [el informe numérico](spatial/resistance.json).
2. Calculamos para cada gen el rango medio de los empates entre las 136 muestras de ARN basal con control de calidad aceptado. Restamos 0,5 al rango y dividimos por 136. La puntuación es la media de los 20 rangos relativos de exclusión menos la media de los 20 de infiltración. Puede variar por composición celular, histología, pureza, plataforma o baja abundancia de linfocitos, incluso sin exclusión espacial.
3. Cruzamos las mediciones por participante dentro de SU2C. Los 309 exomas fijan la mediana de 57 neoantígenos clonales y el percentil 75 de 105 sin seleccionar por respuesta. Hay 66 personas con ambas mediciones y desenlace disponible. De las 36 en el estrato alto, nueve son LUSC y dos tienen TPS negativo entre todas las histologías. Ninguna reúne el perfil clínico completo. No trasladamos el umbral numérico al ensayo.
4. Calculamos el delta de Cliff de la puntuación entre PD y CR/PR/SD. Un delta positivo favorece valores mayores en PD. En el estrato de carga alta hubo 7 casos de PD frente a 29 y δ = 0,113 (IC 95 % de −0,320 a 0,547, p = 0,661, q = 0,826). En carga menor hubo 14 frente a 16 y δ = 0,250 (−0,188 a 0,643). La diferencia alta menos menor fue −0,137 (−0,713 a 0,470). No se observó una asociación claramente más intensa al aumentar la carga.
5. La aplicación presenta ambos componentes, el cuartil superior, la restricción por CD8A y las selecciones clínicas. La alternativa que agrupa PD y SD dio δ = 0,270 (−0,118 a 0,613). Se requieren al menos cinco por grupo para mostrar un efecto. Calculamos intervalos percentiles con 5 000 remuestreos de personas por grupo, puntuaciones fijas, y p bilaterales por 19 999 permutaciones de rangos (semilla 21407). Ajuste Benjamini–Hochberg de los cinco contrastes estimables. La diferencia de deltas usa remuestreo independiente por estrato y desenlace (semilla 211407).

Son comparaciones no ajustadas e hipótesis generadas con conocimiento previo de estas fuentes. No constituyen una prueba causal, un modelo pronóstico ni validación en LUSC negativo. La señal de ARN puede reflejar una respuesta inmunitaria escasa, sin informar si las células se acumulan fuera del tumor.

## 4 · Qué se necesita para validar la hipótesis

El [procedimiento de MSD](https://trialstransparency.msdclinicaltrials.com/pdf/ProcedureAccessClinicalTrialData.pdf) solicita una propuesta detallada y currículos del equipo, incluida bioestadística. Para biomarcadores requiere acordar un plan con sus especialistas. El análisis puede realizarlo el custodio o, si se aprueba, pueden habilitarse covariables derivadas en un entorno controlado. El [portal oficial](https://externaldatasharing-msd.com/) recibe solicitudes. **No se ha enviado la [propuesta](KEYNOTE-407-validation.txt) ni se ha obtenido acceso restringido.**

Primero se necesita conocer la disponibilidad conjunta de tejido, exoma, carga clonal, CD8 por compartimento y respuesta, incluida PD. Si hay material suficiente, fijar antes de acceder al desenlace el ensayo, la definición de clonalidad, el criterio de muestreo, los umbrales y la precisión necesaria. En la cohorte de carga alta, estimar la diferencia de riesgo de PD entre excluidos e infiltrados. Repetir en carga menor y estimar la diferencia entre ambos contrastes. El control aleatorizado debe evaluarse por separado para estudiar especificidad del tratamiento. Una relación en el brazo tratado no demuestra mediación.

### Importar una cohorte autorizada

El módulo ofrece dos formatos de CSV de hasta 4 MB. Los datos se procesan en la pestaña. Evitar identificadores personales. La aplicación no verifica la procedencia ni el método de laboratorio. El ejemplo es enteramente sintético.

- **Agregados**. Solo población elegible ya filtrada, seis filas por brazo. `arm` admite `407` y opcionalmente `control`. Cada combinación de `burden` (high, low) y `pattern` (excluded, infiltrated, desert) aparece una sola vez. Registrar personas en cuatro categorías disjuntas `pd`, `sd`, `cr_pr` y `unknown`. Incluir ceros reales. El análisis se detiene ante celdas vacías o suprimidas. Si el custodio exige supresión, solicitar un contraste autorizado dentro del entorno seguro.
- **Por persona**. Hasta 2 000 filas de la [plantilla molecular](MOLECULAR.md) ampliada con `tumor_cells,tumor_cd8,stroma_cells,stroma_cd8`. Registrar recuentos de células nucleadas totales y del subconjunto CD8 en nidos tumorales y estroma de la misma lesión basal. Sumar regiones sin solapamiento. Dejar vacíos los cuatro campos si falta tejido. `baseline=1` exige que ambas mediciones sean previas al tratamiento. `neo` es un recuento de neoantígenos clonales. Fijar en la pantalla un umbral entero positivo antes de analizar. El grupo alto incluye la igualdad. Se aplican los filtros clínicos de ATLAS al brazo experimental, con `regimen=407`. NE y respuesta ausente quedan sin clasificar.
- **Fenotipo operativo**. CD8 ≥ 2 % en nidos es infiltrado. Si es inferior al 2 % en nidos y alcanza el 2 % en estroma es excluido. Si ambos están por debajo se considera desierto. Confirmar segmentación, calidad y denominadores con patología. Solo los dos primeros patrones entran en el contraste.
- **Incertidumbre**. Diferencias de proporciones independientes con intervalo de Newcombe basado en Wilson al 95 %. Para el contraste de diferencias combinamos en cuadratura las distancias direccionales a los límites de los dos intervalos independientes. Es una aproximación exploratoria. Los límites por desenlace desconocido asignan cada caso pendiente al mejor y peor escenario por patrón. No cubren ausencia de tejido, sesgo de selección o confusión. Los intervalos de la figura 2B tampoco incluyen error de representación. No se estima un efecto con menos de cinco evaluables en cualquiera de los patrones comparados.
- **Exportación**. `delta`, `low` y `high` son el contraste y su intervalo, en fracciones para riesgos y respuestas, en escala delta para ARN. `min` y `max` representan límites por desenlaces desconocidos. La exportación local contiene agregados. Revisar riesgos de divulgación de grupos pequeños antes de compartir archivos.

## Reproducción

Con Python 3.12 y el entorno de [desarrollo](DESARROLLO.md), ejecutar lo siguiente.

```sh
python -m pip install -r spatial/requirements.txt
python -m auditoria.resistance --check
python -m auditoria.check_keynote
npm run verify
```

[El análisis](auditoria/resistance.py) verifica los SHA-256 del PDF de KEYNOTE-407, la tabla de BIP y el suplemento SU2C, en ese orden. Descarga los originales públicos ausentes en `.local`. [La comprobación independiente](auditoria/check_keynote.py) utiliza los contornos de PDFium en coordenadas de página, mientras el primer lector interpreta operaciones de dibujo en coordenadas de cada gráfico. La prueba depende de la versión exacta del suplemento. Para regenerar el agregado ejecutar `npm run resistance` con el entorno activado. La web no incorpora archivos originales, puntos individuales ni filas moleculares.
