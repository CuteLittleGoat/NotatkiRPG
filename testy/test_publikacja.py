"""Test publikacji: czy któryś dokument nie zablokuje strony (Python 3.9+, bez dodatkowych pakietów).

    python3 -m unittest discover -s testy -p "test_*.py" -v

GitHub Pages przed publikacją przepuszcza dokumenty *.md przez własny program do szablonów.
Dwie otwierające klamry obok siebie albo klamra ze znakiem procentu są dla niego poleceniem —
gdy go nie rozumie, przerywa publikację CAŁEJ strony, a gracze zostają przy starej wersji.
Tak stało się 2026-12-22 (fragment kodu w analizie). Test szuka takich znaków w plikach, które
GitHub przetwarza. Jest celowo ostrzejszy od GitHuba: odrzuca też zapis, który by przeszedł.
"""

from __future__ import annotations

import subprocess
import unittest
from pathlib import Path

KORZEN = Path(__file__).resolve().parent.parent
ZAKAZANE = ("{" + "{", "{" + "%")
ROZSZERZENIA_DOKUMENTOW = (".md", ".markdown", ".mkdown", ".mkdn", ".mkd")


def niebezpieczne_wiersze(tekst: str) -> list[int]:
    """Numery wierszy (od 1), w których są znaki otwierające polecenie szablonu."""
    return [nr for nr, wiersz in enumerate(tekst.splitlines(), 1) if any(z in wiersz for z in ZAKAZANE)]


def czy_przetwarzany(sciezka: str, poczatek: bytes) -> bool:
    """Czy GitHub Pages przepuszcza ten plik przez szablony: dokumenty *.md oraz każdy plik
    zaczynający się od wiersza „---”. Foldery i pliki od kropki albo podkreślnika pomija."""
    if any(czesc[0] in "._" for czesc in Path(sciezka).parts):
        return False
    return sciezka.lower().endswith(ROZSZERZENIA_DOKUMENTOW) or poczatek.split(b"\n", 1)[0].rstrip() == b"---"


def pliki_repozytorium() -> list[str]:
    """Pliki, które trafią na GitHuba: zapisane w Git oraz nowe, jeszcze niedodane (bez ignorowanych)."""
    wynik = subprocess.run(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd=KORZEN, capture_output=True, check=True
    )
    return [p for p in wynik.stdout.decode("utf-8").split("\0") if p and (KORZEN / p).is_file()]


class TestPublikacji(unittest.TestCase):
    def test_dokumenty_nie_zablokuja_publikacji_strony(self):
        bledy, sprawdzone = [], 0
        for sciezka in pliki_repozytorium():
            with open(KORZEN / sciezka, "rb") as plik:
                poczatek = plik.read(16)
            if not czy_przetwarzany(sciezka, poczatek):
                continue
            sprawdzone += 1
            for nr in niebezpieczne_wiersze((KORZEN / sciezka).read_text(encoding="utf-8")):
                bledy.append(f"{sciezka}, wiersz {nr}")
        self.assertGreater(sprawdzone, 5, "test nie znalazł dokumentów — sprawdź, czy działa polecenie git")
        self.assertEqual(
            bledy,
            [],
            "Te miejsca mogą zatrzymać publikację całej strony na GitHub Pages (dwie klamry obok siebie albo klamra "
            "i procent). Rozdziel te znaki, np. spacją, albo opisz je słowami:\n  " + "\n  ".join(bledy),
        )

    def test_wykrywanie(self):
        dwie_klamry, klamra_procent = ZAKAZANE
        self.assertEqual(niebezpieczne_wiersze(f"a\nf\"{dwie_klamry}x\"\nb\n{klamra_procent} if %"), [2, 4])
        self.assertEqual(niebezpieczne_wiersze("{ a: { b: 1 } }\n${x}\n100 %}"), [])
        self.assertTrue(czy_przetwarzany("Analizy/Plik.md", b"# Tytul"))
        self.assertTrue(czy_przetwarzany("strona.html", b"---\r\ntitle: x"))
        self.assertFalse(czy_przetwarzany("aplikacja/js/mapa.js", b"const a = 1;"))
        self.assertFalse(czy_przetwarzany(".github/OPIS.md", b"# Tytul"))


if __name__ == "__main__":
    unittest.main()
