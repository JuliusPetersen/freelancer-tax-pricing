"""Rebuild data/stbvv_tables.json and public/stbvv-tables.js from the official StBVV XML.
Usage: curl -sLO https://www.gesetze-im-internet.de/stbgebv/xml.zip && unzip xml.zip && python3 analysis/extract_tables.py BJNR014420981.xml
"""
import json, re, sys, pathlib
ROOT = pathlib.Path(__file__).parent.parent
x = open(sys.argv[1], encoding="utf-8").read()
names = {"Anlage 1": "A", "Anlage 2": "B", "Anlage 3": "C"}
out = {}
for m in re.finditer(r"<norm.*?</norm>", x, re.S):
    n = m.group(0)
    e = re.search(r"<enbez>(.*?)</enbez>", n)
    if not (e and e.group(1) in names):
        continue
    rows = []
    for r in re.findall(r"<row>(.*?)</row>", n, re.S):
        cells = [re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", c)).strip() for c in re.findall(r"<entry[^>]*>(.*?)</entry>", r, re.S)]
        if len(cells) >= 2 and re.fullmatch(r"[\d ]+", cells[0]) and re.fullmatch(r"[\d ]+", cells[1]):
            rows.append((int(cells[0].replace(" ", "")), int(cells[1].replace(" ", ""))))
    out[names[e.group(1)]] = {"rows": rows}
json.dump(out, open(ROOT / "data/stbvv_tables.json", "w"), indent=1)
js = ("// Generated from the StBVV XML on gesetze-im-internet.de (Anlagen 1 to 3, BGBl. 2025 I Nr. 105).\n"
      "// Each row: [Gegenstandswert bis (euro), volle Gebühr 10/10 (euro)]. Do not edit by hand: run analysis/extract_tables.py.\n")
js += "export const TABLES = " + json.dumps({k: v["rows"] for k, v in out.items()}) + ";\n"
(ROOT / "public/stbvv-tables.js").write_text(js)
print({k: len(v["rows"]) for k, v in out.items()})
