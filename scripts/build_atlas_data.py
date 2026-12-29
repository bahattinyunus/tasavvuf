#!/usr/bin/env python3
"""Deterministic data builder for the tasavvuf research atlas.

Reads the repository's Markdown files as the single source of truth and writes:
  - data/kronoloji.json
  - data/kavramlar.json
  - data/kaynakca.json
  - data/apokrif-vakalar.json
  - data/okuma-rehberi.json
  - data/tarikatlar.json
  - data/bolumler.json
  - site/atlas-bundle.js

Usage:
  python scripts/build_atlas_data.py          # regenerate outputs
  python scripts/build_atlas_data.py --check  # verify outputs match deterministically
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
SITE_DIR = ROOT / "site"

MODULE_SPECS = [
    ("01-dunu-tarihce", "Dünü: Tarihçe ve Ekoller"),
    ("02-bugunu-modern-donem", "Bugünü: Modern ve Dijital Dönem"),
    ("03-yarini-gelecek-perspektifi", "Yarını: Gelecek Perspektifi"),
    ("04-alintilar-ve-metin-tenkidi", "Metin Tenkidi ve Şerhler"),
    ("docs", "Referans Belgeleri"),
]


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8").replace("\r\n", "\n")


def strip_md(text: str) -> str:
    """Remove simple inline Markdown formatting for clean search/display strings."""
    cleaned = re.sub(r"`([^`]+)`", r"\1", text)
    cleaned = re.sub(r"\*\*\*([^*]+)\*\*\*", r"\1", cleaned)
    cleaned = re.sub(r"\*\*([^*]+)\*\*", r"\1", cleaned)
    cleaned = re.sub(r"\*([^*]+)\*", r"\1", cleaned)
    cleaned = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def turkish_slug(text: str) -> str:
    tr_map = str.maketrans(
        {
            "ç": "c",
            "Ç": "c",
            "ğ": "g",
            "Ğ": "g",
            "ı": "i",
            "İ": "i",
            "ö": "o",
            "Ö": "o",
            "ş": "s",
            "Ş": "s",
            "ü": "u",
            "Ü": "u",
            "â": "a",
            "Â": "a",
            "î": "i",
            "Î": "i",
            "û": "u",
            "Û": "u",
        }
    )
    normalized = strip_md(text).translate(tr_map).lower()
    normalized = re.sub(r"[^a-z0-9]+", "-", normalized).strip("-")
    return normalized or "item"


def split_table_row(line: str) -> list[str]:
    inner = line.strip().strip("|")
    return [cell.strip() for cell in inner.split("|")]


def is_separator_row(line: str) -> bool:
    cells = split_table_row(line)
    return bool(cells) and all(re.fullmatch(r":?-{2,}:?", c.replace(" ", "")) for c in cells)


def extract_sort_year(date_str: str) -> int:
    clean = strip_md(date_str)
    if "yy" in clean:
        m = re.search(r"(\d{1,2})", clean)
        if m:
            century = int(m.group(1))
            return (century - 1) * 100 + 50
    m = re.search(r"(\d{3,4})", clean)
    if m:
        return int(m.group(1))
    return 9999


def turkish_initial(term: str) -> str:
    clean = strip_md(term)
    if not clean:
        return "#"
    first = clean[0]
    upper_map = {
        "a": "A",
        "â": "A",
        "Â": "A",
        "b": "B",
        "c": "C",
        "ç": "Ç",
        "Ç": "Ç",
        "d": "D",
        "e": "E",
        "f": "F",
        "g": "G",
        "ğ": "Ğ",
        "h": "H",
        "ı": "I",
        "i": "İ",
        "İ": "İ",
        "î": "İ",
        "Î": "İ",
        "j": "J",
        "k": "K",
        "l": "L",
        "m": "M",
        "n": "N",
        "o": "O",
        "ö": "Ö",
        "Ö": "Ö",
        "p": "P",
        "r": "R",
        "s": "S",
        "ş": "Ş",
        "Ş": "Ş",
        "t": "T",
        "u": "U",
        "ü": "Ü",
        "Ü": "Ü",
        "û": "U",
        "v": "V",
        "y": "Y",
        "z": "Z",
    }
    return upper_map.get(first, first.upper())


def parse_kronoloji() -> list[dict[str, Any]]:
    text = read_text(ROOT / "docs" / "kronoloji.md")
    items: list[dict[str, Any]] = []
    era_index = 0
    era_title = ""
    in_table = False

    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("## "):
            era_index += 1
            era_title = re.sub(r"^\d+\.\s*", "", strip_md(stripped[3:]))
            in_table = False
            continue
        if stripped.startswith("|") and stripped.endswith("|"):
            if not in_table:
                in_table = True
                continue
            if is_separator_row(stripped):
                continue
            cells = split_table_row(stripped)
            if len(cells) >= 3:
                date_val = strip_md(cells[0])
                title_val = strip_md(cells[1])
                sig_val = strip_md(cells[2])
                items.append(
                    {
                        "id": f"k-{len(items) + 1:02d}-{turkish_slug(title_val)[:32]}",
                        "era_index": era_index,
                        "era": era_title,
                        "date": date_val,
                        "sort_year": extract_sort_year(date_val),
                        "title": title_val,
                        "significance": sig_val,
                    }
                )
        else:
            in_table = False
    return items


def parse_kavramlar() -> list[dict[str, Any]]:
    text = read_text(ROOT / "docs" / "kavram-sozlugu.md")
    items: list[dict[str, Any]] = []
    pattern = re.compile(r"^- \*\*(.+?)\*\*\s*\*\[(.+?)\]\*:\s*(.+)$")
    fallback_pattern = re.compile(r"^- \*\*(.+?):\*\*\s*(.+)$")

    for line in text.splitlines():
        m = pattern.match(line.strip())
        if m:
            term = strip_md(m.group(1))
            category = strip_md(m.group(2))
            definition = strip_md(m.group(3))
        else:
            fm = fallback_pattern.match(line.strip())
            if not fm:
                continue
            term = strip_md(fm.group(1))
            category = "Genel"
            definition = strip_md(fm.group(2))
        items.append(
            {
                "id": turkish_slug(term),
                "term": term,
                "letter": turkish_initial(term),
                "category": category,
                "definition": definition,
            }
        )
    return items


def parse_kaynakca() -> list[dict[str, Any]]:
    text = read_text(ROOT / "docs" / "kaynakca.md")
    items: list[dict[str, Any]] = []
    section = ""
    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("## "):
            section = re.sub(r"^\d+\.\s*", "", strip_md(stripped[3:]))
            continue
        if stripped.startswith("- "):
            raw_md = stripped[2:].strip()
            raw = strip_md(raw_md)
            author_match = re.match(r"^\*\*(.+?)\*\*", raw_md)
            author = strip_md(author_match.group(1)) if author_match else raw.split(",")[0].strip()
            title_matches = re.findall(r"\*([^*]+)\*", raw_md)
            title = title_matches[0].strip() if title_matches else ""
            items.append(
                {
                    "id": f"r-{len(items) + 1:02d}",
                    "section": section,
                    "author": author,
                    "title": title,
                    "raw": raw,
                }
            )
    return items


def parse_apokrif() -> list[dict[str, Any]]:
    path = ROOT / "04-alintilar-ve-metin-tenkidi" / "apokrif-sozler-ve-vaka-analizleri.md"
    text = read_text(path)
    items: list[dict[str, Any]] = []
    in_summary = False
    in_table = False

    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("## 1."):
            in_summary = True
            continue
        if in_summary and stripped.startswith("## "):
            break
        if in_summary and stripped.startswith("|") and stripped.endswith("|"):
            if not in_table:
                in_table = True
                continue
            if is_separator_row(stripped):
                continue
            cells = split_table_row(stripped)
            if len(cells) >= 4:
                items.append(
                    {
                        "id": f"v-{len(items) + 1:02d}",
                        "quote": strip_md(cells[0]),
                        "attributed_to": strip_md(cells[1]),
                        "verdict": strip_md(cells[2]),
                        "finding": strip_md(cells[3]),
                    }
                )
    return items


def parse_okuma_rehberi() -> list[dict[str, Any]]:
    text = read_text(ROOT / "docs" / "okuma-rehberi.md")
    items: list[dict[str, Any]] = []
    in_table = False
    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("|") and stripped.endswith("|"):
            if not in_table:
                in_table = True
                continue
            if is_separator_row(stripped):
                continue
            cells = split_table_row(stripped)
            if len(cells) >= 4:
                items.append(
                    {
                        "id": f"o-{len(items) + 1:02d}",
                        "level": strip_md(cells[0]),
                        "title": strip_md(cells[1]),
                        "author_or_path": strip_md(cells[2]),
                        "focus": strip_md(cells[3]),
                    }
                )
        else:
            in_table = False
    return items


def parse_tarikatlar() -> list[dict[str, Any]]:
    path = ROOT / "docs" / "ekoller-ve-tarikatlar.md"
    if not path.exists():
        return []
    text = read_text(path)
    items: list[dict[str, Any]] = []
    in_section = False
    in_table = False

    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("## 1."):
            in_section = True
            continue
        if in_section and stripped.startswith("## "):
            break
        if in_section and stripped.startswith("|") and stripped.endswith("|"):
            if not in_table:
                in_table = True
                continue
            if is_separator_row(stripped):
                continue
            cells = split_table_row(stripped)
            if len(cells) >= 7:
                name_val = strip_md(cells[0])
                items.append(
                    {
                        "id": f"t-{len(items) + 1:02d}-{turkish_slug(name_val)[:28]}",
                        "name": name_val,
                        "founder": strip_md(cells[1]),
                        "period": strip_md(cells[2]),
                        "region": strip_md(cells[3]),
                        "method": strip_md(cells[4]),
                        "principle": strip_md(cells[5]),
                        "reference": strip_md(cells[6]),
                    }
                )
        else:
            in_table = False
    return items


def extract_summary(markdown: str) -> str:
    for block in re.split(r"\n{2,}", markdown):
        b = block.strip()
        if not b or b.startswith("#") or b.startswith(">") or b.startswith("|") or b.startswith("```") or b.startswith("- ") or b.startswith("---"):
            continue
        summary = strip_md(b)
        if len(summary) > 220:
            summary = summary[:217].rsplit(" ", 1)[0] + "..."
        return summary
    return ""


def normalize_for_match(text: str) -> str:
    return (
        strip_md(text)
        .lower()
        .replace("â", "a")
        .replace("î", "i")
        .replace("û", "u")
        .replace("'", "")
        .replace("’", "")
    )


def find_related_terms(text: str, kavramlar: list[dict[str, Any]], limit: int = 14) -> list[str]:
    norm_body = normalize_for_match(text)
    matched: list[tuple[int, str]] = []
    for item in kavramlar:
        primary = re.split(r"\s*[/–(]\s*", item["term"])[0].strip()
        primary = re.sub(r"\s+ve\s+.*$", "", primary).strip()
        needle = normalize_for_match(primary)
        if len(needle) < 4:
            continue
        m = re.search(rf"(?<![a-zçğıöşü]){re.escape(needle)}(?![a-zçğıöşü])", norm_body)
        if m:
            matched.append((m.start(), item["id"]))
    matched.sort(key=lambda pair: pair[0])
    seen: set[str] = set()
    ordered: list[str] = []
    for _, term_id in matched:
        if term_id not in seen:
            seen.add(term_id)
            ordered.append(term_id)
        if len(ordered) >= limit:
            break
    return ordered


def parse_bolumler(kavramlar: list[dict[str, Any]] | None = None) -> tuple[list[dict[str, Any]], dict[str, str]]:
    meta_list: list[dict[str, Any]] = []
    bodies: dict[str, str] = {}
    glossary = kavramlar or []

    for module_dir, module_title in MODULE_SPECS:
        folder = ROOT / module_dir
        if not folder.is_dir():
            continue
        for md_path in sorted(folder.glob("*.md")):
            rel_path = md_path.relative_to(ROOT).as_posix()
            text = read_text(md_path)
            lines = text.splitlines()
            title = md_path.stem
            headings: list[str] = []
            toc: list[dict[str, Any]] = []
            slug_counts: dict[str, int] = {}
            in_code = False
            for line in lines:
                stripped = line.strip()
                if stripped.startswith("```"):
                    in_code = not in_code
                    continue
                if in_code:
                    continue
                if line.startswith("# ") and title == md_path.stem:
                    title = strip_md(line[2:])
                elif line.startswith("## ") or line.startswith("### "):
                    level = 2 if line.startswith("## ") else 3
                    h_text = strip_md(line[level + 1 :])
                    if level == 2:
                        headings.append(h_text)
                    base_slug = turkish_slug(h_text)
                    count = slug_counts.get(base_slug, 0)
                    slug_counts[base_slug] = count + 1
                    hid = base_slug if count == 0 else f"{base_slug}-{count}"
                    toc.append({"level": level, "title": h_text, "id": hid})
            word_count = len(re.findall(r"\S+", strip_md(text)))
            reading_minutes = max(1, round(word_count / 190))
            chapter_id = rel_path.replace("/", "__").replace(".md", "")
            related_terms = (
                []
                if rel_path == "docs/kavram-sozlugu.md"
                else find_related_terms(text, glossary)
            )
            meta_list.append(
                {
                    "id": chapter_id,
                    "path": rel_path,
                    "module": module_dir,
                    "module_title": module_title,
                    "title": title,
                    "summary": extract_summary(text),
                    "word_count": word_count,
                    "reading_minutes": reading_minutes,
                    "headings": headings,
                    "toc": toc,
                    "related_terms": related_terms,
                }
            )
            bodies[chapter_id] = text

    return meta_list, bodies


def render_json(data: Any) -> str:
    return json.dumps(data, ensure_ascii=False, indent=2) + "\n"


def build_outputs() -> dict[Path, str]:
    kronoloji = parse_kronoloji()
    kavramlar = parse_kavramlar()
    kaynakca = parse_kaynakca()
    apokrif = parse_apokrif()
    okuma = parse_okuma_rehberi()
    tarikatlar = parse_tarikatlar()
    bolumler, bodies = parse_bolumler(kavramlar)

    bundle_payload = {
        "repo": {
            "name": "tasavvuf",
            "title": "Tasavvuf Araştırma, Kronoloji ve İrfan Arşivi",
            "url": "https://github.com/bahattinyunus/tasavvuf",
            "modules": [{"id": mid, "title": mtitle} for mid, mtitle in MODULE_SPECS],
        },
        "kronoloji": kronoloji,
        "kavramlar": kavramlar,
        "kaynakca": kaynakca,
        "apokrif": apokrif,
        "okuma": okuma,
        "tarikatlar": tarikatlar,
        "bolumler": bolumler,
        "markdown": bodies,
    }

    bundle_js = (
        "/* Auto-generated by scripts/build_atlas_data.py — do not edit manually. */\n"
        f"window.TASAVVUF_ATLAS = {json.dumps(bundle_payload, ensure_ascii=False, indent=2)};\n"
    )

    return {
        DATA_DIR / "kronoloji.json": render_json(kronoloji),
        DATA_DIR / "kavramlar.json": render_json(kavramlar),
        DATA_DIR / "kaynakca.json": render_json(kaynakca),
        DATA_DIR / "apokrif-vakalar.json": render_json(apokrif),
        DATA_DIR / "okuma-rehberi.json": render_json(okuma),
        DATA_DIR / "tarikatlar.json": render_json(tarikatlar),
        DATA_DIR / "bolumler.json": render_json(bolumler),
        SITE_DIR / "atlas-bundle.js": bundle_js,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Build deterministic atlas JSON & JS bundle.")
    parser.add_argument("--check", action="store_true", help="Fail if generated files are stale.")
    args = parser.parse_args()

    outputs = build_outputs()
    stale: list[str] = []

    if args.check:
        for path, expected in outputs.items():
            if not path.exists():
                stale.append(f"MISSING: {path.relative_to(ROOT).as_posix()}")
                continue
            actual = path.read_text(encoding="utf-8").replace("\r\n", "\n")
            if actual != expected:
                stale.append(f"OUTDATED: {path.relative_to(ROOT).as_posix()}")
        if stale:
            print("Atlas data check FAILED:")
            for item in stale:
                print(f"  - {item}")
            print("Run: python scripts/build_atlas_data.py")
            return 1
        print("Atlas data check PASSED (all generated files are up to date).")
        return 0

    for path, content in outputs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", encoding="utf-8", newline="\n") as fh:
            fh.write(content)
        print(f"Wrote {path.relative_to(ROOT).as_posix()} ({len(content.encode('utf-8'))} bytes)")

    return 0


if __name__ == "__main__":
    sys.exit(main())
