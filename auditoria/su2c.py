"""Extract de-identified fields and independently reproduce the original funnel."""

import json
import subprocess
import sys
from hashlib import file_digest
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import TypedDict
from xml.etree import ElementTree as ET
from zipfile import ZipFile

SOURCE = Path(__file__).resolve().parents[1] / ".local/41588_2023_1355_MOESM3_ESM.xlsx"
SHA256 = "7d99a326b06859d6d0c8b0ff6eeef9aee62cdc214af366d04f7f5ff6f6f666d9"
URL = "https://pmc-oa-opendata.s3.amazonaws.com/PMC10181943.1/" + SOURCE.name
Record = dict[str, str]


def read_table(archive: ZipFile, number: int, strings: list[str]) -> list[Record]:
    sheet = ET.fromstring(archive.read(f"xl/worksheets/sheet{number}.xml"))
    rows = []
    for row in sheet.findall("{*}sheetData/{*}row"):
        values = {}
        for cell in row.findall("{*}c"):
            value = cell.findtext("{*}v")
            if value is not None:
                key = cell.attrib["r"].rstrip("0123456789")
                values[key] = strings[int(value)] if cell.get("t") == "s" else value
        if values:
            rows.append(values)
    return rows


class Follow(TypedDict):
    time: int
    event: bool


class Patient(TypedDict):
    stage: str | None
    tps: float | None
    line: int | None
    regimen: str | None
    smoking: str | None
    response: str | None
    tmb: bool | None
    pfs: Follow | None
    dor: None


class Dataset(TypedDict):
    kind: str
    total: int
    rows: list[Patient]
    digest: str


def check(path: Path) -> None:
    with path.open("rb") as file:
        if file_digest(file, "sha256").hexdigest() != SHA256:
            raise ValueError("El suplemento difiere de la versión auditada.")


def download() -> None:
    """Fetch only the public supplement, never replace a different local copy."""
    if not SOURCE.exists():
        SOURCE.parent.mkdir(exist_ok=True)
        with TemporaryDirectory(dir=SOURCE.parent) as folder:
            partial = Path(folder) / "su2c.xlsx"
            subprocess.run(
                ["curl", "-fSL", "--max-time", "300", URL, "-o", str(partial)],
                check=True,
            )
            check(partial)
            partial.rename(SOURCE)
    check(SOURCE)
    print("SU2C-MARK · SHA-256 verificado")


def extract() -> Dataset:
    check(SOURCE)
    with ZipFile(SOURCE) as archive:
        strings = [
            "".join(s.itertext())
            for s in ET.fromstring(archive.read("xl/sharedStrings.xml"))
        ]
        table = read_table(archive, 2, strings)
        molecular = read_table(archive, 6, strings)
    # Resolve the header rows of S1 and S5 before joining on tumour sample ID.
    cols = {name: key for key, name in table[2].items()}
    records = table[3:]
    ids = {r[cols["Harmonized_SU2C_Participant_ID_v2"]] for r in records}
    if len(ids) != len(records) or "" in ids:
        raise ValueError("Identificadores repetidos o vacíos.")
    tumor = "Harmonized_SU2C_WES_Tumor_Sample_ID_v2"
    s5 = {name: key for key, name in molecular[0].items()}
    sequenced = {r[cols[tumor]] for r in records if r.get(cols["WES_All"]) == "1"}
    measured = {r[s5[tumor]] for r in molecular[1:] if r.get(s5["TMB"])}
    if (
        measured != sequenced
        or len(measured) != len(molecular) - 1
        or len(measured) != 309
    ):
        raise ValueError("Revisar el enlace entre S1 y S5.")
    rows: list[Patient] = []
    for r in records:
        if r.get(cols["Histology_Harmonized"]) != "Squamous":
            continue
        stage = r.get(cols["Initial_Stage"])
        tps = r.get(cols["PDL1_TPS"])
        line = r.get(cols["Line_of_Therapy"])
        drug = r.get(cols["Agent_PD1"])
        days = r.get(cols["Harmonized_PFS_Days"])
        event = r.get(cols["Harmonized_PFS_Event"])
        if (days is None) != (event is None) or event not in ("0", "1", None):
            raise ValueError("Seguimiento incompleto.")
        if tps is not None and not 0 <= float(tps) <= 1:
            raise ValueError("Escala de TPS inesperada.")
        rows.append(
            {
                "stage": {
                    "4": "IV",
                    "3": "I-III",
                    "2": "I-III",
                    "1": "I-III",
                    None: None,
                }[stage],
                "tps": None if tps is None else float(tps) * 100,
                "line": None if line is None else int(line),
                "regimen": {
                    "Pembrolizumab": "pembro",
                    "Nivolumab": "nivo",
                    "Nivolumab + Ipilimumab": "nivo-ipi",
                    "Nivolumab + Gemcitabine": "other",
                    "Atezolizumab": "other",
                    None: None,
                }[drug],
                "smoking": {"0": "never", "1": "former", "2": "current", None: None}[
                    r.get(cols["Patient_Smoking_Status"])
                ],
                "response": r.get(cols["Harmonized_Confirmed_BOR"]),
                "tmb": r.get(cols[tumor], "") in measured,
                "pfs": None
                if days is None
                else {"time": int(days), "event": event == "1"},
                "dor": None,
            }
        )
    return {"kind": "su2c", "total": len(ids), "rows": rows, "digest": SHA256}


def audit() -> dict[str, int]:
    data = extract()
    sq = data["rows"]
    iv = [p for p in sq if p["stage"] == "IV"]
    measured = [p for p in iv if p["tps"] is not None]
    negative = [p for p in measured if p["tps"] is not None and p["tps"] < 1]
    first = [p for p in negative if p["line"] == 1]
    return {
        "Participantes únicos": data["total"],
        "Histología escamosa": len(sq),
        "Estadio IV al diagnóstico": len(iv),
        "TPS numérico": len(measured),
        "TPS < 1 %": len(negative),
        "Primera línea": len(first),
        "Esquema KEYNOTE-407 documentado": sum(p["regimen"] == "407" for p in first),
    }


if __name__ == "__main__":
    if sys.argv[1:] == ["--download"]:
        download()
    elif sys.argv[1:] == ["--json"]:
        print(json.dumps(extract(), allow_nan=False))
    else:
        for label, count in audit().items():
            print(f"{label:<34} {count:>3}")
