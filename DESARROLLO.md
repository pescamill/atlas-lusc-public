# Desarrollo y verificación

[Persistencia clonal v3.0 · Calendarios de KEYNOTE-407 y seguimiento de clones T](PERSISTENCIA.md#reproducción)

[Memoria inmune v2.5 · Datos longitudinales de Ito, Murray y Schmid](MEMORIA.md#reproducción)

[Organización inmune v2.4 · TLS maduras, señales espaciales y duración de la respuesta](INMUNIDAD.md#reproducción)

[Interacción v2.3 · Análisis de GSE292299, comparación interna de modelos y contraste aditivo](INTERACCION.md#reproducción)

[Mecanismos v2.2 · Presentación, barrera estromal y exclusión en cohortes públicas](MECANISMOS.md#reproducción)

[Resistencia v2.1 · Reconstrucción independiente de KEYNOTE-407 y contraste de BIP y SU2C-MARK](RESISTENCIA.md#reproducción)

[Inmunidad espacial v2.0 · Cuatro análisis, protocolo, dependencias y comprobación de fuentes](ESPACIAL.md#reproducción)

[Análisis conjunto v1.1 · Cohortes externas, neoantígenos y actividad inmune](CONJUNTO.md)

[Descubrimiento molecular v1.0 · Resultados de SU2C-MARK, método y reproducción](MOLECULAR.md)

[Patología computacional v0.5 · análisis de IGNITE y protocolo para vincular imágenes y respuesta](PATOLOGIA.md)

Para usar ATLAS basta con [abrir la aplicación web](https://pescamill.github.io/atlas-lusc-public/). Esta guía está dirigida a quienes quieran reproducir la auditoría, modificar el código o publicar una actualización.

## Preparar el proyecto

Se necesitan Node.js 22.18 o superior con npm, Python 3.11 o superior como `python3` y curl. Las pruebas de navegador usan Google Chrome con perfiles temporales.

```sh
npm ci --ignore-scripts
npm run datos
npm run verify
```

El comando `datos` descarga [cinco archivos externos](auditoria/joint.py) y el [suplemento de Ravi y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/#associated-data) de unos 194 MiB y comprueba su SHA-256. Los archivos quedan en `.local/`, fuera de Git. Para regenerar solo el análisis conjunto, usa `npm run joint`. `verify` comprueba tipos, ejecuta las pruebas de datos, genera la web con `npm run build` y prueba la aplicación. El indicador `private` del paquete previene una publicación accidental en npm.

## Motor de descubrimiento

Con la captura incluida, los siguientes comandos consultan el índice y ejecutan las reglas de la web, sin conexiones externas.

```sh
npm run screen
npm run screen -- DOR publicada
npm run screen -- NCT03631199
```

Para producir un corte nuevo tras preparar el proyecto, ejecuta `npm run discover` y después `npm run verify`. El primer comando **sustituye la captura local**. Revisa los cambios, las fichas y las cifras de control antes de publicar. Las fuentes remotas pueden cambiar. La web busca dentro de una versión congelada y no tiene actualización automática.

- [harvest.py](discovery/harvest.py) recupera hasta 500 referencias de PubMed por relevancia, hasta 200 ensayos y hasta 10.000 estudios del catálogo de cBioPortal. La búsqueda en este último filtra el nombre y el tipo de cáncer. El código conserva identificadores, títulos, URL, indicadores de texto y huellas. Los resúmenes y textos completos de las respuestas de las API se procesan en memoria.
- [audit.py](discovery/audit.py) comprueba los identificadores y los desenlaces de cada ensayo. Busca DOR y variantes de «duration of response» en el título de las medidas de resultados. Comprueba estado, cifra y denominador. Lee los diccionarios clínicos, repite la [auditoría MSK](discovery/msk.py) y calcula la disponibilidad conjunta en SU2C. El programa se detiene si hay discrepancias de cobertura. Una captura sin su auditoría correspondiente bloquea la compilación.
- [evidence.ts](src/evidence.ts) mantiene la revisión por fuente separada de la prioridad de lectura automática. El cribado de [screen.ts](src/screen.ts) no autoriza una fuente por coincidencia textual. Se requiere acceso, variables documentadas y un recuento verificado en la intersección. Las pruebas fijan controles de esta versión que se deben reevaluar en cada nueva revisión.
- [discover.ts](src/discover.ts) permite cambiar la pregunta, buscar y marcar referencias, evaluar datos autorizados en la pestaña y exportar recuentos. La página solo guarda identificadores de las marcas y las entradas del cuaderno en el navegador.

## Cómo llega la evidencia a la web

1. [trial.ts](src/trial.ts) contiene la transcripción de cifras agregadas de [Novello y cols.](https://doi.org/10.1200/JCO.22.01990), tabla A2 y figuras 1 y 2A. El visor genera sus propias representaciones.
2. [su2c.py](auditoria/su2c.py) selecciona los casos con histología escamosa, normaliza los campos de S1, comprueba la vinculación con S5 y elimina identificadores. Fuente de las tablas y licencia · [Ravi y cols.](https://doi.org/10.1038/s41588-023-01355-5) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
3. [aggregate.ts](src/aggregate.ts) calcula los recuentos de las 4.320 combinaciones de filtros. Para grupos de diez o más participantes incluye resúmenes y estimaciones en cinco plazos fijos. Agrupa recuentos positivos inferiores a diez como 1–9 salvo los pasos del recorrido de investigación ya publicado. El umbral es una decisión de presentación y no acredita precisión estadística ni anonimato.
4. [build.mjs](build.mjs) genera `docs/index.html` con los agregados, el código de la aplicación y las tipografías Inter y Source Serif 4 con sus licencias. La página bloquea las conexiones de datos mediante `connect-src 'none'`. Las filas clínicas, los tiempos individuales y el libro de cálculo quedan fuera del sitio.
5. Las pruebas comparan todas las combinaciones con el análisis original. Comprueban además URL compartibles, reentrada, cuaderno, archivos de prueba, impresión, CSV y diseño adaptable.

Para repetir la comprobación estadística adicional con SciPy y lifelines, usa un entorno de Python 3.12.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r tests/requirements.txt
.venv/bin/python tests/contraste.py
```

## Publicación

GitHub Pages sirve `docs/` de la rama `main`. Comprueba los archivos elegidos para el commit y la portada antes de enviar la actualización. Incluye el HTML recién generado. El sitio carece de backend de datos, cuentas y sincronización. El almacenamiento del navegador comparte origen con otros sitios bajo el mismo dominio. Evita introducir información sensible en el cuaderno y en los archivos de ejemplo.
