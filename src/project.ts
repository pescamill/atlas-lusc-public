import { groups, responders, pct, trialURL, trialDOI } from "./trial.ts";
import { icon, link, title } from "./view.ts";
export const repo = "https://github.com/pescamill/atlas-lusc-public";
export const project = () => {
  const all = groups.total[0],
    neg = groups.neg[0];
  return (
    title(
      "El proyecto",
      "¿Qué sabemos a los 24 meses?",
      "ATLAS LUSC investiga cuánto dura la respuesta al tratamiento en cáncer pulmonar escamoso.",
    ) +
    `<div class="library project">
    <article class="panel wide focus">
      <div><div class="kicker">La pregunta</div>
      <h2>De quienes respondieron, ¿cuántos mantienen la respuesta más de dos años?</h2>
      <p>Estudiamos a personas con estadio IV al diagnóstico y menos del 1 % de células tumorales con expresión de PD-L1 (TPS). Nos interesa la primera línea con pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel.</p>
      <p>En KEYNOTE-407, la duración se mide desde la primera evidencia de respuesta confirmada hasta la progresión o la muerte. El ensayo documenta el estadio IV al ingreso, que también puede corresponder a una recaída.</p></div>
      <div class="comparison">
        <h3>Respuesta mantenida a 24 meses</h3>
        <p>Con pembrolizumab y quimioterapia</p>
        <div><span>Todos los niveles de PD-L1<small>${responders(all)} respondedores</small></span><b>${pct(all.dor.values[1])}</b></div>
        <div><span>PD-L1 &lt; 1 %<small>${responders(neg)} respondedores</small></span><b>Sin dato</b></div>
        <button class="text" data-act="subgroup">Ver el subgrupo ${icon("right")}</button>
      </div>
    </article>
    <section class="panel"><div class="kicker">01 &nbsp; / &nbsp; Ensayo aleatorizado</div><h2>KEYNOTE-407</h2>
      <p>De las ${neg.n} personas con PD-L1 inferior al 1 % asignadas a la combinación con pembrolizumab, ${responders(neg)} tuvieron una respuesta confirmada. Se documentaron ${neg.count48} respuestas de al menos cuatro años.</p>
      <p>La figura 2A estima la duración a dos años para el conjunto de respondedores de cada brazo. La tabla A2 desglosa los cuatro años por PD-L1. Para conocer el porcentaje a dos años en el subgrupo hace falta otra estimación.</p>
      <div class="refs">${link(`${trialURL}#tblA2`, "Tabla A2")}${link(`${trialURL}#fig2`, "Figura 2A")}${link(trialDOI, "Novello y cols.")}</div>
    </section>
    <section class="panel"><div class="kicker">02 &nbsp; / &nbsp; Cohorte observacional</div><h2>SU2C-MARK</h2>
      <p>Revisamos si una segunda fuente permite estudiar la misma pregunta. Cada fila conserva a quienes cumplen también los criterios anteriores.</p>
      <ol class="counts">${[
        ["Participantes de la cohorte", 393],
        ["Histología escamosa", 77],
        ["Estadio IV al diagnóstico", 29],
        ["PD-L1 medido", 16],
        ["PD-L1 inferior al 1 %", 3],
        ["Primera línea", 2],
        ["Esquema completo documentado", 0],
      ]
        .map(([step, n]) => `<li><span>${step}</span><b>${n}</b></li>`)
        .join("")}</ol>
      <p>El cero indica que ningún registro documenta los tres fármacos juntos. Además, falta la fecha de inicio de la respuesta.</p>
      <div class="refs">${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/", "Ravi y cols.")}${link(`${repo}/blob/main/auditoria/su2c.py`, "Reproducir recuentos")}</div>
    </section>
    <section class="panel wide"><div class="kicker">Próximo paso</div><h2>Medir la incertidumbre del subgrupo</h2>
      <p>Buscamos una estimación a los 24 meses con intervalo de confianza, personas en riesgo, eventos y censuras. Antes de estudiar biomarcadores habrá que comprobar la disponibilidad de muestras previas al tratamiento y de seguimiento suficiente.</p>
      <p>Explora los recuentos, guarda las selecciones en tu cuaderno y exporta los resultados si los necesitas. Tus notas permanecen en el navegador.</p>
      <div class="refs">${link(`${repo}/blob/main/PROYECTO.md`, "Método y preguntas abiertas")}<button class="text" data-act="exact">Probar los filtros ${icon("right")}</button>${link("https://clinicaltrials.gov/study/NCT02775435", "Registro del ensayo")}</div>
    </section>
  </div>`
  );
};
