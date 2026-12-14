# Desarrollo y verificación

Para usar ATLAS basta con [abrir la aplicación web](https://pescamill.github.io/atlas-lusc-public/). Esta guía está dirigida a quienes quieran reproducir la auditoría, modificar el código o publicar una actualización.

## Preparar el proyecto

Se necesitan Node.js 22.18 o superior con npm, Python 3.11 o superior como `python3` y curl. Las pruebas de navegador usan Google Chrome con perfiles temporales.

```sh
npm ci --ignore-scripts
npm run datos
npm run verify
```

El comando `datos` descarga el [suplemento de Ravi y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/#associated-data) de unos 194 MiB y comprueba su SHA-256. Queda en `.local/`, fuera de Git. `verify` comprueba tipos, ejecuta las pruebas de datos, genera la web con `npm run build` y prueba la aplicación. El indicador `private` del paquete previene una publicación accidental en npm.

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
