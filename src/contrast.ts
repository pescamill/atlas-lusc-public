export function csv(name: string, source: object) {
  const lines = ["origen,grupo,medida,valor"];
  function visit(path: string, v: object) {
    for (const [k, x] of Object.entries(v)) {
      if (x === null || typeof x === "number")
        lines.push([name, path, k, x ?? "insuficiente"].join(","));
      else if (typeof x === "object") visit(`${path}/${k}`, x);
    }
  }
  for (const [k, v] of Object.entries(source)) if (v) visit(k, v);
  return `${lines.join("\n")}\n`;
}
