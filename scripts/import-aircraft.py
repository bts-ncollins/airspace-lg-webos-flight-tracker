"""Create a personal offline metadata index, with no owner names or artwork.

Run from the checkout with Python 3.9+. The output is intended for personal
IPKs only. Pins keep repeat imports reproducible and detect changed downloads.
"""

import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import struct
from urllib.request import urlopen
from zipfile import ZipFile


SERVICE = Path(__file__).resolve().parents[1] / "service/com.ncoll.flightradarwebos.service"
OUTPUT = SERVICE / "aircraft.local.bin"
RECORD = struct.Struct(">B4s3s12s")


def fetch(url, checksum):
    with urlopen(url, timeout=60) as response:
        payload = response.read()
    if hashlib.sha256(payload).hexdigest() != checksum:
        raise ValueError("Unexpected aircraft catalogue checksum")
    return payload


def operators():
    zip_data = fetch(
        "https://github.com/PlaneSlate/liveries/releases/download/content-1.0.42/"
        "planeslate-catalog-1.0.42.zip",
        "a5767de207c9fe23d7598cdbfd0fbac53313d1cf4969fd4839c1e87f03e8744c",
    )
    root = "catalog/generations/1.0.42/"
    with ZipFile(io.BytesIO(zip_data)) as archive:
        codes = {
            row["icao"]
            for row in map(json.loads, archive.open(root + "airlines.jsonl"))
            if row.get("icao_ambiguous") is False and re.fullmatch("[A-Z]{3}", row.get("icao") or "")
        }
        result = {}
        for row in map(json.loads, archive.open(root + "registrations.jsonl")):
            code = row.get("operator") or row.get("airline")
            if row.get("assignment_confirmed") and code in codes:
                result[(row.get("registration"), row.get("type"))] = code
        return result


def generate():
    assignments = operators()
    database = fetch(
        "https://raw.githubusercontent.com/wiedehopf/tar1090-db/"
        "5e7dcd5d81db833e3df0ed1e514e0cfb6b0039c8/aircraft.csv.gz",
        "15e69d2849d932d3f1089691a707d78f6e09df4381ec5c107bf889a68c0f4aeb",
    )
    # First 16 address bits select a page. Lookup reads at most 256 records.
    pages = [bytearray() for _ in range(65536)]
    count = identified = 0
    previous = -1
    with gzip.GzipFile(fileobj=io.BytesIO(database)) as rows:
        for line in rows:
            address, registration, kind, _, _, _, info, *_ = line.decode("utf8", "replace").split(";")
            if not re.fullmatch("[0-9A-F]{6}", address):
                continue
            if info.startswith(("Miscode", "CANCELLED", "REGISTRATION PENDING")):
                continue
            if not re.fullmatch("[A-Z0-9-]{3,12}", registration) or registration in {
                "GND", "TWR", "SERV", "EMER", "TEST", "UNKNOWN",
            }:
                registration = ""
            if not re.fullmatch("[A-Z0-9]{2,4}", kind) or kind == "ZZZZ":
                kind = ""
            if not registration and not kind:
                continue
            number = int(address, 16)
            if number <= previous:
                raise ValueError("Expected unique, sorted aircraft addresses")
            previous = number
            code = assignments.get((registration, kind), "") if registration and kind else ""
            pages[number >> 8] += RECORD.pack(
                number & 255, kind.encode(), code.encode(), registration.encode()
            )
            identified += bool(code)
            count += 1
    if count < 100000 or not identified:
        raise ValueError("Incomplete aircraft catalogue")
    temporary = OUTPUT.with_suffix(".tmp")
    with temporary.open("wb") as output:
        output.write(b"AS01")
        offset = 4 + 65537 * 4
        for page in pages:
            output.write(struct.pack(">I", offset))
            offset += len(page)
        output.write(struct.pack(">I", offset))
        output.writelines(pages)
    temporary.replace(OUTPUT)
    print(f"Indexed {count:,} aircraft, {identified:,} confirmed operator matches.")


if __name__ == "__main__":
    generate()
