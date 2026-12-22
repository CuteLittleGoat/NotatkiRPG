#!/usr/bin/env python3
"""Przygotowanie map dla graczy z rysunku Mistrza Gry.

Użycie (z katalogu głównego repozytorium):

    python3 narzedzia/przygotuj_mape.py kampanie/Iliac             # mapy według kampanie/Iliac/kampania.json
    python3 narzedzia/przygotuj_mape.py kampanie/Iliac --sprawdz   # tylko sprawdza, niczego nie zapisuje

Konwencja rysunku od MG (szczegóły: kampanie/README.md):

* miejsce klikalne:      <g data-element="id-miejsca"> ... </g>
* grafika miejsca poza jego grupą (zasłaniana i odkrywana razem z nim):
                         <g data-nalezy-do="id-miejsca"> ... </g>
* treść tylko dla MG:    <g class="tylko-mg"> ... </g>
* obrazek (skan, zdjęcie, ilustracja): <image href="Obraz_nazwa.jpg" .../> — plik JPG albo
                         PNG leżący obok rysunku; skrypt osadza go w mapie
* strefa kliknięcia na obrazku: kształt z data-strefa="true" w grupie miejsca

Miejsca „do odkrycia” (w manifeście "widocznyDomyslnie": false) rysuje się jak każde
inne miejsce — trafiają do mapy graczy, a zasłania je aplikacja, dopóki admin ich nie
odkryje (Template/Specyfikacja_rysunku_mapy.md, rozdział 5.7).

Skrypt:

1. usuwa wszystkie grupy „tylko-mg”, komentarze, opisy rysunku i jego arkusze
   stylów <style> (każdy, w dowolnym miejscu rysunku),
2. sprawdza, czy nie zostało nic podejrzanego (dopisek „dla MG”, czerwone linie
   przerywane) — jeśli tak, przerywa pracę,
3. wycina obszar każdej mapy z manifestu (mapy[].zrodlo.obszar),
   sprawdza strefy kliknięcia i obrazki, usuwa z obrazków metadane (np. miejsce
   wykonania zdjęcia) i osadza je w pliku mapy,
4. dodaje kolory stylu Data-Slate (fosfor na ciemnym tle; osobne kolory dla
   każdego motywu — aplikacja przełącza je klasą „motyw-…”); oryginalne kolory
   rysunku zostają w atrybutach i widać je w trybie „oryginalny” (klasa
   „motyw-oryginalny” — wtedy reguły fosforu nie działają); mapa z obrazkiem ma
   zawsze kolory rysunku,
5. zapisuje pliki map (mapy[].plik) i porównuje elementy z manifestem.

Skrypt NIGDY nie wypisuje treści usuniętych ani podejrzanych fragmentów —
podaje tylko ich liczbę i położenie, żeby nie zdradzać spoilerów osobie,
która go uruchamia. Nie wie też, co jest NA obrazku — to musi obejrzeć człowiek.

Wymaga wyłącznie Pythona 3.9+ (biblioteka standardowa).
"""

from __future__ import annotations

import argparse
import base64
import binascii
import copy
import json
import math
import re
import struct
import sys
import zlib
import xml.etree.ElementTree as ET
from pathlib import Path

SVG_NS = "http://www.w3.org/2000/svg"
XLINK_NS = "http://www.w3.org/1999/xlink"
ET.register_namespace("", SVG_NS)
ET.register_namespace("xlink", XLINK_NS)

# ---------------------------------------------------------------------------
# Motywy ekranu. Te same nazwy i kolory są w aplikacja/css/slate.css
# (zmienne --tlo i --fosfor) i w MOTYWY w aplikacja/js/konfiguracja.js.
# Dodanie motywu = wpis tutaj + w CSS + w konfiguracja.js
# + ponowne uruchomienie skryptu dla każdej kampanii.
# ---------------------------------------------------------------------------
MOTYWY = {
    "zielony": {"tlo": "#020b05", "fosfor": "#6cf58c"},
    "bursztynowy": {"tlo": "#0d0702", "fosfor": "#ffb347"},
    "czerwony": {"tlo": "#0d0303", "fosfor": "#ff5c4d"},
}
MOTYW_DOMYSLNY = "zielony"
# Tryb bez fosforu: mapa w kolorach rysunku (interfejs aplikacji zostaje zielony).
MOTYW_ORYGINALNY = "oryginalny"
# Obwódka napisów z klasą „h” w trybie oryginalnym, gdy rysunek nie podaje własnej.
OBWODKA_DOMYSLNA = "#ffffff"

# Jasność wypełnień: małe kształty (ikony, „tusz”) świecą pełną mocą,
# duże plamy (morze, teren) są przygaszone, żeby nie oślepiały.
WYPELNIENIE_MAX_DUZE = 0.40
POLE_MALE = 300.0  # jednostek² — do tej wielkości kształt traktujemy jak tusz
POLE_DUZE = 40000.0  # od tej wielkości — jak plama terenu
TEKSTURA = 0.55  # przygaszenie wzorów (kreskowanie, kropki) w <pattern>

ZNACZNIKI_GRAFIKI = {"rect", "circle", "ellipse", "line", "polyline", "polygon", "path", "text", "image", "use"}
WLASCIWOSCI_KOLORU = ("fill", "stroke", "stop-color")


class BladPrzygotowania(Exception):
    """Błąd, po którym skrypt kończy pracę bez zapisywania plików."""


# ---------------------------------------------------------------------------
# Pomocnicze
# ---------------------------------------------------------------------------
def lokalna(tag) -> str:
    if not isinstance(tag, str):
        return ""
    return tag.split("}", 1)[1] if "}" in tag else tag


def klasy(el) -> list[str]:
    return (el.get("class") or "").split()


def dodaj_klase(el, nazwa: str) -> None:
    if not nazwa:
        return
    obecne = klasy(el)
    if nazwa not in obecne:
        obecne.append(nazwa)
    el.set("class", " ".join(obecne))


def liczba(tekst, domyslna=0.0) -> float:
    if tekst is None:
        return domyslna
    m = re.match(r"\s*(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)", str(tekst))
    return float(m.group(1)) if m else domyslna


def styl_na_slownik(styl: str | None) -> dict[str, str]:
    wynik: dict[str, str] = {}
    for kawalek in (styl or "").split(";"):
        if ":" in kawalek:
            k, v = kawalek.split(":", 1)
            wynik[k.strip()] = v.strip()
    return wynik


def slownik_na_styl(slownik: dict[str, str]) -> str:
    return ";".join(f"{k}:{v}" for k, v in slownik.items())


def wlasciwosc(el, nazwa: str) -> str | None:
    """Wartość właściwości z atrybutu albo z atrybutu style (style ma pierwszeństwo)."""
    styl = styl_na_slownik(el.get("style"))
    if nazwa in styl:
        return styl[nazwa]
    return el.get(nazwa)


def do_atrybutu(el, nazwa: str) -> None:
    """Przenosi właściwość z atrybutu style do zwykłego atrybutu (np. fill).

    Zwykły atrybut przegrywa z regułami CSS motywów (klasy ds-…), więc w motywach
    fosforu działa kolor z reguł, a w trybie oryginalnym — kolor z atrybutu.
    Ta sama wartość w style wygrałaby z regułami i zepsuła motywy."""
    styl = styl_na_slownik(el.get("style"))
    if nazwa not in styl:
        return
    el.set(nazwa, styl.pop(nazwa))
    if styl:
        el.set("style", slownik_na_styl(styl))
    else:
        del el.attrib["style"]


def usun_wlasciwosc(el, nazwa: str) -> None:
    if nazwa in el.attrib:
        del el.attrib[nazwa]
    if el.get("style"):
        styl = styl_na_slownik(el.get("style"))
        if nazwa in styl:
            del styl[nazwa]
            if styl:
                el.set("style", slownik_na_styl(styl))
            else:
                del el.attrib["style"]


# ---------------------------------------------------------------------------
# Kolory
# ---------------------------------------------------------------------------
NAZWANE_KOLORY = {
    "black": (0, 0, 0),
    "white": (255, 255, 255),
    "red": (255, 0, 0),
    "green": (0, 128, 0),
    "blue": (0, 0, 255),
    "gray": (128, 128, 128),
    "grey": (128, 128, 128),
    "silver": (192, 192, 192),
    "maroon": (128, 0, 0),
    "darkred": (139, 0, 0),
    "crimson": (220, 20, 60),
    "firebrick": (178, 34, 34),
    "brown": (165, 42, 42),
    "orange": (255, 165, 0),
    "yellow": (255, 255, 0),
}


def parsuj_kolor(wartosc: str | None):
    """Zwraca (r, g, b) w zakresie 0–255 albo None, gdy to nie kolor (none, url(...), itp.)."""
    if wartosc is None:
        return None
    w = wartosc.strip().lower()
    if not w or w in ("none", "transparent", "inherit", "currentcolor") or w.startswith("url("):
        return None
    if w.startswith("#"):
        h = w[1:]
        if len(h) in (3, 4):
            return tuple(int(c * 2, 16) for c in h[:3])
        if len(h) in (6, 8):
            return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))
        return None
    m = re.match(r"rgba?\(\s*([\d.]+)%?\s*,\s*([\d.]+)%?\s*,\s*([\d.]+)%?", w)
    if m:
        return tuple(min(255, int(float(x))) for x in m.groups())
    return NAZWANE_KOLORY.get(w)


def intensywnosc(rgb) -> float:
    """„Ile tuszu”: 1 = czarny tusz (świeci pełną mocą), 0 = jasny papier (tło)."""
    def liniowy(c: float) -> float:
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = rgb
    y = 0.2126 * liniowy(r) + 0.7152 * liniowy(g) + 0.0722 * liniowy(b)
    f = y ** (1 / 3) if y > 216 / 24389 else (24389 / 27 * y + 16) / 116
    jasnosc = (116 * f - 16) / 100
    return max(0.0, min(1.0, (1.0 - jasnosc - 0.05) / 0.70))


def czy_czerwony(rgb) -> bool:
    r, g, b = (c / 255.0 for c in rgb)
    mx, mn = max(r, g, b), min(r, g, b)
    if mx < 0.35 or mx - mn < 0.25 or mx != r:
        return False
    odcien = ((g - b) / (mx - mn)) * 60.0
    return -20.0 <= odcien <= 15.0


def mieszaj(tlo: str, fosfor: str, udzial: float) -> str:
    t = parsuj_kolor(tlo)
    f = parsuj_kolor(fosfor)
    wynik = (round(t[i] + (f[i] - t[i]) * udzial) for i in range(3))
    return "#" + "".join(f"{c:02x}" for c in wynik)


def skala_wypelnienia(pole: float | None) -> float:
    if pole is None:
        return WYPELNIENIE_MAX_DUZE
    if pole <= POLE_MALE:
        return 1.0
    if pole >= POLE_DUZE:
        return WYPELNIENIE_MAX_DUZE
    t = (math.log10(pole) - math.log10(POLE_MALE)) / (math.log10(POLE_DUZE) - math.log10(POLE_MALE))
    t = t * t * (3 - 2 * t)
    return 1.0 - (1.0 - WYPELNIENIE_MAX_DUZE) * t


# ---------------------------------------------------------------------------
# Geometria (zgrubne prostokąty otaczające — wystarczą do przydziału do obszaru)
# ---------------------------------------------------------------------------
def mnoz(a, b):
    a1, b1, c1, d1, e1, f1 = a
    a2, b2, c2, d2, e2, f2 = b
    return (
        a1 * a2 + c1 * b2,
        b1 * a2 + d1 * b2,
        a1 * c2 + c1 * d2,
        b1 * c2 + d1 * d2,
        a1 * e2 + c1 * f2 + e1,
        b1 * e2 + d1 * f2 + f1,
    )


JEDNOSTKOWA = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)


def parsuj_transform(tekst: str | None):
    m = JEDNOSTKOWA
    if not tekst:
        return m
    for nazwa, argumenty in re.findall(r"(\w+)\s*\(([^)]*)\)", tekst):
        a = [float(x) for x in re.findall(r"-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?", argumenty)]
        if nazwa == "matrix" and len(a) == 6:
            t = tuple(a)
        elif nazwa == "translate":
            t = (1, 0, 0, 1, a[0] if a else 0, a[1] if len(a) > 1 else 0)
        elif nazwa == "scale":
            sx = a[0] if a else 1
            sy = a[1] if len(a) > 1 else sx
            t = (sx, 0, 0, sy, 0, 0)
        elif nazwa == "rotate":
            kat = math.radians(a[0] if a else 0)
            cos, sin = math.cos(kat), math.sin(kat)
            obrot = (cos, sin, -sin, cos, 0, 0)
            if len(a) >= 3:
                cx, cy = a[1], a[2]
                t = mnoz(mnoz((1, 0, 0, 1, cx, cy), obrot), (1, 0, 0, 1, -cx, -cy))
            else:
                t = obrot
        elif nazwa == "skewX":
            t = (1, 0, math.tan(math.radians(a[0] if a else 0)), 1, 0, 0)
        elif nazwa == "skewY":
            t = (1, math.tan(math.radians(a[0] if a else 0)), 0, 1, 0, 0)
        else:
            continue
        m = mnoz(m, t)
    return m


def punkty_sciezki(d: str) -> list[tuple[float, float]]:
    """Punkty (z punktami kontrolnymi) ścieżki SVG — do zgrubnego prostokąta otaczającego."""
    tokeny = re.findall(r"[MmLlHhVvCcSsQqTtAaZz]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?", d or "")
    punkty: list[tuple[float, float]] = []
    i = 0
    x = y = 0.0
    sx = sy = 0.0
    komenda = None
    ile = {"m": 2, "l": 2, "h": 1, "v": 1, "c": 6, "s": 4, "q": 4, "t": 2, "a": 7, "z": 0}
    while i < len(tokeny):
        tok = tokeny[i]
        if re.match(r"[A-Za-z]", tok):
            komenda = tok
            i += 1
            if komenda in "Zz":
                x, y = sx, sy
                punkty.append((x, y))
                continue
        if komenda is None:
            i += 1
            continue
        n = ile[komenda.lower()]
        arg = []
        while len(arg) < n and i < len(tokeny) and not re.match(r"[A-Za-z]", tokeny[i]):
            arg.append(float(tokeny[i]))
            i += 1
        if len(arg) < n:
            break
        wzgledna = komenda.islower()
        k = komenda.lower()
        if k == "h":
            x = x + arg[0] if wzgledna else arg[0]
        elif k == "v":
            y = y + arg[0] if wzgledna else arg[0]
        elif k == "a":
            nx = x + arg[5] if wzgledna else arg[5]
            ny = y + arg[6] if wzgledna else arg[6]
            rx, ry = abs(arg[0]), abs(arg[1])
            sxm, sym = (x + nx) / 2, (y + ny) / 2
            punkty.extend([(sxm - rx, sym - ry), (sxm + rx, sym + ry)])
            x, y = nx, ny
        else:
            pary = [(arg[j], arg[j + 1]) for j in range(0, n, 2)]
            for px, py in pary:
                punkty.append((x + px, y + py) if wzgledna else (px, py))
            ox, oy = pary[-1]
            x, y = (x + ox, y + oy) if wzgledna else (ox, oy)
        punkty.append((x, y))
        if k == "m":
            sx, sy = x, y
            komenda = "l" if wzgledna else "L"
    return punkty


def punkty_listy(tekst: str | None) -> list[tuple[float, float]]:
    liczby = [float(v) for v in re.findall(r"-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?", tekst or "")]
    return [(liczby[i], liczby[i + 1]) for i in range(0, len(liczby) - 1, 2)]


def prostokat_punktow(punkty, m):
    if not punkty:
        return None
    pts = [(m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]) for px, py in punkty]
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return (min(xs), min(ys), max(xs), max(ys))


def polacz(a, b):
    if a is None:
        return b
    if b is None:
        return a
    return (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))


def rozmiar_czcionki(el, odziedziczony: float) -> float:
    styl = styl_na_slownik(el.get("style"))
    if "font-size" in styl:
        return liczba(styl["font-size"], odziedziczony)
    if el.get("font-size"):
        return liczba(el.get("font-size"), odziedziczony)
    return odziedziczony


def prostokat_otaczajacy(el, m=JEDNOSTKOWA, czcionka=16.0):
    """Zgrubny prostokąt otaczający (x1, y1, x2, y2) w układzie rysunku albo None."""
    tag = lokalna(el.tag)
    if tag in ("defs", "style", "title", "desc", "metadata", "clipPath", "mask", "pattern", "marker", "symbol"):
        return None
    m = mnoz(m, parsuj_transform(el.get("transform")))
    czcionka = rozmiar_czcionki(el, czcionka)
    if tag in ("g", "a", "svg", "switch"):
        wynik = None
        for dziecko in el:
            wynik = polacz(wynik, prostokat_otaczajacy(dziecko, m, czcionka))
        return wynik
    if tag in ("rect", "image"):
        x, y = liczba(el.get("x")), liczba(el.get("y"))
        w, h = liczba(el.get("width")), liczba(el.get("height"))
        return prostokat_punktow([(x, y), (x + w, y), (x, y + h), (x + w, y + h)], m)
    if tag == "circle":
        cx, cy, r = liczba(el.get("cx")), liczba(el.get("cy")), liczba(el.get("r"))
        return prostokat_punktow([(cx - r, cy - r), (cx + r, cy + r), (cx - r, cy + r), (cx + r, cy - r)], m)
    if tag == "ellipse":
        cx, cy = liczba(el.get("cx")), liczba(el.get("cy"))
        rx, ry = liczba(el.get("rx")), liczba(el.get("ry"))
        return prostokat_punktow([(cx - rx, cy - ry), (cx + rx, cy + ry), (cx - rx, cy + ry), (cx + rx, cy - ry)], m)
    if tag == "line":
        return prostokat_punktow(
            [(liczba(el.get("x1")), liczba(el.get("y1"))), (liczba(el.get("x2")), liczba(el.get("y2")))], m
        )
    if tag in ("polyline", "polygon"):
        return prostokat_punktow(punkty_listy(el.get("points")), m)
    if tag == "path":
        return prostokat_punktow(punkty_sciezki(el.get("d")), m)
    if tag == "text":
        x, y = liczba(el.get("x")), liczba(el.get("y"))
        tekst = "".join(el.itertext())
        szer = len(tekst) * czcionka * 0.55 + liczba(el.get("letter-spacing")) * len(tekst)
        kotwica = el.get("text-anchor") or styl_na_slownik(el.get("style")).get("text-anchor", "start")
        if kotwica == "middle":
            x1 = x - szer / 2
        elif kotwica == "end":
            x1 = x - szer
        else:
            x1 = x
        return prostokat_punktow([(x1, y - czcionka), (x1 + szer, y - czcionka), (x1, y + czcionka * 0.3), (x1 + szer, y + czcionka * 0.3)], m)
    return None


def przecina(a, b) -> bool:
    return a is not None and b is not None and a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]


# ---------------------------------------------------------------------------
# Etapy przetwarzania
# ---------------------------------------------------------------------------
def wczytaj_svg(sciezka: Path):
    # Domyślny parser ElementTree pomija komentarze i instrukcje przetwarzania —
    # komentarze w rysunku MG mogą zawierać notatki, więc to pożądane.
    try:
        return ET.parse(sciezka).getroot()
    except ET.ParseError as blad:
        raise BladPrzygotowania(f"Nie da się odczytać pliku {sciezka}: {blad}") from blad


def usun_tylko_mg(korzen) -> int:
    usuniete = 0
    for rodzic in list(korzen.iter()):
        for dziecko in list(rodzic):
            if "tylko-mg" in klasy(dziecko):
                rodzic.remove(dziecko)
                usuniete += 1
    return usuniete


WZOR_MG = re.compile(r"(\bdla\s+MG\b|\(MG\)|\bMG\s*:|\bspoiler)", re.IGNORECASE)


def kontrola_bezpieczenstwa(korzen) -> list[str]:
    """Szuka śladów materiału MG. Zwraca opisy problemów BEZ treści elementów."""
    problemy = []
    for nr, el in enumerate(korzen.iter()):
        tag = lokalna(el.tag)
        if not tag:
            continue
        teksty = [el.text or "", el.tail or ""] + [v for k, v in el.attrib.items() if k not in ("d", "points", "transform") and not v.startswith("data:image/")]
        if any(WZOR_MG.search(t) for t in teksty):
            problemy.append(f"element nr {nr} <{tag}>: dopisek wskazujący na materiał MG")
        if any("mg" == k.lower() or k.lower().endswith("-mg") or k.lower().startswith("mg-") for k in klasy(el)):
            problemy.append(f"element nr {nr} <{tag}>: klasa sugerująca materiał MG")
        kreska = wlasciwosc(el, "stroke-dasharray")
        kolor = parsuj_kolor(wlasciwosc(el, "stroke"))
        if kreska and kreska.strip() not in ("none", "0") and kolor and czy_czerwony(kolor):
            problemy.append(f"element nr {nr} <{tag}>: czerwona linia przerywana (w legendzie MG oznacza wiedzę ukrytą)")
    return problemy


WZOR_ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def odczytaj_elementy(korzen) -> dict[str, dict]:
    """Elementy klikalne: id → {tytul, prostokat, czesci (liczba grup data-nalezy-do)}."""
    elementy: dict[str, dict] = {}
    for el in korzen.iter():
        ident = el.get("data-element")
        if ident is None:
            continue
        if not WZOR_ID.fullmatch(ident):
            raise BladPrzygotowania(
                f"Nieprawidłowy identyfikator data-element=\"{ident}\" — dozwolone: małe litery bez polskich znaków, cyfry i myślniki."
            )
        if ident in elementy:
            raise BladPrzygotowania(f"Identyfikator „{ident}” występuje na rysunku więcej niż raz.")
        tytul_el = next((d for d in el if lokalna(d.tag) == "title"), None)
        elementy[ident] = {
            "tytul": "".join(tytul_el.itertext()).strip() if tytul_el is not None else "",
            "prostokat": prostokat_otaczajacy(el),
            "czesci": 0,
        }
    return elementy


def sprawdz_czesci(korzen, elementy: dict[str, dict], id_mapy: str) -> None:
    """Grupy <g data-nalezy-do="id"> — grafika miejsca leżąca poza jego grupą (aplikacja
    zasłania i odkrywa ją razem z miejscem). Muszą wskazywać miejsce z tej samej mapy
    i nie mogą leżeć w grupie miejsca ani zawierać miejsc."""
    for el in korzen.iter():
        if el.get("data-element") is None:
            continue
        for d in el.iter():
            if d is not el and d.get("data-nalezy-do") is not None:
                raise BladPrzygotowania(
                    f"Mapa „{id_mapy}”: grupa data-nalezy-do=\"{d.get('data-nalezy-do')}\" leży wewnątrz miejsca "
                    f"„{el.get('data-element')}” — grafika w grupie miejsca i tak jest zasłaniana razem z nim; usuń atrybut."
                )
    for el in korzen.iter():
        ident = el.get("data-nalezy-do")
        if ident is None:
            continue
        if lokalna(el.tag) != "g":
            raise BladPrzygotowania(f"Mapa „{id_mapy}”: atrybut data-nalezy-do=\"{ident}\" stawiamy tylko na <g>, nie na <{lokalna(el.tag)}>.")
        if not WZOR_ID.fullmatch(ident):
            raise BladPrzygotowania(
                f"Nieprawidłowy identyfikator data-nalezy-do=\"{ident}\" — dozwolone: małe litery bez polskich znaków, cyfry i myślniki."
            )
        if any(d.get("data-element") is not None for d in el.iter()):
            raise BladPrzygotowania(f"Mapa „{id_mapy}”: grupa data-nalezy-do=\"{ident}\" zawiera miejsce data-element — tak nie wolno.")
        if ident not in elementy:
            raise BladPrzygotowania(
                f"Mapa „{id_mapy}”: grupa data-nalezy-do=\"{ident}\" wskazuje miejsce, którego nie ma na tej mapie "
                "(literówka albo grupa w innym panelu niż miejsce)."
            )
        elementy[ident]["czesci"] += 1


def wytnij_obszar(korzen, obszar):
    """Kopia rysunku tylko z tymi elementami najwyższego poziomu, które przecinają obszar."""
    x, y, w, h = obszar
    ramka = (x, y, x + w, y + h)
    kopia = copy.deepcopy(korzen)
    for dziecko in list(kopia):
        tag = lokalna(dziecko.tag)
        if tag in ("defs", "style"):
            continue
        if tag in ("title", "desc", "metadata"):
            kopia.remove(dziecko)
            continue
        if not przecina(prostokat_otaczajacy(dziecko), ramka):
            kopia.remove(dziecko)
    return kopia


def usun_znaczniki(korzen, nazwy) -> int:
    """Usuwa z całego drzewa (na każdej głębokości) elementy o podanych nazwach,
    bez względu na przestrzeń nazw (np. <style> z XHTML też). Zwraca ich liczbę."""
    usuniete = 0
    for rodzic in list(korzen.iter()):
        for dziecko in list(rodzic):
            if lokalna(dziecko.tag) in nazwy:
                rodzic.remove(dziecko)
                usuniete += 1
    return usuniete


def odwolania(el) -> set[str]:
    wynik = set()
    for k, v in el.attrib.items():
        wynik.update(re.findall(r"url\(\s*#([^)\s]+)\s*\)", v))
        if lokalna(k) == "href" and v.startswith("#"):
            wynik.add(v[1:])
    return wynik


def usun_nieuzywane_definicje(korzen) -> None:
    """Usuwa gradienty, wzory i znaczniki, do których nic się nie odwołuje."""
    while True:
        definicje = {}
        for defs in korzen.iter(f"{{{SVG_NS}}}defs"):
            for d in defs:
                if d.get("id"):
                    definicje[d.get("id")] = (defs, d)
        uzywane = set()
        for el in korzen.iter():
            uzywane |= odwolania(el)
        nieuzywane = [i for i in definicje if i not in uzywane]
        if not nieuzywane:
            return
        for i in nieuzywane:
            rodzic, d = definicje[i]
            rodzic.remove(d)


def dodaj_przedrostek_id(korzen, przedrostek: str) -> None:
    mapa = {}
    for el in korzen.iter():
        if el.get("id"):
            nowe = f"{przedrostek}-{el.get('id')}"
            mapa[el.get("id")] = nowe
            el.set("id", nowe)
    if not mapa:
        return
    for el in korzen.iter():
        for k, v in list(el.attrib.items()):
            if "url(" in v:
                el.set(k, re.sub(r"url\(\s*#([^)\s]+)\s*\)", lambda m: f"url(#{mapa.get(m.group(1), m.group(1))})", v))
            elif lokalna(k) == "href" and v.startswith("#") and v[1:] in mapa:
                el.set(k, "#" + mapa[v[1:]])


# ---------------------------------------------------------------------------
# Obrazy (mapy hybrydowe) i strefy klikalne
# ---------------------------------------------------------------------------
# Te same dwie granice (bajty, piksele) sprawdza aplikacja/js/mapa.js — pilnuje tego test.
# 16 777 216 pikseli = 4096 × 4096; po odczytaniu to ok. 67 MB pamięci telefonu.
LIMITY_OBRAZOW = {"bok": 8192, "piksele": 4096 * 4096, "bajty": 5 * 2**20, "suma_bajtow": 8 * 2**20, "suma_pikseli": 20_000_000, "liczba": 32}
# Formaty z tabeli w Template/Specyfikacja_rysunku_mapy.md, rozdział 18 (pilnuje tego test).
FORMATY_OBRAZOW = ("JPG", "PNG")
BOK_MAPY_Z_OBRAZEM = (800, 2000)  # jednostki mapy; zalecane 1000–1600
MIN_PIKSELI_NA_JEDNOSTKE = 1.3  # mniej = mapa nieostra po przybliżeniu (tylko uwaga)
TOLERANCJA_KADRU = 1.0  # jednostki — o tyle obrazek może wystawać poza mapę
PLIK_OBRAZU = re.compile(r"[A-Za-z0-9_-]+\.(?:png|jpg|jpeg)", re.IGNORECASE)
DANE_OBRAZU = re.compile(r"data:image/(png|jpeg|jpg);base64,", re.IGNORECASE)
PNG_ZOSTAJE = {b"IHDR", b"PLTE", b"tRNS", b"IDAT", b"IEND", b"gAMA", b"cHRM", b"sRGB", b"iCCP"}


def czysc_png(d: bytes):
    """Sprawdza budowę PNG i zwraca (dane bez metadanych i bez „ogona” po IEND, szerokość, wysokość)."""
    if d[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("to nie jest plik PNG")
    poz, wynik, wymiary, sa_piksele = 8, [d[:8]], None, False
    while poz + 12 <= len(d):
        dl, typ = struct.unpack(">I4s", d[poz : poz + 8])
        koniec = poz + 12 + dl
        if koniec > len(d) or zlib.crc32(d[poz + 4 : koniec - 4]) != struct.unpack(">I", d[koniec - 4 : koniec])[0]:
            raise ValueError("plik jest uszkodzony albo ucięty")
        if wymiary is None and typ != b"IHDR":
            raise ValueError("plik jest uszkodzony (brak nagłówka)")
        if typ == b"IHDR":
            wymiary = struct.unpack(">II", d[poz + 8 : poz + 16])
        if typ in (b"acTL", b"fcTL", b"fdAT"):
            raise ValueError("obraz jest animowany")
        sa_piksele = sa_piksele or typ == b"IDAT"
        if typ in PNG_ZOSTAJE:
            wynik.append(d[poz:koniec])
        if typ == b"IEND" and sa_piksele:
            return b"".join(wynik), *wymiary
        poz = koniec
    raise ValueError("plik jest uszkodzony albo ucięty")


def obrot_exif(seg: bytes) -> int:
    """Pole „orientacja” z EXIF (1 = bez obrotu)."""
    if seg[:6] != b"Exif\0\0" or len(seg) < 14:
        return 1
    t = seg[6:]
    k = "<" if t[:2] == b"II" else ">"
    try:
        ifd = struct.unpack(k + "I", t[4:8])[0]
        for i in range(struct.unpack(k + "H", t[ifd : ifd + 2])[0]):
            wpis = t[ifd + 2 + 12 * i : ifd + 14 + 12 * i]
            if struct.unpack(k + "H", wpis[:2])[0] == 0x0112:
                return struct.unpack(k + "H", wpis[8:10])[0]
    except struct.error:
        pass
    return 1


def czysc_jpeg(d: bytes):
    """Jak czysc_png: usuwa EXIF (także położenie GPS), XMP, IPTC, komentarze i dane po końcu obrazu."""
    if d[:2] != b"\xff\xd8":
        raise ValueError("to nie jest plik JPEG")
    poz, wynik, wymiary = 2, [d[:2]], None
    while poz + 2 <= len(d):
        if d[poz] != 0xFF:
            raise ValueError("plik jest uszkodzony")
        z = d[poz + 1]
        if z == 0xFF:
            poz += 1
            continue
        if z == 0xD9:
            break
        dl = struct.unpack(">H", d[poz + 2 : poz + 4])[0]
        koniec = poz + 2 + dl
        if dl < 2 or koniec > len(d):
            raise ValueError("plik jest uszkodzony albo ucięty")
        seg = d[poz + 4 : koniec]
        if z in (0xC0, 0xC1, 0xC2):
            wys, szer, skladowe = struct.unpack(">HHB", seg[1:6])
            if skladowe not in (1, 3):
                raise ValueError("obraz ma kolory do druku (CMYK) — zapisz go jako zwykły RGB")
            wymiary = (szer, wys)
        elif 0xC3 <= z <= 0xCF and z not in (0xC4, 0xC8, 0xCC):
            raise ValueError("nieobsługiwana odmiana JPEG — zapisz obraz ponownie w zwykłym programie")
        if z == 0xE1 and obrot_exif(seg) not in (0, 1):
            raise ValueError("zdjęcie jest obrócone tylko „na papierze” (znacznik aparatu) — zapisz je ponownie po obróceniu")
        zostaje = not (0xE0 <= z <= 0xEF or z == 0xFE) or z == 0xEE or (z == 0xE2 and seg[:12] == b"ICC_PROFILE\0")
        if z == 0xE0:
            # Nagłówek JFIF bez miniaturki (mogłaby pokazywać obrazek sprzed poprawek); inne APP0 to same miniaturki.
            if seg[:5] == b"JFIF\0" and len(seg) >= 14:
                wynik.append(b"\xff\xe0\x00\x10" + seg[:12] + b"\0\0")
        elif zostaje:
            wynik.append(d[poz:koniec])
        poz = koniec
        if z == 0xDA:  # dane pikseli — do następnego prawdziwego znacznika
            start = poz
            while True:
                poz = d.find(b"\xff", poz)
                if poz < 0 or poz + 1 >= len(d):
                    raise ValueError("plik jest uszkodzony albo ucięty")
                if d[poz + 1] == 0 or 0xD0 <= d[poz + 1] <= 0xD7:
                    poz += 2
                    continue
                break
            wynik.append(d[start:poz])
    else:
        raise ValueError("plik jest uszkodzony albo ucięty")
    if wymiary is None or 0 in wymiary:
        raise ValueError("plik jest uszkodzony (brak wymiarów)")
    return b"".join(wynik) + b"\xff\xd9", *wymiary


LICZBA_SVG = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?(?:px)?")


def liczba_scisla(el, nazwa: str, domyslna: float | None = None) -> float:
    """Jak liczba(), ale zły zapis („nan”, „50%”, „3cm”) to błąd, a nie ciche zero."""
    tekst = el.get(nazwa)
    if tekst is None:
        if domyslna is None:
            raise ValueError(f"brak atrybutu {nazwa}")
        return domyslna
    if not LICZBA_SVG.fullmatch(tekst.strip()):
        raise ValueError(f"atrybut {nazwa} nie jest zwykłą liczbą")
    return float(tekst.strip().removesuffix("px"))


def ukrycie(el) -> str | None:
    """Czym element jest ukryty albo przycięty (nazwa właściwości) — razem z nim obrazek w środku."""
    for nazwa in ("display", "visibility", "clip-path", "mask"):
        wartosc = (wlasciwosc(el, nazwa) or "").strip().lower()
        if nazwa in ("clip-path", "mask"):
            schowany = wartosc not in ("", "none")
        else:
            schowany = wartosc in ("none", "hidden", "collapse")
        if schowany:
            return nazwa
    return None


def przygotuj_obrazy(korzen, obszar, folder: Path, id_mapy: str) -> list[str]:
    """Każdy <image>: sprawdza, czyści metadane i osadza w mapie. Zwraca linie raportu (bez danych obrazu)."""
    x0, y0, szer_mapy, wys_mapy = obszar
    raport, suma_b, suma_p = [], 0, 0
    obrazy = []

    def zbierz(el, m, ukryty):
        ukryty = ukryty or ukrycie(el)
        m = mnoz(m, parsuj_transform(el.get("transform")))
        if lokalna(el.tag) == "image":
            obrazy.append((el, m, ukryty))
        for d in el:
            zbierz(d, m, ukryty)

    zbierz(korzen, JEDNOSTKOWA, None)
    if len(obrazy) > LIMITY_OBRAZOW["liczba"]:
        raise BladPrzygotowania(f"Mapa „{id_mapy}”: za dużo obrazków ({len(obrazy)}, najwyżej {LIMITY_OBRAZOW['liczba']}).")
    for nr, (el, m, ukryty) in enumerate(obrazy, 1):
        nazwa = f"obrazek nr {nr}"

        def blad(tekst):
            return BladPrzygotowania(f"Mapa „{id_mapy}”, {nazwa}: {tekst}.")

        if ukryty:
            raise blad(
                f"jest ukryty albo przycięty w programie graficznym ({ukryty}), a do publicznego pliku trafiłby cały — "
                "usuń go z rysunku albo przytnij sam obrazek"
            )
        adresy = {el.attrib.pop(k).strip() for k in list(el.attrib) if lokalna(k) == "href"}
        if len(adresy) != 1:
            raise blad("brak adresu (href) albo dwa różne adresy")
        adres = adresy.pop()
        osadzony = DANE_OBRAZU.match(adres)
        if osadzony:
            try:
                dane = base64.b64decode("".join(adres[osadzony.end() :].split()), validate=True)
            except (binascii.Error, ValueError):
                raise blad("uszkodzone dane osadzonego obrazka (Base64)") from None
        elif PLIK_OBRAZU.fullmatch(adres):
            nazwa = f"obrazek nr {nr} ({adres})"
            plik = folder / adres
            if not plik.is_file():
                raise blad("nie ma takiego pliku obok rysunku")
            dane = plik.read_bytes()
        else:
            raise blad(
                f"obsługiwane są {' i '.join(FORMATY_OBRAZOW)}: sama nazwa pliku leżącego obok rysunku (litery bez polskich "
                "znaków, cyfry, „_” i „-”) albo obrazek osadzony; adresy internetowe, foldery i inne formaty są zabronione "
                "(WebP, AVIF, GIF i BMP zamienia na JPG narzedzia/przygotuj_obraz.cjs)"
            )
        try:
            png = dane[:4] == b"\x89PNG"
            czyste, szer, wys = (czysc_png if png else czysc_jpeg)(dane)
        except struct.error:
            raise blad("plik jest uszkodzony albo ucięty") from None
        except ValueError as e:
            raise blad(f"{e} (pomoże narzedzia/przygotuj_obraz.cjs)") from None
        for przekroczony, opis in (
            (max(szer, wys) > LIMITY_OBRAZOW["bok"], f"dłuższy bok najwyżej {LIMITY_OBRAZOW['bok']} px"),
            (szer * wys > LIMITY_OBRAZOW["piksele"], f"najwyżej {LIMITY_OBRAZOW['piksele'] / 10**6:.1f} mln pikseli"),
            (len(czyste) > LIMITY_OBRAZOW["bajty"], f"najwyżej {LIMITY_OBRAZOW['bajty'] // 2**20} MB"),
        ):
            if przekroczony:
                raise blad(f"za duży: {szer}×{wys} px, {len(czyste) / 2**20:.1f} MB ({opis}) — zmniejsz go: narzedzia/przygotuj_obraz.cjs")
        suma_b, suma_p = suma_b + len(czyste), suma_p + szer * wys
        x, y, w, h = polozenie_obrazka(el)
        # Wielkość na mapie razem z przekształceniami warstw (Inkscape dodaje je stale).
        na_mapie = (w * math.hypot(m[0], m[1]), h * math.hypot(m[2], m[3]))
        if min(na_mapie) <= 0:
            raise blad("jest ściśnięty do zera przez przekształcenie (transform)")
        if abs((na_mapie[0] / na_mapie[1]) / (szer / wys) - 1) > 0.01:
            raise blad(f"rozciągnięty — plik ma {szer}×{wys} px, a na mapie zajmuje {na_mapie[0]:.0f}×{na_mapie[1]:.0f}")
        p = prostokat_punktow([(x, y), (x + w, y), (x, y + h), (x + w, y + h)], m)
        t = TOLERANCJA_KADRU
        if p[0] < x0 - t or p[1] < y0 - t or p[2] > x0 + szer_mapy + t or p[3] > y0 + wys_mapy + t:
            raise blad("wystaje poza mapę — to, co za krawędzią, i tak trafiłoby do publicznego pliku; przytnij sam obrazek")
        przezroczystosc = wlasciwosc(el, "opacity")
        if przezroczystosc is not None:
            el.set("opacity", przezroczystosc)
        for k in list(el.attrib):
            if k not in ("x", "y", "width", "height", "transform", "opacity", "class"):
                del el.attrib[k]
        el.set("preserveAspectRatio", "none")
        el.set("href", f"data:image/{'png' if png else 'jpeg'};base64,{base64.b64encode(czyste).decode()}")
        gestosc = szer / na_mapie[0]
        raport.append(
            f"  {nazwa}: {'PNG' if png else 'JPG'} {szer}×{wys} px, {len(czyste) / 1024:.0f} KB, "
            f"usunięto {len(dane) - len(czyste)} B metadanych, {gestosc:.1f} px obrazka na jednostkę mapy"
        )
        if gestosc < MIN_PIKSELI_NA_JEDNOSTKE:
            raport.append(f"  UWAGA: {nazwa} ma mało pikseli — po przybliżeniu będzie nieostry.")
    if suma_b > LIMITY_OBRAZOW["suma_bajtow"] or suma_p > LIMITY_OBRAZOW["suma_pikseli"]:
        raise BladPrzygotowania(
            f"Mapa „{id_mapy}”: obrazki są razem za duże ({suma_b / 2**20:.1f} MB, {suma_p / 10**6:.0f} mln pikseli; najwyżej "
            f"{LIMITY_OBRAZOW['suma_bajtow'] // 2**20} MB i {LIMITY_OBRAZOW['suma_pikseli'] // 10**6} mln) — zmniejsz je: narzedzia/przygotuj_obraz.cjs."
        )
    if obrazy:
        od, do = BOK_MAPY_Z_OBRAZEM
        if not od <= max(szer_mapy, wys_mapy) <= do:
            raise BladPrzygotowania(
                f"Mapa „{id_mapy}”: dłuższy bok mapy z obrazkiem ma mieć 1000–1600 jednostek (jest {max(szer_mapy, wys_mapy):g}). "
                "Zmień viewBox rysunku i obszar w manifeście — liczba pikseli obrazka nie ma tu znaczenia."
            )
        raport.append("  Skrypt nie widzi, co jest na obrazku — obejrzyj go w pełnej wielkości przed publikacją.")
    return raport


def polozenie_obrazka(el) -> tuple[float, float, float, float]:
    x, y = liczba_scisla(el, "x", 0.0), liczba_scisla(el, "y", 0.0)
    w, h = liczba_scisla(el, "width"), liczba_scisla(el, "height")
    if w <= 0 or h <= 0:
        raise ValueError("szerokość i wysokość muszą być większe od zera")
    return x, y, w, h


GEOMETRIA_STREF = {"rect": ("x", "y", "width", "height", "rx", "ry"), "circle": ("cx", "cy", "r"), "ellipse": ("cx", "cy", "rx", "ry"), "polygon": ("points",), "path": ("d",)}
WYMAGANE_W_STREFIE = {"rect": ("width", "height"), "circle": ("r",), "ellipse": ("rx", "ry"), "polygon": ("points",), "path": ("d",)}
MIN_BOK_STREFY = 2.0  # jednostki mapy


def sprawdz_ksztalt_strefy(el) -> None:
    """Zły zapis liczb, brak wymiarów albo wielokąt bez pola — ValueError z powodem."""
    tag = lokalna(el.tag)
    for nazwa in WYMAGANE_W_STREFIE[tag]:
        if el.get(nazwa) is None:
            raise ValueError(f"brak atrybutu {nazwa}")
    if tag in ("rect", "circle", "ellipse"):
        for nazwa in GEOMETRIA_STREF[tag]:
            if el.get(nazwa) is not None and liczba_scisla(el, nazwa) < 0 and nazwa not in ("x", "y", "cx", "cy"):
                raise ValueError(f"atrybut {nazwa} jest ujemny")
        return
    zapis = el.get("points" if tag == "polygon" else "d")
    dozwolone = "" if tag == "polygon" else "MmLlHhVvCcSsQqTtAaZz"
    if re.sub(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?|[\s,]" + (f"|[{dozwolone}]" if dozwolone else ""), "", zapis):
        raise ValueError("w zapisie kształtu jest coś innego niż liczby")
    if tag == "path" and not punkty_sciezki(zapis):
        raise ValueError("ścieżka jest pusta")
    if tag == "polygon":
        punkty = punkty_listy(zapis)
        if not punkty:
            raise ValueError("brak punktów")
        pole = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(punkty, punkty[1:] + punkty[:1])) / 2
        if len(set(punkty)) < 3 or abs(pole) < MIN_BOK_STREFY**2 / 2:
            raise ValueError("wielokąt musi mieć co najmniej 3 różne punkty, które nie leżą na jednej linii")


def sprawdz_obrazy_i_strefy(korzen, id_mapy: str) -> None:
    """Zapis obrazków i stref w całym rysunku — PRZED wycięciem mapy. Element z błędnymi wymiarami nie
    ma położenia, więc wycięcie usunęłoby go po cichu i mapa powstałaby bez tła albo bez strefy."""

    def przejdz(el, miejsce, w_definicjach):
        tag = lokalna(el.tag)
        miejsce = el.get("data-element") or miejsce
        w_definicjach = w_definicjach or tag in ("defs", "pattern", "clipPath", "mask", "marker", "symbol")
        try:
            if tag == "image":
                if w_definicjach:
                    raise ValueError("nie może leżeć w <defs>, deseniu, masce ani symbolu")
                polozenie_obrazka(el)
            elif el.get("data-strefa") == "true" and tag in GEOMETRIA_STREF:
                sprawdz_ksztalt_strefy(el)
        except ValueError as e:
            opis = "obrazek" if tag == "image" else f"strefa miejsca „{miejsce}” (<{tag}>)"
            raise BladPrzygotowania(f"Mapa „{id_mapy}”, {opis}: {e}.") from None
        for d in el:
            przejdz(d, miejsce, w_definicjach)

    przejdz(korzen, None, False)


def przygotuj_strefy(korzen, obszar, id_mapy: str) -> dict[str, int]:
    """Strefy kliknięcia (data-strefa="true"): sprawdza położenie i kształt, zostawia samą
    geometrię — przezroczystą, bez koloru pomocniczego. Zwraca liczbę stref każdego miejsca."""
    x, y, w, h = obszar
    licznik: dict[str, int] = {}

    def przejdz(el, m, miejsce):
        m = mnoz(m, parsuj_transform(el.get("transform")))
        miejsce = el.get("data-element") or miejsce
        if el.get("data-strefa") is not None:
            tag = lokalna(el.tag)
            if el.get("data-strefa") != "true" or tag not in GEOMETRIA_STREF:
                raise BladPrzygotowania(
                    f"Mapa „{id_mapy}”: data-strefa=\"true\" wolno stawiać tylko na {', '.join(GEOMETRIA_STREF)} (jest <{tag} data-strefa=\"{el.get('data-strefa')}\">)."
                )
            if not miejsce:
                raise BladPrzygotowania(f"Mapa „{id_mapy}”: strefa <{tag}> leży poza grupą miejsca (<g data-element=\"…\">).")

            def blad(tekst):
                return BladPrzygotowania(f"Mapa „{id_mapy}”, strefa miejsca „{miejsce}” (<{tag}>): {tekst}.")

            kopia = copy.copy(el)
            kopia.attrib = {k: v for k, v in el.attrib.items() if k != "transform"}
            p = prostokat_otaczajacy(kopia, m)
            if p is None or not all(map(math.isfinite, p)) or min(p[2] - p[0], p[3] - p[1]) < MIN_BOK_STREFY:
                raise blad(f"jest pusta albo mniejsza niż {MIN_BOK_STREFY:g} × {MIN_BOK_STREFY:g} jednostki")
            sx, sy = (p[0] + p[2]) / 2, (p[1] + p[3]) / 2
            if not (x <= sx <= x + w and y <= sy <= y + h):
                raise blad("leży poza mapą")
            zostaw = {k: el.get(k) for k in (*GEOMETRIA_STREF[tag], "transform") if el.get(k) is not None}
            el.attrib.clear()
            el.attrib.update({**zostaw, "data-strefa": "true", "fill": "transparent", "stroke": "none"})
            licznik[miejsce] = licznik.get(miejsce, 0) + 1
        for d in el:
            przejdz(d, m, miejsce)

    przejdz(korzen, JEDNOSTKOWA, None)
    return licznik


class Przemalowanie:
    """Dodaje do kształtów klasy Data-Slate (poziomy jasności fosforu) i zbiera użyte poziomy.

    Oryginalne kolory zostają w atrybutach fill/stroke/stop-color — reguły klas
    motywów mają pierwszeństwo, a w trybie oryginalnym (bez reguł) widać kolory rysunku."""

    def __init__(self, bez_motywow: bool = False):
        self.poziomy = {"f": set(), "s": set(), "c": set()}
        self.bez_motywow = bez_motywow  # mapa z obrazem: zawsze kolory rysunku

    def klasa(self, rodzaj: str, udzial: float) -> str:
        if self.bez_motywow:
            return ""
        poziom = max(0, min(100, int(round(udzial * 100))))
        self.poziomy[rodzaj].add(poziom)
        return f"ds-{rodzaj}{poziom}"

    def przemaluj(self, el, wypelnienie=None, kontur=None, w_teksturze=False, czcionka=16.0):
        tag = lokalna(el.tag)
        if not tag:
            return
        usun_wlasciwosc(el, "font-family")
        czcionka = rozmiar_czcionki(el, czcionka)
        if tag == "image" or el.get("data-strefa"):
            return  # obrazek nie ma kolorów do zmiany, a strefa zawsze zostaje przezroczysta
        if tag == "pattern":
            w_teksturze = True

        wlasne_w = wlasciwosc(el, "fill")
        wlasne_k = wlasciwosc(el, "stroke")
        if wlasne_w is not None:
            wypelnienie = wlasne_w
        if wlasne_k is not None:
            kontur = wlasne_k

        if tag == "stop":
            kolor = parsuj_kolor(wlasciwosc(el, "stop-color"))
            do_atrybutu(el, "stop-color")
            if kolor is not None:
                dodaj_klase(el, self.klasa("c", intensywnosc(kolor) * WYPELNIENIE_MAX_DUZE * (TEKSTURA if w_teksturze else 1)))
            return

        if tag in ZNACZNIKI_GRAFIKI:
            mnoznik = TEKSTURA if w_teksturze else 1.0
            # Wypełnienie: domyślnie czarne (jak w SVG), chyba że ustawiono inaczej.
            efektywne_w = wypelnienie if wypelnienie is not None else "black"
            kolor_w = parsuj_kolor(efektywne_w)
            if kolor_w is not None:
                if tag == "text":
                    skala = 1.0
                else:
                    p = prostokat_otaczajacy(el)
                    pole = (p[2] - p[0]) * (p[3] - p[1]) if p else None
                    skala = skala_wypelnienia(pole)
                do_atrybutu(el, "fill")
                dodaj_klase(el, self.klasa("f", intensywnosc(kolor_w) * skala * mnoznik))
            elif wlasne_w is None and wypelnienie is not None:
                # wartość „none” albo url(...) odziedziczona — przepisz jawnie
                el.set("fill", wypelnienie)
            kolor_k = parsuj_kolor(kontur)
            if kolor_k is not None:
                do_atrybutu(el, "stroke")
                dodaj_klase(el, self.klasa("s", intensywnosc(kolor_k) * mnoznik))
            elif wlasne_k is None and kontur is not None:
                el.set("stroke", kontur)
            # <tspan> i <textPath> dziedziczą po <text>; własne kolory też przemalowujemy.
            for potomek in el.iter():
                if potomek is el:
                    continue
                usun_wlasciwosc(potomek, "font-family")
                kolor = parsuj_kolor(wlasciwosc(potomek, "fill"))
                if kolor is not None:
                    do_atrybutu(potomek, "fill")
                    dodaj_klase(potomek, self.klasa("f", intensywnosc(kolor) * mnoznik))
                kolor = parsuj_kolor(wlasciwosc(potomek, "stroke"))
                if kolor is not None:
                    do_atrybutu(potomek, "stroke")
                    dodaj_klase(potomek, self.klasa("s", intensywnosc(kolor) * mnoznik))
            return

        # Grupy i pojemniki: kolory przekazujemy dzieciom (one dostają klasy motywów);
        # sama grupa zachowuje oryginalny kolor dla trybu oryginalnego.
        if parsuj_kolor(wlasne_w) is not None:
            do_atrybutu(el, "fill")
        if parsuj_kolor(wlasne_k) is not None:
            do_atrybutu(el, "stroke")
        for dziecko in el:
            self.przemaluj(dziecko, wypelnienie, kontur, w_teksturze, czcionka)

    def arkusz(self, id_mapy: str, obwodka: str = OBWODKA_DOMYSLNA) -> str:
        """Arkusz stylów osadzany w pliku mapy. Działa też przy otwarciu pliku wprost
        (wtedy motyw domyślny).

        Motyw domyślny działa wszędzie poza elementem z klasą „motyw-oryginalny”;
        pozostałe motywy — wewnątrz elementu z klasą „motyw-{nazwa}” (aplikacja
        ustawia ją na <body>). Reguły motywów są zapisane po regułach domyślnych
        i mają tę samą szczegółowość, więc wygrywają z nimi. W trybie oryginalnym
        nie działa żadna reguła ds-…, więc widać kolory z atrybutów rysunku."""
        zakres = f'svg.mapa-slate[data-mapa="{id_mapy}"]'
        linie = [f'{zakres}{{font-family:"Ubuntu Mono","DejaVu Sans Mono",Consolas,monospace}}']
        if self.bez_motywow:
            linie.append(f"{zakres} .h{{paint-order:stroke;stroke:{obwodka};stroke-width:3px;stroke-linejoin:round}}")
            return "\n".join(linie)
        kolejnosc = [MOTYW_DOMYSLNY] + [n for n in MOTYWY if n != MOTYW_DOMYSLNY]
        for nazwa in kolejnosc:
            motyw = MOTYWY[nazwa]
            if nazwa == MOTYW_DOMYSLNY:
                przed = f"{zakres}:not(.motyw-{MOTYW_ORYGINALNY} *)"
            else:
                przed = f".motyw-{nazwa} {zakres}"
            linie.append(f"{przed}{{background:{motyw['tlo']}}}")
            linie.append(
                f"{przed} .h{{paint-order:stroke;stroke:{motyw['tlo']};stroke-width:3px;stroke-linejoin:round}}"
            )
            for rodzaj, wlasc in (("f", "fill"), ("s", "stroke"), ("c", "stop-color")):
                for poziom in sorted(self.poziomy[rodzaj]):
                    kolor = mieszaj(motyw["tlo"], motyw["fosfor"], poziom / 100)
                    linie.append(f"{przed} .ds-{rodzaj}{poziom}{{{wlasc}:{kolor}}}")
        linie.append(
            f".motyw-{MOTYW_ORYGINALNY} {zakres} .h{{paint-order:stroke;stroke:{obwodka};stroke-width:3px;stroke-linejoin:round}}"
        )
        return "\n".join(linie)


def kolor_obwodki(korzen) -> str:
    """Kolor obwódki napisów „h” (stroke z reguły .h w <style> rysunku) dla trybu
    oryginalnego. Zwraca tylko poprawny kolor #rrggbb — nic innego z arkusza
    rysunku nie trafia do mapy."""
    for el in korzen.iter():
        if lokalna(el.tag) != "style":
            continue
        for selektory, deklaracje in re.findall(r"([^{}]+)\{([^{}]*)\}", el.text or ""):
            if not any(re.search(r"\.h(?![\w-])", s) for s in selektory.split(",")):
                continue
            m = re.search(r"(?<![\w-])stroke\s*:\s*([^;]+)", deklaracje)
            rgb = parsuj_kolor(m.group(1)) if m else None
            if rgb is not None:
                return "#" + "".join(f"{c:02x}" for c in rgb)
    return OBWODKA_DOMYSLNA


def przygotuj_mape(korzen_mg, mapa: dict, wersja: str, folder: Path) -> tuple[ET.Element, dict]:
    obszar = [float(v) for v in str(mapa["zrodlo"]["obszar"]).replace(",", " ").split()]
    if len(obszar) != 4 or obszar[2] <= 0 or obszar[3] <= 0:
        raise BladPrzygotowania(f"Mapa „{mapa['id']}”: obszar musi mieć postać \"x y szerokość wysokość\".")
    sprawdz_obrazy_i_strefy(korzen_mg, mapa["id"])
    svg = wytnij_obszar(korzen_mg, obszar)

    # Kontrola przed przemalowaniem — sprawdza oryginalne kolory i podpisy.
    problemy = kontrola_bezpieczenstwa(svg)
    if problemy:
        raise BladPrzygotowania(
            f"Mapa „{mapa['id']}”: po usunięciu grup tylko-mg zostały podejrzane elementy:\n  - "
            + "\n  - ".join(problemy)
            + "\nPopraw rysunek (owiń je w <g class=\"tylko-mg\">) i uruchom skrypt ponownie."
        )
    # Dopiero po kontroli materiału MG: czyszczenie stref usuwa ich kolory, więc czerwona
    # linia przerywana oznaczona jako strefa przeszłaby niezauważona.
    strefy = przygotuj_strefy(svg, obszar, mapa["id"])
    for linia in przygotuj_obrazy(svg, obszar, folder, mapa["id"]):
        print(linia)
    elementy = odczytaj_elementy(svg)
    sprawdz_czesci(svg, elementy, mapa["id"])
    if strefy:
        print("  strefy kliknięcia: " + ", ".join(f"{m} ({n})" if n > 1 else m for m, n in sorted(strefy.items())))
    obwodka = kolor_obwodki(svg)

    # Tytuły elementów usuwamy: podpowiedź przeglądarki przy najechaniu
    # wyróżniałaby elementy, których gracze jeszcze nie odkryli.
    # Arkusze stylów rysunku usuwamy wszystkie, w dowolnym miejscu (także schowane
    # w grupie, deseniu czy napisie): w aplikacji mapa staje się częścią strony, więc
    # arkusz z rysunku działałby na całą stronę (mógłby ją np. ukryć). Z arkusza
    # rysunku bierzemy tylko kolor obwódki napisów „h” (kolor_obwodki, wyżej).
    usun_znaczniki(svg, ("title", "desc", "metadata", "style"))

    usun_nieuzywane_definicje(svg)
    z_obrazem = any(lokalna(e.tag) == "image" for e in svg.iter())
    malarz = Przemalowanie(bez_motywow=z_obrazem)
    for dziecko in list(svg):
        malarz.przemaluj(dziecko)
    dodaj_przedrostek_id(svg, mapa["id"])

    # Przycięcie do kadru mapy.
    x, y, w, h = obszar
    tresc = [d for d in list(svg) if lokalna(d.tag) != "defs"]
    defs = next((d for d in svg if lokalna(d.tag) == "defs"), None)
    if defs is None:
        defs = ET.Element(f"{{{SVG_NS}}}defs")
        svg.insert(0, defs)
    kadr = ET.SubElement(defs, f"{{{SVG_NS}}}clipPath", {"id": f"{mapa['id']}-kadr"})
    ET.SubElement(kadr, f"{{{SVG_NS}}}rect", {"x": f"{x:g}", "y": f"{y:g}", "width": f"{w:g}", "height": f"{h:g}", "rx": "8"})
    warstwa = ET.Element(f"{{{SVG_NS}}}g", {"class": "ds-rysunek", "clip-path": f"url(#{mapa['id']}-kadr)"})
    for d in tresc:
        svg.remove(d)
        warstwa.append(d)
    svg.append(warstwa)

    styl = ET.Element(f"{{{SVG_NS}}}style")
    styl.text = "\n" + malarz.arkusz(mapa["id"], obwodka) + "\n"
    defs.insert(0, styl)

    # Atrybuty korzenia.
    for atr in list(svg.attrib):
        if atr not in ("viewBox",):
            del svg.attrib[atr]
    svg.set("viewBox", f"{x:g} {y:g} {w:g} {h:g}")
    svg.set("class", "mapa-slate")
    svg.set("data-mapa", mapa["id"])
    svg.set("data-wersja", wersja)
    svg.set("role", "img")
    svg.set("aria-label", f"Mapa: {mapa.get('nazwa', mapa['id'])}")
    svg.set("preserveAspectRatio", "xMidYMid meet")
    return svg, elementy


NAGLOWEK = (
    "Mapa dla graczy w stylu Data-Slate. Plik wygenerowany przez narzedzia/przygotuj_mape.py "
    "na podstawie rysunku od MG — nie edytuj go ręcznie, tylko uruchom skrypt ponownie."
)


def wciecia(el, poziom: int = 0) -> None:
    """Jak ET.indent, ale nie dotyka wnętrza <text> (dodatkowe spacje zmieniłyby napis)."""
    if lokalna(el.tag) in ("text", "style") or len(el) == 0:
        return
    odstep = "\n" + " " * (poziom + 1)
    if not (el.text or "").strip():
        el.text = odstep
    for dziecko in el:
        wciecia(dziecko, poziom + 1)
        if not (dziecko.tail or "").strip():
            dziecko.tail = odstep
    if not (el[-1].tail or "").strip():
        el[-1].tail = "\n" + " " * poziom


def zapisz_svg(svg, sciezka: Path) -> None:
    wciecia(svg)
    tresc = ET.tostring(svg, encoding="unicode")
    sciezka.write_text(f"<!-- {NAGLOWEK} -->\n{tresc}\n", encoding="utf-8")


# ---------------------------------------------------------------------------
# Porównanie z manifestem
# ---------------------------------------------------------------------------
def porownaj_z_manifestem(manifest: dict, znalezione: dict[str, dict[str, dict]]) -> list[str]:
    raport = []
    w_manifescie = {e["id"]: e for e in manifest.get("elementy", [])}
    wszystkie_na_rysunku = {}
    for id_mapy, elementy in znalezione.items():
        for ident, dane in elementy.items():
            wszystkie_na_rysunku.setdefault(ident, []).append(id_mapy)
    for ident, mapy in sorted(wszystkie_na_rysunku.items()):
        if len(mapy) > 1:
            raport.append(f"UWAGA: element „{ident}” trafił na kilka map naraz: {', '.join(mapy)} (sprawdź obszary).")
    for ident, element in w_manifescie.items():
        for pole in ("widocznyDomyslnie", "dostepnyDomyslnie"):
            if pole in element and not isinstance(element[pole], bool):
                raport.append(f"UWAGA: „{ident}”: pole {pole} w manifeście musi mieć wartość true albo false.")
    nowe = []
    for id_mapy, elementy in znalezione.items():
        for ident, dane in elementy.items():
            if ident not in w_manifescie:
                nowe.append({"id": ident, "nazwa": dane["tytul"] or ident, "aliasy": [], "kategoria": "inne",
                             "opis": "", "mapa": id_mapy, "widocznyDomyslnie": True, "dostepnyDomyslnie": False})
            elif w_manifescie[ident].get("mapa") != id_mapy:
                raport.append(
                    f"UWAGA: „{ident}” jest w manifeście na mapie „{w_manifescie[ident].get('mapa')}”, a na rysunku na „{id_mapy}”."
                )
    for ident, element in w_manifescie.items():
        if ident not in wszystkie_na_rysunku:
            raport.append(
                f"BRAK NA RYSUNKU: „{ident}” jest w manifeście, ale nie ma go na żadnej mapie "
                "(jego notatki trafią do listy „bez miejsca na mapie”)."
            )
    if nowe:
        raport.append(
            "NOWE ELEMENTY na rysunku (nie ma ich w manifeście — dopisz je, jeśli mają być klikalne; "
            "miejsce do odkrycia: \"widocznyDomyslnie\": false):\n"
            + json.dumps(nowe, ensure_ascii=False, indent=2)
        )
    return raport


def opis_odkryc(manifest: dict, znalezione: dict[str, dict[str, dict]]) -> list[str]:
    """Informacja (nie uwaga) o miejscach do odkrycia — zasłoniętych na start."""
    linie = []
    czesci = {ident: dane.get("czesci", 0) for elementy in znalezione.values() for ident, dane in elementy.items()}
    for element in manifest.get("elementy", []):
        if element.get("widocznyDomyslnie") is not False:
            continue
        dopiski = []
        if czesci.get(element["id"]):
            dopiski.append(f"grup data-nalezy-do: {czesci[element['id']]}")
        if element.get("dostepnyDomyslnie") is True:
            dopiski.append("po odkryciu od razu klikalne (dostepnyDomyslnie: true)")
        linie.append(
            f"Do odkrycia (na start zasłonięte przed graczami): „{element['id']}” na mapie „{element.get('mapa')}”"
            + (f" — {'; '.join(dopiski)}" if dopiski else "")
        )
    return linie


# ---------------------------------------------------------------------------
# Program główny
# ---------------------------------------------------------------------------
def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Tworzy mapy dla graczy (Data-Slate) z rysunku MG według manifestu kampanii.")
    parser.add_argument("kampania", help="folder kampanii, np. kampanie/Iliac")
    parser.add_argument("--sprawdz", action="store_true", help="tylko sprawdź, nie zapisuj plików")
    parser.add_argument("--zrodlo", help="inny plik rysunku MG niż podany w manifeście (dla wszystkich map)")
    argumenty = parser.parse_args(argv)

    folder = Path(argumenty.kampania)
    plik_manifestu = folder / "kampania.json"
    try:
        manifest = json.loads(plik_manifestu.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as blad:
        print(f"BŁĄD: nie da się odczytać manifestu {plik_manifestu}: {blad}", file=sys.stderr)
        return 2

    wersja = str(manifest.get("wersjaMapy", ""))
    znalezione: dict[str, dict[str, dict]] = {}
    gotowe: list[tuple[ET.Element, Path]] = []
    rysunki: dict[Path, ET.Element] = {}
    try:
        for mapa in manifest.get("mapy", []):
            if "zrodlo" not in mapa:
                print(f"Mapa „{mapa.get('id')}”: brak sekcji „zrodlo” w manifeście — pomijam (plik mapy przygotowany ręcznie).")
                continue
            plik_zrodla = Path(argumenty.zrodlo) if argumenty.zrodlo else folder / mapa["zrodlo"]["plik"]
            if plik_zrodla not in rysunki:
                korzen = wczytaj_svg(plik_zrodla)
                usuniete = usun_tylko_mg(korzen)
                print(f"Rysunek {plik_zrodla}: usunięto {usuniete} grup(y) „tylko-mg”.")
                rysunki[plik_zrodla] = korzen
            svg, elementy = przygotuj_mape(rysunki[plik_zrodla], mapa, wersja, plik_zrodla.parent)
            znalezione[mapa["id"]] = elementy
            gotowe.append((svg, folder / mapa["plik"]))
            print(f"Mapa „{mapa['id']}”: {len(elementy)} element(ów) klikalnych: {', '.join(sorted(elementy))}")
    except BladPrzygotowania as blad:
        print(f"BŁĄD: {blad}", file=sys.stderr)
        print("Nie zapisano żadnego pliku.", file=sys.stderr)
        return 1

    for linia in porownaj_z_manifestem(manifest, znalezione):
        print(linia)
    for linia in opis_odkryc(manifest, znalezione):
        print(linia)

    if argumenty.sprawdz:
        print("Tryb sprawdzania — nie zapisano plików.")
        return 0
    for svg, sciezka in gotowe:
        zapisz_svg(svg, sciezka)
        print(f"Zapisano {sciezka}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
