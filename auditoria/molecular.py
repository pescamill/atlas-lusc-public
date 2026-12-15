"""Join S1, S5, S18 and S20 locally. Only the aggregate report is distributable."""

import json
from math import isfinite
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from auditoria.su2c import SHA256, SOURCE, check, read_table

WES = "Harmonized_SU2C_WES_Tumor_Sample_ID_v2"
RNA = "Harmonized_SU2C_RNA_Tumor_Sample_ID_v2"
PERSON = "Harmonized_SU2C_Participant_ID_v2"


def extract(*, mechanisms=False):
    check(SOURCE)
    with ZipFile(SOURCE) as archive:
        strings = [
            "".join(s.itertext())
            for s in ET.fromstring(archive.read("xl/sharedStrings.xml"))
        ]

        def records(sheet, skip=0):
            header, *rows = read_table(archive, sheet, strings)[skip:]
            if len(set(header.values())) != len(header):
                raise ValueError("Encabezado ambiguo")
            return [{header[k]: v for k, v in row.items()} for row in rows]

        clinical = records(2, 2)
        if (
            len(clinical) != 393
            or len({r[PERSON] for r in clinical if r.get(PERSON)}) != 393
        ):
            raise ValueError("Participante faltante o duplicado")

        def assay(sheet, key, flag, expected, fields):
            measurements = {}
            ids = [r[key] for r in clinical if r.get(flag) == "1"]
            if (
                len(ids) != expected
                or len(set(ids)) != expected
                or any(bool(r.get(key)) != (r.get(flag) == "1") for r in clinical)
            ):
                raise ValueError("Enlace ambiguo en S1")
            for r in records(sheet):
                if not r[key] or r[key] in measurements:
                    raise ValueError("Muestra vacía o duplicada")
                vals = {name: float(r[col]) for name, col in fields.items()}
                if not all(
                    isfinite(v) and (key != WES or (v.is_integer() and v >= 0))
                    for v in vals.values()
                ):
                    raise ValueError("Escala molecular inesperada")
                measurements[r[key]] = vals
            if set(measurements) != set(ids):
                raise ValueError("Muestras sin correspondencia en S1")
            return measurements

        dna = assay(
            6,
            WES,
            "WES_All",
            309,
            {"tmb": "TMB", "clonal": "TMB_clonal", "neo": "Neoantigens_clonal"},
        )
        if mechanisms:
            alterations = assay(
                11,
                WES,
                "WES_All",
                309,
                {"loh": "HLA_LOH_present", "b2m": "B2M_altered"},
            )
            for key, values in alterations.items():
                if not set(values.values()) <= {0, 1}:
                    raise ValueError("Alteración genómica no binaria")
                dna[key].update(values)
        immune = assay(19, RNA, "RNA_All", 152, {"cyto": "Cytotoxic cells"})
        fields = {"ifng": "IFNG", "inflamed": "T Cell Inflamed"}
        if mechanisms:
            fields.update(mhc="MHC Class I", tgf="TGF-B", emt="EMT")
        curated = assay(21, RNA, "RNA_All", 152, fields)

    rows = []
    for r in clinical:
        scores = dna.get(r.get(WES), {}).copy()
        if RNA in r:
            qc = r["Pre-treatment_RNA_Sample_QC"]
            if qc not in ("Keep", "Flag"):
                raise ValueError("Control de calidad desconocido")
            if qc == "Keep":
                scores.update(immune[r[RNA]])
                scores.update(curated[r[RNA]])
        tps = float(r["PDL1_TPS"]) if "PDL1_TPS" in r else None
        if tps is not None and not 0 <= tps <= 1:
            raise ValueError("TPS fuera de escala")
        event, days = r.get("Harmonized_PFS_Event"), r.get("Harmonized_PFS_Days")
        if (
            (days is None) != (event is None)
            or event not in ("0", "1", None)
            or (days and int(days) < 0)
        ):
            raise ValueError("Seguimiento no válido")
        bor = r.get("Harmonized_Confirmed_BOR")
        if bor not in ("CR", "PR", "PD", "SD", "NE", None):
            raise ValueError("Respuesta inesperada")
        rows.append(
            {
                "adeno": r.get("Histology_Harmonized") == "Adeno",
                "squamous": r.get("Histology_Harmonized") == "Squamous",
                "iv": r.get("Initial_Stage") == "4",
                "tps": None if tps is None else 100 * tps,
                "first": r.get("Line_of_Therapy") == "1",
                "triplet": r.get("Agent_PD1")
                in (
                    "Pembrolizumab + Carboplatin + Paclitaxel",
                    "Pembrolizumab + Carboplatin + Nab-Paclitaxel",
                ),
                "response": bor,
                "pfs": None
                if days is None
                else {"time": int(days), "event": event == "1"},
                "dor": None,
                "scores": scores,
            }
        )
    if sum("ifng" in r["scores"] for r in rows) != 136:
        raise ValueError("Revisar control de calidad")
    return {"digest": SHA256, "rows": rows}


if __name__ == "__main__":
    print(json.dumps(extract(), allow_nan=False))
