"""Independent verification by rendered object geometry rather than PDF operations."""

import json
from collections import Counter
from hashlib import file_digest
from pathlib import Path

import pypdfium2 as pdf
from pypdfium2 import raw

path = Path(".local/resistance/kn.pdf")
audit = json.loads(Path("spatial/resistance.json").read_text())
with path.open("rb") as fh:
    if file_digest(fh, "sha256").hexdigest() != audit["digests"][0]:
        raise ValueError("Unexpected supplement")

doc = pdf.PdfDocument(path)
page = doc[8]
counts = Counter()
for obj in page.get_objects(filter=[raw.FPDF_PAGEOBJ_PATH]):
    left, bottom, right, top = obj.get_bounds()
    x, y = (left + right) / 2, (bottom + top) / 2
    if not 223 < y < 351:
        continue
    width = right - left
    segments = raw.FPDFPath_CountSegments(obj.raw)
    if segments == 13 and 2.3 < width < 2.4:
        response = True  # filled circle, skip separate border
    elif segments == 5 and 3.8 < width < 4.0:
        response = False
    else:
        continue
    arm = int(x > 300)
    # Page-space dashed lines. Tolerance below half a drawing unit (0.032 pt).
    negative = x < [128.935, 349.253][arm] - 0.01
    tier = int(y < 305.178 - 0.01)
    for group in ["plotted", "negative"] if negative else ["plotted"]:
        counts[arm, group, tier, "n"] += 1
        counts[arm, group, tier, "response"] += int(response)
for i, block in enumerate(audit["keynote"]):
    for group, entries in block.items():
        for tier, values in enumerate(entries):
            for key, expected in values.items():
                if counts[i, group, tier, key] != expected:
                    raise ValueError(
                        (i, group, tier, key, counts[i, group, tier, key], expected)
                    )
print("PDFium · 16 aggregate KEYNOTE-407 values match")
