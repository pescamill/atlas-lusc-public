# ATLAS LUSC · Informe de investigación hasta v3.0

16 de diciembre de 2026 · [Aplicación](https://pescamill.github.io/atlas-lusc-public/#persistencia) · [Métodos de v3.0](PERSISTENCIA.md) · [Resultados de v3.0](spatial/persistence.json)

## Qué sabemos

**Hay respuestas de años de duración en enfermedad escamosa metastásica con PD-L1 negativo. Aún no sabemos identificar qué personas las mantendrán.** Entre los 95 participantes con TPS inferior al 1 % del brazo de pembrolizumab con quimioterapia en [KEYNOTE-407](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#tblA2), 64 respondieron y seis documentaron al menos cuatro años de respuesta. El criterio de ATLAS es duración superior a 24 meses desde la primera respuesta luego confirmada. El número exacto con ese desenlace en el subgrupo estricto sigue sin publicarse en las fuentes revisadas.

## Lo que añade v3.0

Comprobamos los calendarios de dos enmiendas de KEYNOTE-407 y reconstruimos cinco trayectorias de frecuencia de clones T en una publicación independiente del ensayo. La pregunta principal exige que el aclaramiento de ADN tumoral circulante (ctDNA) se confirme antes de medir la persistencia de clones con especificidad tumoral demostrada.

| Dos ilustraciones de estadio IV escamoso en [Anagnostou y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6432636/) | Respuesta mantenida | Resistencia adquirida |
|---|---:|---:|
| Semanas desde inicio de terapia | 18 a 76 | 44 a 110 |
| Clones seleccionados redetectados | 10/10 | 48/48 |
| Frecuencia conjunta en sangre | 38,08 % a 46,07 % | 50,93 % a 32,79 % |
| Cambio en puntos porcentuales | +7,98 | −18,14 |
| Redetección con mínimo del 0,1 % en ambas visitas | 10/10 | 25/32 |

**Detectar todos los clones fue compatible con resistencia.** La abundancia conjunta cayó en las cuatro series publicadas con resistencia adquirida y aumentó en la de respuesta mantenida. Las cinco series fueron seleccionadas por los cambios observados. Los tiempos difieren y una sola caída explica gran parte del descenso de la segunda ilustración. Los umbrales cambian el denominador. No son una prueba predictiva. En ninguna de las dos se acreditan conjuntamente TPS negativo, aclaramiento sostenido, especificidad funcional y desenlace de ATLAS. [Tablas originales](https://doi.org/10.1158/0008-5472.22422375.v1) · [Comprobaciones y límites](PERSISTENCIA.md).

## Qué construimos y qué aprendimos

| Etapa | Resultado verificable | Pregunta pendiente |
|---|---|---|
| [Investigación clínica](INVESTIGACION.md) y [duración](DURACION.md) | En el cribado inicial, ninguna de 14 fuentes permitía medir directamente duración en el perfil estricto. Reconstruimos límites a partir de recuentos del ensayo. | Vincular las fechas de respuesta y censura con muestras reales. |
| [Patología computacional](PATOLOGIA.md) y [fotografías](FOTO.md) | En 26 personas, el rango mediano entre regiones a 50 µm fue de 5,77 puntos. Una foto permite explorar color y calidad. | Contrastar mediciones histológicas espaciales validadas con evolución clínica. Una fotografía de informe no estima respuesta. |
| [Genómica](MOLECULAR.md) y [cohortes externas](CONJUNTO.md) | En SU2C-MARK, la asociación de neoantígenos clonales con respuesta objetiva en CPNM negativo persistió al excluir los casos escamosos. | Verificar si la señal se mantiene en LUSC y si informa sobre duración. |
| [Inmunidad espacial](ESPACIAL.md), [resistencia](RESISTENCIA.md) e [interacción](INTERACCION.md) | Se evaluaron exclusión de CD8, presentación de antígenos y organización de fibroblastos. La interacción no mejoró el rendimiento al evaluar casos omitidos del entrenamiento. | Medir los mecanismos en la misma lesión y controlar el sitio de biopsia. |
| [Organización inmune](INMUNIDAD.md) | Tres de cinco casos escamosos negativos con estructuras linfoides maduras respondieron en S5 de Peyraud. | Saber cuánto duraron y si esas estructuras maduraron durante el tratamiento. |
| [Memoria y ctDNA](MEMORIA.md) | En una serie más amplia, 10/13 con aclaramiento y 3/13 sin él tuvieron beneficio a seis meses. En 7/13 reapareció señal. Ninguna de las 21 pruebas públicas alcanzó q < 0,05. | Separar un aclaramiento transitorio de uno mantenido y seguir los mismos clones. |
| [Persistencia clonal](PERSISTENCIA.md) | La aplicación comprueba la secuencia temporal, separa especificidad de coincidencia tumoral y calcula cuánto puede variar la separación entre grupos por censuras. | Datos enlazados con al menos dos controles de plasma y dos mediciones posteriores de TCR. |

Los estudios no se suman como si fueran una sola cohorte. Las cifras de distintos cortes, ensayos y desenlaces no son intercambiables.

## Próxima decisión de investigación

1. **KEYNOTE-407.** Verificar muestras adicionales, consentimiento y disponibilidad conjunta por brazo. El [protocolo](https://cdn.clinicaltrials.gov/large-docs/35/NCT02775435/Prot_SAP_001.pdf#page=75) contempla plasma en ciclos 1, 2 y al suspender. La suspensión puede estar ligada a progresión. Preparamos una [consulta para MSD](KEYNOTE-407-persistence.txt) sin enviarla.
2. **Si el calendario es insuficiente**, reservar el ensayo para duración y cambio molecular temprano. Seleccionar una cohorte con visitas seriadas y evidencia de especificidad funcional. No sustituir las mediciones ausentes con ARN global, carga mutacional o expansión del repertorio.
3. **Si hay datos suficientes**, fijar antes del análisis el conjunto basal de clones. Comparar su persistencia y por separado su frecuencia relativa en personas que permanecen en respuesta más de seis meses. Evaluar si aportan información adicional al ctDNA en una cohorte independiente.

## Plataforma

[Abrir ATLAS](https://pescamill.github.io/atlas-lusc-public/) en móvil o escritorio, sin instalación. En **Persistencia clonal → Prueba en mi cohorte** se puede descargar la plantilla, ensayar datos sintéticos y exportar estadísticas agregadas. Los CSV autorizados se analizan en la pestaña. Los ejemplos sintéticos no aportan evidencia clínica. El repositorio incluye [instrucciones de reproducción](DESARROLLO.md), pruebas y métodos. La herramienta es para investigación y no recomienda iniciar, cambiar ni suspender tratamiento.
