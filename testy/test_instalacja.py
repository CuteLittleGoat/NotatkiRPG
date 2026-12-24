"""Test instalacji na telefonie (Python 3.9+, bez dodatkowych pakietów).

    python3 -m unittest discover -s testy -p "test_*.py" -v

Android pozwala zainstalować stronę tylko wtedy, gdy manifest.webmanifest jest poprawny i
wskazuje istniejące ikony PNG. Gdy coś się nie zgadza, strona działa dalej, a w oknie
„Zainstaluj i utwórz skrót” pojawia się tylko „Nie można zainstalować tej aplikacji”.
"""

from __future__ import annotations

import json
import re
import struct
import unittest
from pathlib import Path

KORZEN = Path(__file__).resolve().parent.parent
STRONY = ("index.html", "kampania.html")


def wymiary_png(plik: Path) -> str:
    """Wymiary zapisane w pliku PNG, w postaci używanej w manifeście (np. „192x192”)."""
    dane = plik.read_bytes()[:24]
    if dane[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"{plik.name} nie jest plikiem PNG")
    return "{}x{}".format(*struct.unpack(">II", dane[16:24]))


class TestInstalacji(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = json.loads((KORZEN / "manifest.webmanifest").read_text(encoding="utf-8"))

    def test_nazwa_i_strona_startowa(self):
        self.assertEqual(self.manifest["name"], "Notatki RPG")
        self.assertEqual(self.manifest["short_name"], "Notatki RPG")
        self.assertEqual(self.manifest["display"], "standalone")
        self.assertTrue((KORZEN / self.manifest["start_url"]).is_file())

    def test_ikony(self):
        for ikona in self.manifest["icons"]:
            self.assertEqual(wymiary_png(KORZEN / ikona["src"]), ikona["sizes"], ikona["src"])
        zwykle = {i["sizes"] for i in self.manifest["icons"] if i["purpose"] == "any"}
        self.assertLessEqual({"192x192", "512x512"}, zwykle)
        self.assertIn("maskable", {i["purpose"] for i in self.manifest["icons"]})

    def test_strony_wskazuja_manifest_i_ten_sam_kolor(self):
        for nazwa in STRONY:
            strona = (KORZEN / nazwa).read_text(encoding="utf-8")
            self.assertIn('<link rel="manifest" href="manifest.webmanifest">', strona, nazwa)
            kolor = re.search(r'<meta name="theme-color" content="([^"]+)">', strona)
            self.assertIsNotNone(kolor, nazwa)
            self.assertEqual(kolor.group(1), self.manifest["theme_color"], nazwa)


if __name__ == "__main__":
    unittest.main()
