"""Public protocol audit and selected-set redetection in NSCLC. No sequence output."""

import argparse
import json
import re
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from pypdf import PdfReader

from auditoria import spatial, su2c
from auditoria.escape import rnd
from auditoria.resistance import require

ROOT = su2c.SOURCE.parent / "persistence"
CDN = "https://cdn.clinicaltrials.gov/large-docs/35/NCT02775435/Prot_SAP_"
SOURCES = {
    "000.pdf": (
        CDN + "000.pdf",
        "e8c364420c13f1422fa549ac23f86b55d3edd6328554a379e1de06cc5bb59e0f",
    ),
    "001.pdf": (
        CDN + "001.pdf",
        "99075d308f68a29907b52c65833ba2adf956353ec15f292b4362a0e5ce014889",
    ),
    "a.xlsx": (
        "https://ndownloader.figshare.com/files/39868614",
        "5f8c06650b2a35504f60adfc427a01f7847c4eece33b5fc74bc7f66b6ab5ebb5",
    ),
}


def source(name):
    url, digest = SOURCES[name]
    path = ROOT / name
    if not path.exists():
        ROOT.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=ROOT) as directory:
            tmp = Path(directory) / name
            subprocess.run(
                ["curl", "-fsSL", "--max-time", "120", url, "-o", str(tmp)], check=True
            )
            spatial.verify(tmp, digest)
            tmp.rename(path)
    spatial.verify(path, digest)
    return path


def protocol(name, page):
    pdf = PdfReader(source(name))
    body = " ".join(pdf.pages[page - 1].extract_text().lower().split())
    section = body.split("7.1.3.4")[-1].split("7.1.3.5")[0]
    times = re.findall(r"cycle[s]? ([0-9, and]+?) or at", section)
    visits = [list(map(int, re.findall(r"\d+", x))) for x in times]
    require(
        visits == [[1, 2, 5], [1, 2]]
        and section.count("discontinuation") == 2
        and "plasma, serum" in section
    )
    return {
        "sectionPage": page,
        "rnaCycles": visits[0],
        "plasmaCycles": visits[1],
        "discontinuation": 1,
        "sha256": SOURCES[name][1],
    }


def trajectory(before, after):
    require(len(before) == len(after) > 1)
    require(all(0 <= v <= 100 for v in before + after))
    require(sum(before) <= 100 and sum(after) <= 100)
    pairs = list(zip(before, after, strict=True))
    changes = [v - u for u, v in pairs]
    delta = sum(changes)
    return {
        "floors": {
            name: {
                "cut": cut,
                "initial": sum(u >= cut for u in before),
                "retained": sum(u >= cut and v >= cut for u, v in pairs),
            }
            for name, cut in [("hundredth", 0.01), ("tenth", 0.1), ("one", 1)]
        },
        "rows": len(pairs),
        "initial": sum(u > 0 for u in before),
        "retained": sum(u > 0 and v > 0 for u, v in pairs),
        "increased": sum(d > 0 for d in changes),
        "start": rnd(sum(before)),
        "end": rnd(sum(after)),
        "change": rnd(delta),
        "dropOneLow": rnd(delta - max(changes)),
        "dropOneHigh": rnd(delta - min(changes)),
    }


def selected():
    # Timepoints from Fig. 2, text and S11. These are outcome-selected case illustrations.
    visits = {9: (18, 76), 10: (8, 37), 11: (18, 30), 13: (44, 110), 14: (26, 34)}
    with ZipFile(source("a.xlsx")) as z:
        strings = [
            "".join(s.itertext()) for s in ET.fromstring(z.read("xl/sharedStrings.xml"))
        ]

        def sheet(n):
            return su2c.read_table(z, n, strings)

        clinical = sheet(1)[2:-1]
        peripheral = sheet(3)[2:-1]
        templates = sheet(8)[2:-1]
        plasma = sheet(2)[2:-1]
        require(len(clinical) == len({r["A"] for r in clinical}) == 38)
        require(len(templates) == len({r["A"] for r in templates}) == 53)
        results = {}
        seen = set()
        for number, (first, last) in visits.items():
            title, header, *rows, note = sheet(number)
            require(note["A"].startswith("*adjusted"))
            person = title["A"].split()[-1]
            require(person not in seen)
            seen.add(person)
            (patient,) = [r for r in clinical if r["A"] == person]
            require(patient["E"] == "IV")
            squamous = patient["H"] == "Squamous Cell Carcinoma"
            require(squamous == (number in (9, 13)))
            require(
                patient["J"]
                == {9: "Complete Response", 10: "Stable Disease"}.get(
                    number, "Partial Response"
                )
            )
            samples = [
                r for r in peripheral if r["A"].startswith(person) and r["B"] == "PBL"
            ]
            columns = {}
            for key, label in header.items():
                match = re.search(r"-W([0-9]+) ", label)
                if match:
                    week = int(match[1])
                    require(week not in columns)
                    columns[week] = key
            (tissue,) = [key for key, label in header.items() if "tumor (%)" in label]
            require(all(float(r[tissue]) > 0 for r in rows))

            def values(week, samples=samples, columns=columns, rows=rows):
                (sample,) = [r for r in samples if int(r["C"]) == week]
                (depth,) = [
                    int(r["D"])
                    for r in templates
                    if r["A"] == sample["A"] and int(r["B"]) == week
                ]
                require(depth > 0)
                return [float(r[columns[week]]) for r in rows]

            results[f"s{number}"] = {
                "weekA": first,
                "weekB": last,
                "squamous": int(squamous),
                **trajectory(values(first), values(last)),
            }
            if number == 9:
                require(
                    {0, 4, 9, 13, 18, 23, 30, 76}
                    == {int(r["C"]) for r in plasma if r["A"] == person}
                )
                require(all(float(r["B"]) > 0 for r in rows))
                require(all(all(x > 0 for x in values(w)) for w in [4, 18, 23, 30, 76]))
    return results


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = {
        "amendment05": protocol("000.pdf", 74),
        "amendment08": protocol("001.pdf", 75),
        "selected": selected(),
        "source": SOURCES["a.xlsx"][1],
    }
    path = Path("spatial/persistence.json")
    text = json.dumps(data, indent=2, allow_nan=False) + "\n"
    if args.check:
        require(path.read_text() == text)
    else:
        path.write_text(text)
    print("ATLAS 3.0 · dos protocolos y cinco series de frecuencias verificadas")


if __name__ == "__main__":
    main()
