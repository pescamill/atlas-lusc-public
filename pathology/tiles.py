# SPDX-License-Identifier: MIT
"""Download a fixed, small IGNITE subset with ZIP directory and per-file CRC checks."""

import csv
import io
import struct
import subprocess
import zlib
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

from ignite import BASE, DATA, prepare

SIZE = 5741542470
START = SIZE - 600000


class Directory(io.BytesIO):
    def seek(self, offset, whence=0):
        return START + super().seek(offset - (START if whence == 0 else 0), whence)

    def tell(self):
        return START + super().tell()


def fetch(start, end):
    raw = subprocess.check_output(
        [
            "curl",
            "--proto",
            "=https",
            "-fsSL",
            "--retry",
            "2",
            "--max-time",
            "90",
            "--max-filesize",
            str(end - start + 1),
            "--range",
            f"{start}-{end}",
            BASE + "images.zip?download=1",
        ]
    )
    if len(raw) != end - start + 1:
        raise ValueError("Unexpected byte range")
    return raw


def selection():
    with (DATA / "data_overview.csv").open() as f:
        selected = {}
        for r in csv.DictReader(f):
            if (
                r["task"] == "he_tissue_segmentation"
                and r["histological_subtype"] == "squamous_cell_carcinoma"
                and r["split"] == "test"
            ):
                key = r["patient_id"]
                if key not in selected or int(r["roi_id"]) < int(
                    selected[key]["roi_id"]
                ):
                    selected[key] = r
    assert len(selected) == 14
    return [v["name"] for v in selected.values()]


def retrieve(names, folder):
    prepare()
    tail = DATA / "tail.bin"
    if not tail.exists():
        tail.write_bytes(fetch(START, SIZE - 1))
    folder.mkdir(exist_ok=True)
    with ZipFile(Directory(tail.read_bytes())) as z:
        for i, name in enumerate(names):
            rec = z.getinfo("images/he/" + name + ".png")
            dest = folder / (name + ".png")
            if rec.compress_type not in (ZIP_STORED, ZIP_DEFLATED):
                raise ValueError("Check archive compression")
            if dest.exists():
                data = dest.read_bytes()
            else:
                offset = rec.header_offset
                raw = fetch(offset, offset + rec.compress_size + 511)
                n, extra = struct.unpack_from("<HH", raw, 26)
                if (
                    raw[:4] != b"PK\x03\x04"
                    or raw[30 : 30 + n].decode() != rec.filename
                ):
                    raise ValueError("Incorrect local file header")
                pos = 30 + n + extra
                data = raw[pos : pos + rec.compress_size]
                if rec.compress_type == ZIP_DEFLATED:
                    data = zlib.decompress(data, -15)
            if zlib.crc32(data) != rec.CRC or len(data) != rec.file_size:
                raise ValueError("CRC mismatch")
            dest.write_bytes(data)
            print(i + 1, "of", len(names), "verified", flush=True)


if __name__ == "__main__":
    retrieve(selection(), DATA / "tiles")
