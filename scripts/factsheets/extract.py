"""Extract structured landscape facts from the CAT factsheet .docx files.

Every value is copied as written (whitespace tidied only). Output: one JSON
object per landscape slug. Ahwa's file is a copy of Khasi's and is skipped.
"""
import docx, json, re, sys, glob, os

FILES = {
    "chitrakonda": "Chitrakonda Factsheet.docx",
    "dantewada": "Dantewada factsheet_.docx",
    "dharashiv": "Dharashiv Factsheet_.docx",
    "khatarshnong-laitkroh": "Khasi factsheet.docx",
    "mau": "Mau Factsheet_vf.docx",
    "patharpratima": "Patharpratima Factsheet_.docx",
    "patratu": "Patratu_Factsheet_vf.docx",
    "rajnagar": "Rajnagar factsheet.docx",
    "vempalli": "Vemaplli Factsheet.docx",
}

BUL = re.compile(r"^[\s●•▪◦\-•●]+")
ZW = re.compile(r"[​‌‍﻿]")


def clean(s: str) -> str:
    s = ZW.sub("", s or "")
    s = s.replace("\xa0", " ").replace("\t", " ")
    s = re.sub(r"[ ]{2,}", " ", s)
    return s.strip()


def unbullet(s: str) -> str:
    return clean(BUL.sub("", s))


def is_bullet(s: str) -> bool:
    return bool(re.match(r"^\s*[●•▪◦•●]", s))


def body_items(doc):
    """Paragraphs and tables in document order."""
    from docx.table import Table
    from docx.text.paragraph import Paragraph
    out = []
    for el in doc.element.body.iterchildren():
        tag = el.tag.split("}")[1]
        if tag == "p":
            t = Paragraph(el, doc).text
            if clean(t):
                out.append(("p", t))
        elif tag == "tbl":
            tb = Table(el, doc)
            rows = []
            for r in tb.rows:
                cells = []
                for c in r.cells:
                    v = c.text
                    if not cells or clean(v) != clean(cells[-1]):
                        cells.append(v)
                rows.append(cells)
            out.append(("t", rows))
    return out


HEAD_KEYS = [
    ("demographics", r"^(demographic profile|landscape profile)"),
    ("climate", r"^climate"),
    ("land", r"^land (types|use)"),
    ("ecosystems", r"^ecosystem"),
    ("landholding", r"^land ?holding"),
    ("challenges", r"^key challenges"),
    ("priorities", r"^landscape transformational priorities"),
    ("interventions", r"^interventions"),
    ("investment", r"^investment"),
    ("outcomes", r"^expected outcomes"),
]


def section_of(text):
    t = clean(text).lower().rstrip(":")
    for k, rx in HEAD_KEYS:
        if re.match(rx, t) and len(t) < 70:
            return k
    return None


def table_kind(rows):
    h = " ".join(clean(c) for c in rows[0]).lower() if rows else ""
    first = clean(rows[0][0]).lower() if rows and rows[0] else ""
    if re.search(r"domain|intervention", h) and not re.search(r"^item", first):
        return "interventions"
    if re.search(r"ecosystem", h):
        return "ecosystems"
    if re.search(r"land ?holding|landless|average landholding", h):
        return "landholding"
    if re.search(r"land (use|type)|land types", h):
        return "land"
    if re.search(r"^feature", first):
        return "climate"
    if re.search(r"^category", first):
        return "demographics"
    if re.search(r"^item|^investment", first):
        return "investment"
    if re.search(r"^outcome", first):
        return "outcomes"
    if re.search(r"^sr no|^no\.?$", first):
        return "interventions_numbered"
    return None


def tbl(rows):
    """Header plus rows, every column kept (merged duplicate cells already removed)."""
    hdr = [clean(c).replace("\n", " / ") for c in rows[0]]
    body = []
    for r in rows[1:]:
        cells = [clean(c).replace("\n", " / ") for c in r]
        if any(cells) and (len(cells) < 2 or any(cells[1:])):
            body.append([re.sub(r"^[•●]\s*", "", cells[0])] + cells[1:])
    if len(hdr) == 1 and ":" in hdr[0] and all(len(r) == 1 for r in body):
        # single-column "Label: value" lists (Patratu's landholding)
        body = [hdr] + body
        out = []
        for (c,) in body:
            m = re.match(r"^(.*?):\s*(.+)$", c)
            out.append([m.group(1), m.group(2)] if m else [c, ""])
        return {"header": None, "rows": out}
    return {"header": hdr, "rows": body}


def kv_rows(rows):
    out = []
    for r in rows[1:]:
        cells = [clean(c).replace("\n", " / ") for c in r]
        cells = [c for c in cells if c]
        if len(cells) >= 2:
            out.append([cells[0], " ".join(cells[1:]) if len(cells) > 2 else cells[1]])
        elif len(cells) == 1:
            m = re.match(r"^(.*?):\s*(.+)$", cells[0])
            out.append([m.group(1), m.group(2)] if m else [cells[0], ""])
    return out


def split_items(cell):
    """A cell holding several bulleted 'Title: body' interventions."""
    parts = [p for p in re.split(r"\n|(?=[●•●])", cell) if clean(BUL.sub("", p))]
    items = []
    for p in parts:
        t = unbullet(p)
        if not t:
            continue
        m = re.match(r"^([^:]{3,140}?):\s+(.+)$", t)
        if m:
            items.append({"title": clean(m.group(1)), "body": clean(m.group(2))})
        else:
            items.append({"title": t, "body": ""})
    return items


def parse(path):
    doc = docx.Document(path)
    items = body_items(doc)
    res = {"location": None, "intro": [], "sections": {}, "sources": {}, "tables": {}, "bullets": {}}
    paras = [clean(t) for k, t in items if k == "p"]
    cur = None
    seen_heading = False
    for kind, val in items:
        if kind == "p":
            t = clean(val)
            sec = section_of(t)
            if sec:
                cur = sec
                seen_heading = True
                continue
            if t.lower().startswith("source:"):
                if cur:
                    res["sources"][cur] = t
                continue
            if is_bullet(val):
                res["bullets"].setdefault(cur or "intro", []).append(unbullet(val))
                continue
            if not seen_heading:
                res["intro"].append(t)
            else:
                res["bullets"].setdefault(cur or "intro", []).append(t)
        else:
            k = table_kind(val) or cur or "unknown"
            res["tables"].setdefault(k, []).append(val)
    return res


def main(folder, out_path):
    out = {}
    for slug, fn in FILES.items():
        p = os.path.join(folder, fn)
        r = parse(p)
        intro = r["intro"]
        # Location line: a short "X block, Y district, State" line near the top.
        loc = next((t for t in intro if re.search(r"block", t, re.I) and len(t) < 140 and ("district" in t.lower() or "," in t)), None)
        if loc and "\n" in loc:
            loc = clean(loc.split("\n")[-1])
        if not loc:
            for v in r["tables"].get("unknown", []):
                cell = v[0][0] if v and v[0] else ""
                for line in cell.split("\n"):
                    if re.search(r"block", line, re.I) and len(line) < 140:
                        loc = clean(line)
        text_intro = [t for t in intro if t != loc and len(t) > 120]
        o = {"file": fn, "location": loc, "intro": text_intro}
        T = r["tables"]
        o["demographics"] = tbl(T["demographics"][0]) if "demographics" in T else None
        o["climate"] = tbl(T["climate"][0]) if "climate" in T else None
        o["land"] = tbl(T["land"][0]) if "land" in T else None
        o["ecosystems"] = tbl(T["ecosystems"][0]) if "ecosystems" in T else None
        o["landholding"] = tbl(T["landholding"][0]) if "landholding" in T else None
        o["challenges"] = r["bullets"].get("challenges", [])
        o["priorities"] = r["bullets"].get("priorities", [])
        o["investmentBullets"] = r["bullets"].get("investment", [])
        o["investmentTable"] = tbl(T["investment"][0]) if "investment" in T else None
        # Interventions
        groups = []
        for key in ("interventions", "interventions_numbered"):
            for tb in T.get(key, []):
                head = [clean(c).lower() for c in tb[0]]
                for row in tb[1:]:
                    cells = [c for c in row]
                    cl = [clean(c) for c in cells]
                    if not any(cl):
                        continue
                    # drop a leading serial number column
                    if re.fullmatch(r"\d+\.?", cl[0] or ""):
                        cells, cl = cells[1:], cl[1:]
                    nodomain = not any("domain" in h for h in head) and any(h in ("item", "intervention") for h in head)
                    if nodomain and len(cl) >= 2:
                        groups.append({"domain": "", "items": [{"title": cl[0], "body": cl[1] if len(cl) > 1 else "", "_nodomain": True}]})
                    elif len(cl) >= 3:
                        groups.append({"domain": cl[0], "items": [{"title": cl[1], "body": cl[2]}]})
                    elif len(cl) == 2:
                        groups.append({"domain": cl[0], "items": split_items(cells[1])})
        # carry a domain down to the rows under a merged cell; strip a stray Wingdings "l" bullet
        last = None
        for g in groups:
            if g["domain"]:
                last = g["domain"]
            elif last and not any(i.get("_nodomain") for i in g["items"]):
                g["domain"] = last
            for i in g["items"]:
                i["title"] = re.sub(r"^l\s+(?=[A-Z])", "", i["title"])
        # merge same domains, keep order
        merged = []
        for g in groups:
            if merged and merged[-1]["domain"] == g["domain"]:
                merged[-1]["items"] += g["items"]
            else:
                merged.append(g)
        o["interventions"] = merged
        o["sources"] = r["sources"]
        o["unparsedTables"] = {k: v for k, v in T.items() if k not in ("demographics", "climate", "land", "ecosystems", "landholding", "investment", "interventions", "interventions_numbered", "outcomes")}
        o["outcomes"] = tbl(T["outcomes"][0]) if "outcomes" in T else None
        o["otherText"] = {k: v for k, v in r["bullets"].items() if k not in ("challenges", "priorities", "investment")}
        out[slug] = o
    json.dump(out, open(out_path, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
