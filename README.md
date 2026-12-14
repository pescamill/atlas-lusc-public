# ATLAS LUSC

¿Cuánto dura la respuesta al tratamiento en el cáncer pulmonar escamoso? ATLAS LUSC permite explorar la evidencia publicada, comprobar los denominadores y detectar qué datos faltan para responder a una pregunta de investigación.

**[Abrir el visor](https://pescamill.github.io/atlas-lusc-public/)** · [Conocer el proyecto](https://pescamill.github.io/atlas-lusc-public/#proyecto) · [Método y preguntas abiertas](PROYECTO.md)

## Un recorrido de un minuto

1. Abre [la población completa de KEYNOTE-407](https://pescamill.github.io/atlas-lusc-public/#total/dor). En el brazo con pembrolizumab y quimioterapia respondieron 173 de 278 personas. El 30,6 % a dos años es una estimación entre quienes respondieron.
2. Cambia a [PD-L1 inferior al 1 %](https://pescamill.github.io/atlas-lusc-public/#neg/dor). Hay 64 respuestas entre 95 personas. El porcentaje de duración a dos años figura como «Sin dato» porque esta publicación solo desglosa por PD-L1 el plazo de cuatro años. [Tabla A2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#tblA2) y [figura 2A](https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#fig2).
3. Cambia el resultado, abre **Datos y método** y consulta la fuente. La dirección del navegador conserva la selección. Comparte el enlace, descarga un CSV o guarda la tabla en PDF con **Imprimir**.

[![Vista del ensayo con las dos ramas de tratamiento, tasas de respuesta y duración](visor.png)](https://pescamill.github.io/atlas-lusc-public/)

## Dos formas de usar ATLAS

| Función | Visor web | Plataforma local |
|---|---|---|
| KEYNOTE-407 por PD-L1 y desenlace | Sí | Sí |
| Exportar resultados con método y fuente | CSV e impresión | CSV, Markdown e impresión |
| SU2C-MARK | Recuentos agregados | Filtros y curvas con el suplemento |
| Importar una cohorte, guardar notas y reabrir análisis | — | Sí |

Para consultar solo los resultados sin conexión, pulsa **Usar sin conexión** al pie del visor. También puedes abrir el archivo [docs/index.html](docs/index.html) de una copia del repositorio. Las fuentes externas requieren internet.

## Uso local

Para construir la plataforma completa se necesitan Node.js 22.18 o superior con npm, Python 3.11 o superior como `python3` y curl. Desde la raíz del repositorio en macOS o Linux ejecuta lo siguiente.

```sh
npm ci --ignore-scripts
npm run datos
npm run build
```

Abre **ATLAS LUSC.html** en el navegador. El archivo funciona sin servidor. El comando `datos` descarga el [suplemento de Ravi y cols.](https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/#associated-data) de unos 194 MiB y comprueba su SHA-256. El proceso selecciona los casos escamosos y descarta los identificadores. El HTML local contiene campos por participante y debe permanecer fuera de la publicación.

- **Cohortes** muestra qué casos quedan tras cada filtro. **Importar CSV** ofrece una plantilla, un diccionario y validación de los diez campos.
- **Cuaderno** guarda los filtros, resultados agregados, huellas y notas en el almacenamiento del navegador, sin cifrado propio. Exporta una copia para conservarlos. Para repetir el análisis de un CSV vuelve a seleccionar el mismo archivo.
- **Fuentes** documenta el corte, las transformaciones y los límites de cada análisis.

Usa únicamente archivos anonimizados y autorizados. Revisa las notas y los grupos pequeños antes de difundir un resultado. Evita adjuntar datos individuales, historiales clínicos, capturas sensibles o datos de contacto a incidencias de GitHub.

## Verificación y desarrollo

El visor se construye por separado. Solo necesita las dependencias de npm. El código de compilación comprueba qué módulos lo integran y restringe la ejecución del JavaScript con una huella SHA-256. El sitio estático se sirve desde `docs/`.

```sh
npm ci --ignore-scripts
npm run build:visor
npm run test:visor
```

Para verificar también el explorador de cohortes, después de preparar los datos locales, ejecuta `npm run verify`. Las pruebas de navegador usan Google Chrome con perfiles desechables. Las pruebas de datos se pueden ejecutar por separado con `npm test`. El campo `private` de `package.json` evita publicar un paquete en npm.

El contraste estadístico opcional relee el suplemento y compara los cálculos con SciPy y lifelines. Se ha probado con Python 3.12.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r tests/requirements.txt
.venv/bin/python tests/contraste.py
```

## Fuentes y alcance

- [Novello y cols., 2023](https://doi.org/10.1200/JCO.22.01990) · KEYNOTE-407, tabla A2 y figuras 1 y 2A. Transcripción de cifras agregadas en [trial.ts](src/trial.ts). Los gráficos del visor se construyen a partir de esas cifras.
- [Ravi y cols., 2023](https://doi.org/10.1038/s41588-023-01355-5) · SU2C-MARK, tablas S1 y S5, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). La [auditoría](auditoria/su2c.py) normaliza campos, comprueba la vinculación de muestras y calcula los recuentos.
- Las fuentes tipográficas Inter y Source Serif 4 se incorporan con sus avisos de licencia en el HTML.

ATLAS LUSC es un proyecto de investigación descriptiva. Sus resultados se refieren a grupos y carecen de validación para orientar tratamientos o predecir la evolución de una persona.
