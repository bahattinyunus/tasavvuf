#!/usr/bin/env python3
"""Repository quality and integrity validator for tasavvuf.

Checks performed:
  1. UTF-8 (no BOM) encoding and common mojibake detection.
  2. Internal Markdown links and heading anchors across all .md files.
  3. Coverage: every chapter/doc .md file is linked from README.md.
  4. Markdown table column consistency.
  5. Generated data/*.json schema thresholds & deterministic freshness.
  6. Static web atlas file presence.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent

CHECK_EXTS = {".md", ".json", ".html", ".css", ".js", ".py", ".yml", ".yaml"}
SKIP_DIRS = {".git", "__pycache__", "node_modules"}
MOJIBAKE_TOKENS = ("\ufffd", "Ã§", "Ã¼", "Ã¶", "Ã‡", "Ãœ", "Ã–", "Ä±", "Ä°", "ÅŸ", "Åž", "ÄŸ", "â€œ", "â€\x9d", "â€”")
CONTENT_DIRS = (
    "01-dunu-tarihce",
    "02-bugunu-modern-donem",
    "03-yarini-gelecek-perspektifi",
    "04-alintilar-ve-metin-tenkidi",
    "docs",
)


def iter_repo_files() -> list[Path]:
    files: list[Path] = []
    for path in ROOT.rglob("*"):
        if not path.is_file():
            continue
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        if path.suffix.lower() in CHECK_EXTS:
            files.append(path)
    return sorted(files)


def github_slug(heading: str) -> str:
    """Approximate GitHub Markdown heading anchor slug (Unicode-friendly)."""
    text = re.sub(r"`([^`]+)`", r"\1", heading)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = re.sub(r"\*+([^*]+)\*+", r"\1", text)
    text = text.strip().lower()
    # Keep word chars (including Turkish/Unicode letters), spaces, hyphens
    cleaned = "".join(ch for ch in text if ch.isalnum() or ch in {" ", "-", "_"})
    return re.sub(r" ", "-", cleaned)


def collect_anchors(md_path: Path) -> set[str]:
    anchors: set[str] = set()
    counts: dict[str, int] = {}
    in_code = False
    for line in md_path.read_text(encoding="utf-8").replace("\r\n", "\n").splitlines():
        if line.strip().startswith("```"):
            in_code = not in_code
            continue
        if in_code:
            continue
        m = re.match(r"^#{1,6}\s+(.+?)\s*$", line)
        if not m:
            continue
        base = github_slug(m.group(1))
        if not base:
            continue
        if base in counts:
            counts[base] += 1
            anchors.add(f"{base}-{counts[base]}")
        else:
            counts[base] = 0
            anchors.add(base)
    return anchors


def check_encoding_and_mojibake(errors: list[str]) -> None:
    for path in iter_repo_files():
        rel = path.relative_to(ROOT).as_posix()
        raw = path.read_bytes()
        if raw.startswith(b"\xef\xbb\xbf"):
            errors.append(f"[BOM] {rel} contains a UTF-8 BOM.")
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError as exc:
            errors.append(f"[UTF-8] {rel} failed to decode: {exc}")
            continue
        if rel == "scripts/validate_repo.py":
            continue
        for token in MOJIBAKE_TOKENS:
            if token in text:
                errors.append(f"[MOJIBAKE] {rel} contains suspicious sequence {token!r}.")
                break


def check_markdown_links_and_anchors(errors: list[str]) -> None:
    md_files = [p for p in iter_repo_files() if p.suffix.lower() == ".md"]
    anchor_cache = {p.resolve(): collect_anchors(p) for p in md_files}
    link_re = re.compile(r"(?<!!)\[[^\]]*\]\(([^)\s]+)\)")

    for md_path in md_files:
        rel = md_path.relative_to(ROOT).as_posix()
        text = md_path.read_text(encoding="utf-8").replace("\r\n", "\n")
        in_code = False
        for lineno, line in enumerate(text.splitlines(), start=1):
            if line.strip().startswith("```"):
                in_code = not in_code
                continue
            if in_code:
                continue
            # Ignore inline code spans when scanning links
            sanitized = re.sub(r"`[^`]*`", "", line)
            for match in link_re.finditer(sanitized):
                target = match.group(1).strip()
                if target.startswith(("http://", "https://", "mailto:", "tel:")):
                    continue
                if target.startswith("#"):
                    anchor = unquote(target[1:])
                    if anchor not in anchor_cache[md_path.resolve()]:
                        errors.append(f"[ANCHOR] {rel}:{lineno} broken self-anchor '{target}'.")
                    continue
                parts = target.split("#", 1)
                file_part = unquote(parts[0])
                anchor_part = unquote(parts[1]) if len(parts) > 1 else ""
                resolved = (md_path.parent / file_part).resolve()
                if not resolved.exists():
                    errors.append(f"[LINK] {rel}:{lineno} missing target '{target}'.")
                elif anchor_part and resolved.suffix.lower() == ".md":
                    if anchor_part not in anchor_cache.get(resolved, set()):
                        errors.append(f"[ANCHOR] {rel}:{lineno} missing anchor '#{anchor_part}' in '{file_part}'.")


def check_readme_coverage(errors: list[str]) -> None:
    readme = (ROOT / "README.md").read_text(encoding="utf-8").replace("\r\n", "\n")
    for folder_name in CONTENT_DIRS:
        folder = ROOT / folder_name
        if not folder.is_dir():
            errors.append(f"[MISSING DIR] {folder_name}/")
            continue
        for md_path in sorted(folder.glob("*.md")):
            rel = md_path.relative_to(ROOT).as_posix()
            if f"./{rel}" not in readme and f"({rel})" not in readme:
                errors.append(f"[COVERAGE] README.md does not link to '{rel}'.")


def check_markdown_tables(errors: list[str]) -> None:
    md_files = [p for p in iter_repo_files() if p.suffix.lower() == ".md"]
    for md_path in md_files:
        rel = md_path.relative_to(ROOT).as_posix()
        text = md_path.read_text(encoding="utf-8").replace("\r\n", "\n")
        in_code = False
        table_cols: int | None = None
        for lineno, line in enumerate(text.splitlines(), start=1):
            stripped = line.strip()
            if stripped.startswith("```"):
                in_code = not in_code
                table_cols = None
                continue
            if in_code:
                continue
            if stripped.startswith("|") and stripped.endswith("|"):
                cols = len(stripped.strip("|").split("|"))
                if table_cols is None:
                    table_cols = cols
                elif cols != table_cols:
                    errors.append(
                        f"[TABLE] {rel}:{lineno} has {cols} columns, expected {table_cols}."
                    )
            else:
                table_cols = None


def check_data_and_site(errors: list[str]) -> None:
    thresholds = {
        "data/kronoloji.json": 45,
        "data/kavramlar.json": 70,
        "data/kaynakca.json": 40,
        "data/apokrif-vakalar.json": 9,
        "data/okuma-rehberi.json": 15,
        "data/tarikatlar.json": 15,
        "data/bolumler.json": 18,
    }
    for rel, minimum in thresholds.items():
        path = ROOT / rel
        if not path.exists():
            errors.append(f"[DATA] Missing generated file '{rel}'.")
            continue
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"[DATA] Invalid JSON in '{rel}': {exc}")
            continue
        if not isinstance(payload, list) or len(payload) < minimum:
            count = len(payload) if isinstance(payload, list) else -1
            errors.append(f"[DATA] '{rel}' has {count} items (minimum {minimum}).")

    for site_file in ("site/index.html", "site/styles.css", "site/app.js", "site/atlas-bundle.js"):
        if not (ROOT / site_file).exists():
            errors.append(f"[SITE] Missing web atlas file '{site_file}'.")

    proc = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "build_atlas_data.py"), "--check"],
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if proc.returncode != 0:
        errors.append(f"[SYNC] build_atlas_data.py --check failed:\n{proc.stdout.strip()}")


def main() -> int:
    errors: list[str] = []
    check_encoding_and_mojibake(errors)
    check_markdown_links_and_anchors(errors)
    check_readme_coverage(errors)
    check_markdown_tables(errors)
    check_data_and_site(errors)

    if errors:
        print(f"VALIDATION FAILED ({len(errors)} issue(s)):")
        for err in errors:
            print(f"  - {err}")
        return 1

    print("VALIDATION PASSED:")
    print("  - UTF-8 (no BOM) & mojibake check: OK")
    print("  - Markdown links & heading anchors: OK")
    print("  - README coverage & table columns: OK")
    print("  - JSON datasets & web atlas sync: OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
