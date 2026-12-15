// Secondary descriptive analysis of PFS among LUSC responders with WES.
// An earlier censor or equal times give no ordering of the two event times.
export function concordance(sample) {
  let wins = 0,
    pairs = 0;
  for (const a of sample) {
    if (!a.event) continue;
    for (const b of sample) {
      if (b.time <= a.time) continue;
      pairs++;
      if (b.score > a.score) wins++;
      if (b.score === a.score) wins += 0.5;
    }
  }
  return pairs ? { c: wins / pairs, pairs } : null;
}

export function follow(rows) {
  const cases = rows.filter((r) => r.squamous && ["CR", "PR"].includes(r.response) && r.pfs);
  return ["tmb", "clonal", "neo"].map((marker) => {
    const sample = cases
      .filter((r) => r.scores[marker] !== undefined)
      .map((r) => ({ ...r.pfs, score: r.scores[marker] }));
    const events = sample.filter((x) => x.event).length;
    const estimate = concordance(sample);
    if (!estimate || sample.length < 10 || events < 5) throw Error("Seguimiento insuficiente");
    let seed = 170407;
    function draw() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return sample[Math.floor((seed / 4294967296) * sample.length)];
    }
    const boot = Array.from({ length: 5000 }, () => concordance(sample.map(draw))?.c)
      .filter((v) => v !== undefined)
      .sort((a, b) => a - b);
    if (boot.length < 4900) throw Error("Revisar remuestreo");
    return {
      marker,
      n: sample.length,
      events,
      ...estimate,
      low: boot[Math.floor(boot.length * 0.025)],
      high: boot[Math.ceil(boot.length * 0.975) - 1],
    };
  });
}
