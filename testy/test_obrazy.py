"""Testy map z obrazkiem w skrypcie narzedzia/przygotuj_mape.py (Python 3.9+, bez dodatkowych pakietów).

    python3 -m unittest discover -s testy -p "test_*.py" -v

Obrazki PNG tworzy sam test; małe pliki JPG (kolorowy gradient 30 × 20 px) leżą w testy/obrazy/.
Oznaczenia P01–P26 odpowiadają planowi testów w Analizy/RozbudowaOMapyHybrydowe.md (rozdz. 14.1).
"""

from __future__ import annotations

import base64
import contextlib
import importlib.util
import io
import json
import re
import struct
import tempfile
import unittest
import zlib
from pathlib import Path

KORZEN = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("przygotuj_mape", KORZEN / "narzedzia" / "przygotuj_mape.py")
pm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pm)

ZWYKLY, PROGRESYWNY, SZARY, CMYK = ((KORZEN / "testy" / "obrazy" / f"{n}.jpg").read_bytes() for n in ("zwykly", "progresywny", "szary", "cmyk"))


# ---------------------------------------------------------------- budowanie obrazków
def kawalek(typ: bytes, dane: bytes = b"") -> bytes:
    return struct.pack(">I", len(dane)) + typ + dane + struct.pack(">I", zlib.crc32(typ + dane))


def png(szer=30, wys=20, rodzaj="rgb", dodatki: bytes = b"", piksele: bytes | None = None) -> bytes:
    kanaly, typ, paleta = {"rgb": (3, 2, b""), "przezroczysty": (4, 6, b""), "paleta": (1, 3, kawalek(b"PLTE", bytes(range(48))))}[rodzaj]
    if piksele is None:
        piksele = b"".join(b"\0" + bytes((x * 7 + y * 3 + k) % 16 for x in range(szer) for k in range(kanaly)) for y in range(wys))
    return b"".join((
        b"\x89PNG\r\n\x1a\n", kawalek(b"IHDR", struct.pack(">IIBBBBB", szer, wys, 8, typ, 0, 0, 0)), paleta, dodatki,
        kawalek(b"IDAT", zlib.compress(piksele)), kawalek(b"IEND"),
    ))


def exif(obrot=1, tekst=b"TAJNY-APARAT") -> bytes:
    """Segment EXIF z polem „orientacja”, nazwą aparatu i położeniem GPS (wymyślonym)."""
    wpisy = struct.pack("<HHIHH", 0x0112, 3, 1, obrot, 0) + struct.pack("<HHII", 0x8825, 4, 1, 60)
    tiff = b"II*\0" + struct.pack("<I", 8) + struct.pack("<H", 2) + wpisy + struct.pack("<I", 0)
    dane = b"Exif\0\0" + tiff + tekst + b" TAJNE-GPS 50.0N 20.0E"
    return b"\xff\xe1" + struct.pack(">H", len(dane) + 2) + dane


def wstaw_za_poczatkiem(jpg: bytes, segment: bytes) -> bytes:
    return jpg[:2] + segment + jpg[2:]


def adres(dane: bytes, typ: str | None = None) -> str:
    return f"data:image/{typ or ('png' if dane[:4] == bytes([137]) + b'PNG' else 'jpeg')};base64,{base64.b64encode(dane).decode()}"


# ---------------------------------------------------------------- uruchamianie skryptu
def rysunek(zawartosc: str, szer=1200, wys=800) -> str:
    return f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {szer} {wys}">{zawartosc}</svg>'


def obrazek(href: str, dodatek="", x=0, y=0, w=1200, h=800) -> str:
    return f'<image x="{x}" y="{y}" width="{w}" height="{h}" href="{href}" {dodatek}/>'


class Wynik:
    def __init__(self, kod, wyjscie, mapa):
        self.kod, self.wyjscie, self.mapa = kod, wyjscie, mapa

    def obrazy(self) -> list[bytes]:
        return [base64.b64decode(b) for b in re.findall(r"data:image/(?:png|jpeg);base64,([^\"]+)", self.mapa)]


def zbuduj(zawartosc: str, pliki: dict[str, bytes] | None = None, szer=1200, wys=800, *argumenty, elementy=()) -> Wynik:
    with tempfile.TemporaryDirectory() as t:
        folder = Path(t)
        for nazwa, dane in (pliki or {}).items():
            (folder / nazwa).write_bytes(dane)
        (folder / "Rysunek.svg").write_text(rysunek(zawartosc, szer, wys), encoding="utf-8")
        mapa = {"id": "m", "nazwa": "M", "plik": "mapa_m.svg", "zrodlo": {"plik": "Rysunek.svg", "obszar": f"0 0 {szer} {wys}"}}
        (folder / "kampania.json").write_text(json.dumps({"id": "t", "wersjaMapy": "x", "mapy": [mapa], "elementy": list(elementy)}), encoding="utf-8")
        wyjscie = io.StringIO()
        with contextlib.redirect_stdout(wyjscie), contextlib.redirect_stderr(wyjscie):
            kod = pm.main([str(folder), *argumenty])
        plik = folder / "mapa_m.svg"
        return Wynik(kod, wyjscie.getvalue(), plik.read_text(encoding="utf-8") if plik.exists() else "")


def miejsce(zawartosc: str, id_miejsca="chata") -> str:
    return f'<g data-element="{id_miejsca}"><title>Chata</title>{zawartosc}</g>'


STREFA = '<rect data-strefa="true" x="100" y="100" width="60" height="40" fill="#00c8ff"/>'
TLO = obrazek("Obraz_tlo.jpg")
PLIKI = {"Obraz_tlo.jpg": ZWYKLY}


class Pomocnicze(unittest.TestCase):
    def dobrze(self, w: Wynik):
        self.assertEqual(w.kod, 0, w.wyjscie)
        self.assertNotIn("base64", w.wyjscie, "raport wypisał dane obrazka")
        return w

    def zle(self, w: Wynik, *fragmenty):
        self.assertEqual(w.kod, 1, w.wyjscie)
        self.assertEqual(w.mapa, "", "mimo błędu powstał plik mapy")
        self.assertIn("Nie zapisano żadnego pliku", w.wyjscie)
        self.assertNotIn("base64,", w.wyjscie, "komunikat wypisał dane obrazka")
        for f in fragmenty:
            self.assertIn(f, w.wyjscie)


class TestObrazkow(Pomocnicze):
    def test_p01_plik_obok_i_osadzony_daja_te_sama_mape(self):
        z_pliku = self.dobrze(zbuduj(TLO, PLIKI))
        osadzony = self.dobrze(zbuduj(obrazek(adres(ZWYKLY))))
        self.assertEqual(z_pliku.mapa, osadzony.mapa)
        self.assertIn('preserveAspectRatio="none"', z_pliku.mapa)
        self.assertNotIn("Obraz_tlo.jpg", z_pliku.mapa)

    def test_p02_rodzaje_png_i_jpg_bez_zmiany_pikseli(self):
        for nazwa, dane in {
            "png": png(), "png z paletą": png(rodzaj="paleta"), "png przezroczysty": png(rodzaj="przezroczysty"),
            "jpg": ZWYKLY, "jpg progresywny": PROGRESYWNY, "jpg szary": SZARY,
        }.items():
            with self.subTest(nazwa):
                w = self.dobrze(zbuduj(obrazek(adres(dane))))
                wynik = w.obrazy()[0]
                if dane[:4] == b"\x89PNG":
                    self.assertEqual(wynik, dane)
                else:
                    # Od tablic i nagłówka obrazu (DQT/SOF) aż do końca wszystko zostaje bajt w bajt.
                    self.assertEqual(wynik[wynik.index(b"\xff\xdb"):], dane[dane.index(b"\xff\xdb"):])

    def test_p03_href_i_xlink(self):
        x = lambda href, xlink: f'<image width="1200" height="800" {href} {xlink}/>'  # noqa: E731
        a, b = f'href="{adres(ZWYKLY)}"', f'xlink:href="{adres(ZWYKLY)}"'
        mapy = {self.dobrze(zbuduj(x(*p))).mapa for p in ((a, ""), ("", b), (a, b))}
        self.assertEqual(len(mapy), 1)
        self.zle(zbuduj(x(a, f'xlink:href="{adres(SZARY)}"')), "dwa różne adresy")
        self.zle(zbuduj('<image width="1200" height="800"/>'), "brak adresu")

    def test_p04_inne_formaty(self):
        for nazwa, href in {
            "gif": adres(b"GIF89a....", "gif"), "svg": adres(b"<svg/>", "svg+xml"), "webp": adres(b"RIFF....WEBP", "webp"),
            "plik webp": "Obraz.webp", "plik heic": "Obraz.heic",
        }.items():
            with self.subTest(nazwa):
                self.zle(zbuduj(obrazek(href), {"Obraz.webp": b"RIFF", "Obraz.heic": b"x"}), "obsługiwane są JPG i PNG", "przygotuj_obraz.cjs")
        self.zle(zbuduj(obrazek(adres(b"<svg onload='x'/>", "png"))), "to nie jest plik")

    def test_p05_adresy_i_foldery(self):
        for href in ("https://przyklad.example/a.png", "//przyklad.example/a.png", "../Obraz_tlo.jpg", "obrazy/Obraz_tlo.jpg",
                     "file:///Obraz_tlo.jpg", "javascript:alert(1)", "Obraz tło.jpg", "#obraz", ""):
            with self.subTest(href):
                self.zle(zbuduj(obrazek(href), PLIKI))
        self.zle(zbuduj(obrazek("Obraz_brak.jpg")), "Obraz_brak.jpg", "nie ma takiego pliku")

    def test_p06_base64(self):
        dane = base64.b64encode(ZWYKLY).decode()
        zawiniete = "data:image/jpeg;base64," + "&#10;".join(dane[i : i + 76] for i in range(0, len(dane), 76))
        self.assertEqual(self.dobrze(zbuduj(obrazek(zawiniete))).mapa, zbuduj(TLO, PLIKI).mapa)
        self.zle(zbuduj(obrazek("data:image/png;base64,@@@")), "Base64")

    def test_p07_animacja_cmyk_i_obrot(self):
        self.zle(zbuduj(obrazek(adres(png(dodatki=kawalek(b"acTL", struct.pack(">II", 2, 0)))))), "animowany")
        self.zle(zbuduj(obrazek(adres(CMYK))), "CMYK")
        self.zle(zbuduj(obrazek(adres(wstaw_za_poczatkiem(ZWYKLY, exif(obrot=6))))), "obrócone", "przygotuj_obraz.cjs")

    def test_p08_uszkodzone(self):
        zla_suma = bytearray(png())
        zla_suma[40] ^= 1
        for nazwa, dane in {
            "ucięty png": png()[:-20], "ucięty jpg": ZWYKLY[: len(ZWYKLY) - 60], "jpg bez końca": ZWYKLY[:-2], "zła suma": bytes(zla_suma),
            "sam początek png": b"\x89PNG\r\n\x1a\n", "sam początek jpg": b"\xff\xd8", "pusty": b"",
        }.items():
            with self.subTest(nazwa):
                self.zle(zbuduj(obrazek("Obraz_x.jpg" if dane[:1] != b"\x89" else "Obraz_x.png"), {"Obraz_x.jpg": dane, "Obraz_x.png": dane}))
        # Nagłówek z ogromnymi wymiarami — odrzucony bez rozpakowywania pikseli.
        self.zle(zbuduj(obrazek(adres(png(60000, 40000, piksele=b"x")))), "za duży")

    def test_p09_limity(self):
        L = pm.LIMITY_OBRAZOW
        bok = int(L["piksele"] ** 0.5)
        pusty = lambda s, w: png(s, w, piksele=b"x")  # sam nagłówek — skrypt nie rozpakowuje pikseli  # noqa: E731
        kwadrat = lambda d: zbuduj(obrazek(adres(d), w=800), szer=800)  # noqa: E731
        self.dobrze(kwadrat(pusty(bok, bok)))
        self.zle(kwadrat(pusty(bok + 1, bok + 1)), "za duży")
        waski = lambda s: zbuduj(obrazek(adres(pusty(s, s // 8)), h=1200 / 8))  # noqa: E731
        self.dobrze(waski(L["bok"]))
        self.zle(waski(L["bok"] + 8), "dłuższy bok")
        # Liczba bajtów: obrazek dopełniony danymi, których skrypt nie usuwa.
        baza = len(png(dodatki=kawalek(b"iCCP", b"")))
        self.dobrze(zbuduj(obrazek(adres(png(dodatki=kawalek(b"iCCP", b"\0" * (L["bajty"] - baza)))))))
        self.zle(zbuduj(obrazek(adres(png(dodatki=kawalek(b"iCCP", b"\0" * (L["bajty"] - baza + 1)))))), "za duży")
        duzy = adres(png(dodatki=kawalek(b"iCCP", b"\0" * (L["suma_bajtow"] // 2))))
        self.zle(zbuduj(obrazek(duzy) * 2), "razem za duże")
        self.zle(zbuduj(obrazek(adres(pusty(3900, 2600))) * 2), "razem za duże")
        self.dobrze(zbuduj(TLO * L["liczba"], PLIKI))
        self.zle(zbuduj(TLO * (L["liczba"] + 1), PLIKI), "za dużo obrazków")

    def test_p10_metadane_i_ogon(self):
        komentarz = b"\xff\xfe" + struct.pack(">H", 2 + 15) + b"TAJNY-KOMENTARZ"
        miniaturka = b"\xff\xe0" + struct.pack(">H", 2 + 5 + 9 + 3) + b"JFIF\0" + b"\1\2\0\0\1\0\1" + b"\1\1" + b"TAJ"
        jpg = wstaw_za_poczatkiem(ZWYKLY, miniaturka + exif() + komentarz) + b"TAJNY-OGON" * 9
        dane_png = png(dodatki=kawalek(b"tEXt", b"Comment\0TAJNY-KOMENTARZ") + kawalek(b"eXIf", b"TAJNE-GPS")) + b"TAJNY-OGON" * 9
        for dane in (jpg, dane_png):
            w = self.dobrze(zbuduj(obrazek(adres(dane))))
            self.assertNotIn(b"TAJ", w.obrazy()[0])
            self.assertNotIn("TAJ", w.wyjscie)
            self.assertRegex(w.wyjscie, r"usunięto \d{2,} B metadanych")

    def test_p11_warstwa_mg_i_nalezy_do(self):
        w = self.dobrze(zbuduj(
            TLO + f'<g class="tylko-mg">{obrazek("Obraz_tajny.png")}</g>' + miejsce(STREFA)
            + f'<g data-nalezy-do="chata">{obrazek("Obraz_wieza.png", x=300, y=300, w=60, h=40)}</g>',
            {**PLIKI, "Obraz_tajny.png": png(rodzaj="paleta"), "Obraz_wieza.png": png()},
        ))
        self.assertEqual(len(w.obrazy()), 2)
        self.assertNotIn("tajny", w.wyjscie)
        self.assertIn('data-nalezy-do="chata"', w.mapa)

    def test_ukryty_albo_przyciety_obrazek_to_blad(self):
        # W programie graficznym go nie widać, ale cały trafiłby do publicznego pliku mapy.
        for zawartosc in (
            obrazek("Obraz_tlo.jpg", 'style="display:none"'), obrazek("Obraz_tlo.jpg", 'visibility="hidden"'),
            f'<g style="display:none">{TLO}</g>', obrazek("Obraz_tlo.jpg", 'clip-path="url(#k)"'), f'<g mask="url(#k)">{TLO}</g>',
        ):
            with self.subTest(zawartosc[:60]):
                self.zle(zbuduj(zawartosc, PLIKI), "ukryty albo przycięty")
        w = self.dobrze(zbuduj(obrazek("Obraz_tlo.jpg", 'style="opacity:0.5;image-rendering:auto"'), PLIKI))
        self.assertRegex(w.mapa, r'<image[^>]*opacity="0.5"')

    def test_p18_proporcje_i_kadr(self):
        self.dobrze(zbuduj(obrazek("Obraz_tlo.jpg", h=796), PLIKI))
        self.zle(zbuduj(obrazek("Obraz_tlo.jpg", h=760), PLIKI), "rozciągnięty", "30×20", "1200×760")
        self.dobrze(zbuduj(obrazek("Obraz_tlo.jpg", x=-0.5, y=-0.5, w=1201.5, h=801), PLIKI))
        self.zle(zbuduj(obrazek("Obraz_tlo.jpg", x=-60, y=0), PLIKI), "wystaje poza mapę")
        self.zle(zbuduj(obrazek("Obraz_tlo.jpg", w=0), PLIKI), "większe od zera")
        self.zle(zbuduj('<image width="50%" height="800" href="Obraz_tlo.jpg"/>', PLIKI), "nie jest zwykłą liczbą")

    def test_p19_skala_mapy(self):
        self.zle(zbuduj(obrazek("Obraz_tlo.jpg", w=2400, h=1600), PLIKI, 2400, 1600), "1000–1600 jednostek")
        self.zle(zbuduj(obrazek("Obraz_tlo.jpg", w=300, h=200), PLIKI, 300, 200), "1000–1600 jednostek")
        self.dobrze(zbuduj('<rect width="2400" height="1600" fill="#fff"/>', None, 2400, 1600))

    def test_p20_blad_w_jednej_mapie_nie_zapisuje_zadnej(self):
        with tempfile.TemporaryDirectory() as t:
            folder = Path(t)
            (folder / "dobry.svg").write_text(rysunek(f"{obrazek(adres(ZWYKLY))}{miejsce(STREFA)}"), encoding="utf-8")
            (folder / "zly.svg").write_text(rysunek(obrazek("Obraz_brak.jpg")), encoding="utf-8")
            mapy = [{"id": n, "plik": f"mapa_{n}.svg", "zrodlo": {"plik": f"{n}.svg", "obszar": "0 0 1200 800"}} for n in ("dobry", "zly")]
            (folder / "kampania.json").write_text(json.dumps({"mapy": mapy, "elementy": []}), encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                self.assertEqual(pm.main([str(folder)]), 1)
            self.assertEqual(list(folder.glob("mapa_*")), [])

    def test_p21_sprawdz_nie_zapisuje_a_wynik_jest_powtarzalny(self):
        self.assertEqual(zbuduj(TLO, PLIKI, 1200, 800, "--sprawdz").mapa, "")
        self.assertEqual(zbuduj(TLO + miejsce(STREFA), PLIKI).mapa, zbuduj(TLO + miejsce(STREFA), PLIKI).mapa)

    def test_p24_obrazek_w_definicjach(self):
        for znacznik in ("defs", "pattern", "mask", "clipPath", "symbol", "marker"):
            with self.subTest(znacznik):
                tresc = f'<{znacznik} id="k">{TLO}</{znacznik}>'
                if znacznik == "pattern":
                    tresc += '<rect width="1200" height="800" fill="url(#k)"/>'
                self.zle(zbuduj(tresc, PLIKI), "nie może leżeć")

    def test_p25_malo_pikseli_to_tylko_uwaga(self):
        self.assertIn("mało pikseli", self.dobrze(zbuduj(TLO, PLIKI)).wyjscie)
        self.assertNotIn("mało pikseli", self.dobrze(zbuduj(obrazek("a.png"), {"a.png": png(1800, 1200, piksele=b"x")})).wyjscie)
        self.assertIn("nie widzi, co jest na obrazku", zbuduj(TLO, PLIKI).wyjscie)

    def test_p26_formaty_i_limity_w_specyfikacji(self):
        """Tabela w Template/Specyfikacja_rysunku_mapy.md mówi to samo co skrypt."""
        tekst = (KORZEN / "Template" / "Specyfikacja_rysunku_mapy.md").read_text(encoding="utf-8")
        rozdzial = tekst[tekst.index("\n## 18. Mapy z obrazkiem") :]
        przyjmowane = re.findall(r"^\| \*\*([A-Z]+)\*\*[^|]*\| \*\*tak", rozdzial, re.MULTILINE)
        self.assertEqual(tuple(przyjmowane), pm.FORMATY_OBRAZOW)
        L = pm.LIMITY_OBRAZOW
        for zdanie in (
            f"| Dłuższy bok obrazka | 1600–3000 px | {L['bok']} px |",
            f"| {L['piksele'] / 10**6:.1f} mln |".replace(".", ","),
            f"| {L['bajty'] // 2**20} MB |",
            f"| {L['suma_bajtow'] // 2**20} MB |",
            f"| {L['suma_pikseli'] // 10**6} mln |",
            f"| {L['liczba']} |",
        ):
            self.assertIn(zdanie, rozdzial)

    def test_limity_w_aplikacji_takie_same_jak_w_skrypcie(self):
        js = (KORZEN / "aplikacja" / "js" / "mapa.js").read_text(encoding="utf-8")

        def stala(nazwa):
            wzor = re.search(rf"const {nazwa} = ([\d *]+);", js).group(1)
            liczby = [int(x) for x in re.findall(r"\d+", wzor)]
            if "**" in wzor:  # postać a * 2 ** 20
                return liczby[0] * liczby[1] ** liczby[2]
            return liczby[0] * liczby[1]

        self.assertEqual(stala("MAX_PIKSELI"), pm.LIMITY_OBRAZOW["piksele"])
        # Zapis Base64 jest o 1/3 dłuższy od obrazka — musi się zmieścić każdy, który przepuszcza skrypt.
        self.assertGreaterEqual(stala("MAX_ADRES_OBRAZU"), pm.LIMITY_OBRAZOW["bajty"] * 4 / 3 + 100)


class TestStref(Pomocnicze):
    def strefa(self, ksztalt: str, **kw) -> Wynik:
        return zbuduj(TLO + miejsce(ksztalt), PLIKI, **kw)

    def test_p12_ksztalty(self):
        for ksztalt, geometria in (
            ('<rect data-strefa="true" x="10" y="20" width="60" height="40" rx="3" style="fill:#f0a;stroke:#000;fill-opacity:.4"/>', 'x="10" y="20" width="60" height="40" rx="3"'),
            ('<circle data-strefa="true" cx="90" cy="60" r="20" fill="#f0a"/>', 'cx="90" cy="60" r="20"'),
            ('<ellipse data-strefa="true" cx="90" cy="60" rx="20" ry="9" class="x" opacity=".2"/>', 'cx="90" cy="60" rx="20" ry="9"'),
            ('<polygon data-strefa="true" points="10,10 80,10 40,70" stroke="#f0a"/>', 'points="10,10 80,10 40,70"'),
            ('<path data-strefa="true" d="m 10,10 80,0 0,60" fill="#f0a"/>', 'd="m 10,10 80,0 0,60"'),  # niedomknięta — dozwolona
        ):
            with self.subTest(ksztalt[:9]):
                w = self.dobrze(self.strefa(ksztalt))
                znacznik = re.search(r'<\w+ [^>]*data-strefa="true"[^>]*>', w.mapa).group(0)
                self.assertIn(geometria, znacznik)
                self.assertIn('fill="transparent"', znacznik)
                self.assertIn('stroke="none"', znacznik)
                for slad in ("f0a", "style", "class", "opacity"):
                    self.assertNotIn(slad, znacznik)

    def test_p13_zle_miejsce_znacznika(self):
        self.zle(zbuduj(TLO + STREFA, PLIKI), "poza grupą miejsca")
        self.zle(self.strefa('<text data-strefa="true" x="9" y="9">a</text>'), "wolno stawiać tylko na")
        self.zle(self.strefa('<rect data-strefa="tak" x="9" y="9" width="50" height="50"/>'), "wolno stawiać tylko na")

    def test_p14_bledna_geometria(self):
        for ksztalt in (
            '<rect data-strefa="true" x="1" y="1" width="0" height="50"/>', '<rect data-strefa="true" x="nan" y="1" width="50" height="50"/>',
            '<rect data-strefa="true" x="1" y="1" width="-50" height="50"/>', '<rect data-strefa="true" x="1" y="1" height="50"/>',
            '<circle data-strefa="true" cx="50" cy="50" r="inf"/>', '<circle data-strefa="true" cx="50" cy="50" r="0.5"/>',
            '<polygon data-strefa="true" points="10,10 90,90"/>', '<polygon data-strefa="true" points="10,10 50,50 90,90"/>',
            '<polygon data-strefa="true" points="10,10 nan,50 90,20"/>', '<path data-strefa="true" d=""/>', '<path data-strefa="true" d="M0 0 X9"/>',
        ):
            with self.subTest(ksztalt):
                self.zle(self.strefa(ksztalt), "„chata”")
        self.zle(self.strefa('<rect data-strefa="true" x="1290" y="1" width="50" height="50"/><rect x="10" y="10" width="9" height="9"/>'), "poza mapą")

    def test_p15_przeksztalcenia_warstw_zostaja(self):
        w = self.dobrze(zbuduj(f'{TLO}<g transform="translate(300,200)"><g transform="scale(2)">{miejsce(STREFA.replace("/>", " transform=" + chr(34) + "rotate(10)" + chr(34) + "/>"))}</g></g>', PLIKI))
        for t in ("translate(300,200)", "scale(2)", "rotate(10)"):
            self.assertIn(t, w.mapa)
        # Położenie na mapie liczone z przekształceniami: ta sama strefa przesunięta poza mapę to błąd.
        self.zle(zbuduj(f'{TLO}<g transform="translate(1200,0)">{miejsce(STREFA + chr(60) + "rect x=" + chr(34) + "-900" + chr(34) + " y=" + chr(34) + "9" + chr(34) + " width=" + chr(34) + "9" + chr(34) + " height=" + chr(34) + "9" + chr(34) + "/>")}</g>', PLIKI), "poza mapą")

    def test_p16_dwie_strefy_jednego_miejsca(self):
        w = self.dobrze(self.strefa(STREFA + STREFA.replace('y="100"', 'y="200"'), elementy=[{"id": "chata", "nazwa": "Chata", "mapa": "m"}]))
        self.assertIn("chata (2)", w.wyjscie)
        self.assertIn("1 element(ów)", w.wyjscie)
        self.assertEqual(w.mapa.count("data-strefa"), 2)
        self.assertNotIn("NOWE ELEMENTY", w.wyjscie)

    def test_p17_mapa_z_obrazkiem_zawsze_w_kolorach_rysunku(self):
        wektory = '<style>.h{stroke:#f3ead2}</style>' + miejsce('<circle cx="50" cy="50" r="9" fill="#8f8170"/><text class="h" x="60" y="50" font-size="12" fill="#2b2116">Brama</text>', "brama")
        w = self.dobrze(zbuduj(TLO + wektory, PLIKI))
        self.assertNotRegex(w.mapa, r"ds-[fks]\d|\.ds-")
        self.assertNotIn(".motyw-", w.mapa)
        self.assertIn('fill="#8f8170"', w.mapa)
        self.assertRegex(w.mapa, r"\.h\{[^}]*stroke:#f3ead2")
        bez_obrazka = self.dobrze(zbuduj(wektory))
        self.assertRegex(bez_obrazka.mapa, r"\.ds-")
        self.assertIn(".motyw-bursztynowy", bez_obrazka.mapa)

    def test_p23_czerwona_przerywana_oznaczona_jako_strefa(self):
        self.zle(self.strefa('<rect data-strefa="true" x="9" y="9" width="60" height="60" fill="none" stroke="#9b2f1c" stroke-dasharray="5 3"/>'), "czerwona linia przerywana")


if __name__ == "__main__":
    unittest.main()
