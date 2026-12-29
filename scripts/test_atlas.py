#!/usr/bin/env python3
"""Unit and integrity tests for scripts/build_atlas_data.py."""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import build_atlas_data as builder  # noqa: E402


class TestAtlasHelpers(unittest.TestCase):
    def test_turkish_slug(self) -> None:
        self.assertEqual(builder.turkish_slug("Vahdet-i Vücûd ve İrfan"), "vahdet-i-vucud-ve-irfan")
        self.assertEqual(builder.turkish_slug("Çile / Erbain"), "cile-erbain")
        self.assertEqual(builder.turkish_slug("Şeyh Gâlib & Ömer"), "seyh-galib-omer")

    def test_turkish_initial(self) -> None:
        self.assertEqual(builder.turkish_initial("Âdâb"), "A")
        self.assertEqual(builder.turkish_initial("İhlâs"), "İ")
        self.assertEqual(builder.turkish_initial("Üns ve Heybet"), "Ü")
        self.assertEqual(builder.turkish_initial("Şatahat"), "Ş")

    def test_extract_sort_year(self) -> None:
        self.assertEqual(builder.extract_sort_year("ö. 1240"), 1240)
        self.assertEqual(builder.extract_sort_year("ö. 1320?"), 1320)
        self.assertEqual(builder.extract_sort_year("17. yy"), 1650)
        self.assertEqual(builder.extract_sort_year("661–750"), 661)

    def test_strip_md(self) -> None:
        raw = "**Muhyiddin İbnü'l-Arabî** (*Fusûsü'l-Hikem*) ve [Kronoloji](./kronoloji.md)"
        self.assertEqual(
            builder.strip_md(raw),
            "Muhyiddin İbnü'l-Arabî (Fusûsü'l-Hikem) ve Kronoloji",
        )


class TestAtlasParsers(unittest.TestCase):
    def test_parse_tarikatlar(self) -> None:
        items = builder.parse_tarikatlar()
        self.assertGreaterEqual(len(items), 15)
        ids = [x["id"] for x in items]
        self.assertEqual(len(ids), len(set(ids)), "Tarikat IDs must be unique")
        for item in items:
            for key in ("name", "founder", "period", "region", "method", "principle", "reference"):
                self.assertTrue(item[key], f"Missing {key} in {item['id']}")

    def test_parse_kronoloji_and_kavramlar(self) -> None:
        kronoloji = builder.parse_kronoloji()
        kavramlar = builder.parse_kavramlar()
        self.assertGreaterEqual(len(kronoloji), 45)
        self.assertGreaterEqual(len(kavramlar), 70)
        self.assertEqual(len({k["id"] for k in kronoloji}), len(kronoloji))
        self.assertEqual(len({k["id"] for k in kavramlar}), len(kavramlar))

    def test_parse_bolumler_toc_and_related_terms(self) -> None:
        kavramlar = builder.parse_kavramlar()
        bolumler, bodies = builder.parse_bolumler(kavramlar)
        self.assertGreaterEqual(len(bolumler), 18)
        self.assertEqual(len(bolumler), len(bodies))
        for chapter in bolumler:
            self.assertIn("toc", chapter)
            self.assertIn("related_terms", chapter)
            self.assertGreater(chapter["word_count"], 50)
            toc_ids = [h["id"] for h in chapter["toc"]]
            self.assertEqual(len(toc_ids), len(set(toc_ids)), f"Duplicate TOC IDs in {chapter['path']}")

    def test_build_outputs_valid_json(self) -> None:
        outputs = builder.build_outputs()
        self.assertEqual(len(outputs), 8)
        for path, content in outputs.items():
            if path.suffix == ".json":
                parsed = json.loads(content)
                self.assertIsInstance(parsed, list)
                self.assertGreater(len(parsed), 0)
            elif path.name == "atlas-bundle.js":
                self.assertIn("window.TASAVVUF_ATLAS =", content)


if __name__ == "__main__":
    unittest.main()
