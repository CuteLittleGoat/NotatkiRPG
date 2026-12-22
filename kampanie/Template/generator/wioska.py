"""Generator rysunku mapy „Wioska” (Rysunek_wioska.svg) kampanii „Wzór” — mapa z obrazkiem.

Użycie (z katalogu głównego repozytorium):

    python3 kampanie/Template/generator/wioska.py
    python3 narzedzia/przygotuj_mape.py kampanie/Template
    node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg --strefy

Tłem jest gotowy obrazek Obraz_wioska.jpg (leży obok rysunku). Skrypt go NIE zmienia i niczego na
nim nie rysuje (decyzja użytkownika) — dokłada tylko niewidoczne strefy kliknięcia.
Opis formatu: Template/Specyfikacja_rysunku_mapy.md, rozdział 18 „Mapy z obrazkiem”.

Wszystkie położenia są w jednostkach mapy (1600 × 698,5), nie w pikselach obrazka. Po podmianie
obrazka na inny kadr trzeba je zmierzyć od nowa i sprawdzić podglądem --strefy.
"""
import shutil
import sys
from pathlib import Path

from wspolne import catmull, el, pts, zapisz_rysunek

W, H = 1600, 698.5  # proporcje obrazka (6198 × 2706 px)
OBRAZ = "Obraz_wioska.jpg"
POMOCNICZY = "#00c8ff"  # kolor stref na rysunku; skrypt map zamienia go na przezroczysty
out = []
o = out.append


def miejsce(id_miejsca, nazwa, *zawartosc):
    o(f'<g data-element="{id_miejsca}"><title>{nazwa}</title>')
    for z in zawartosc:
        o(z)
    o("</g>")


def strefa_wielokat(punkty):
    return el("polygon", data_strefa="true", points=pts(punkty), fill=POMOCNICZY, fill_opacity="0.35")


def strefa_sciezka(punkty):
    return el("path", data_strefa="true", d=catmull(punkty, True), fill=POMOCNICZY, fill_opacity="0.35")


# ------------------------------------------------------------------ nagłówek i obrazek
o(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">')
o("<title>Wioska — mapa z obrazkiem (kampania Wzór)</title>")
o("<!-- Rysunek źródłowy mapy „Wioska”. Mapę dla graczy robi skrypt narzedzia/przygotuj_mape.py. -->")
o(el("image", x=0, y=0, width=W, height=H, href=OBRAZ))

# ------------------------------------------------------------------ duże obszary (najpierw — chaty leżą nad nimi)
JEZIORO = [
    (804.1, 259.4), (804.1, 271.6), (810, 282.7), (813.9, 296.1), (814.7, 309.8), (818.3, 323.5), (826.1, 338.2),
    (839, 357.5), (848.5, 367.1), (862.2, 375.1), (885.5, 387.2), (901, 392.4), (929.4, 398.9), (953.9, 403.5),
    (993.9, 401.7), (1014.5, 403.3), (1037.8, 406.6), (1052, 407), (1081.6, 402), (1102.3, 399.4), (1116.5, 389.8),
    (1121.7, 383.3), (1121.7, 369.1), (1111.9, 335.6), (1111.3, 309.8), (1107.5, 281.4), (1104.9, 258.2),
    (1099.7, 245.2), (1086.8, 227.2), (1076.5, 211.7), (1061, 194.9), (1048.1, 185.9), (1022.2, 173.5), (1004.2, 167.8),
    (981, 161.3), (960.3, 156.9), (944.8, 155.9), (929.3, 158), (913.8, 166.5), (898.3, 178.1), (867.4, 192.3),
    (851.9, 200.1), (840.3, 206.5), (823.5, 225.9), (813.1, 242.7),
]
miejsce("wioska-jezioro", "Jezioro", strefa_sciezka(JEZIORO))

# Jedno miejsce z dwiema strefami: trakt dzieli pole na dwie części, obie otwierają tę samą kartę.
POLE_ZACHODNIE = [
    (586, 447), (612, 452), (640, 464.5), (671.5, 484.5), (665, 501), (651, 529), (638, 555), (622.5, 578), (602.5, 601),
    (598, 618), (593.5, 619), (559, 599.5), (533.5, 582), (527, 572), (548, 533.5), (575, 489),
]
POLE_POLUDNIOWE = [
    (683.5, 492.5), (717, 507), (737, 523.5), (760, 533.5), (766, 543.5), (763.5, 575), (760, 632.5), (755, 697), (719, 697),
    (688.5, 678.5), (639.5, 649.5), (607.5, 626.5), (609.5, 612.5), (622.5, 595), (639.5, 575), (654, 549), (668.5, 517.5), (678.5, 496),
]
miejsce("wioska-pole", "Pole przy trakcie", strefa_wielokat(POLE_ZACHODNIE), strefa_wielokat(POLE_POLUDNIOWE))

# ------------------------------------------------------------------ chaty (każda osobno — gracze wpisują, czyja jest)
CHATY = [
    ("wioska-chata-pod-lasem", "Chata pod lasem", [(690, 241.7), (713.5, 238.3), (717.9, 259.9), (694.2, 264.6)]),
    ("wioska-chata-przy-sciezce", "Chata przy ścieżce", [(732.6, 225.3), (756.1, 220.9), (758.4, 234.1), (737.6, 237.7), (735.1, 230.1)]),
    ("wioska-chata-przy-trakcie", "Chata przy trakcie", [(758.2, 258), (780.3, 258.5), (780.3, 265), (782.5, 265), (782.5, 270.1), (779.9, 270.1), (779.9, 273.7), (757.9, 273.2)]),
    ("wioska-szary-dach", "Dom z szarym dachem", [(730.5, 362.3), (750, 347.9), (758.4, 358.9), (739.1, 373.4)]),
    ("wioska-chata-nad-jeziorem", "Chata nad jeziorem", [(804.3, 364), (817.1, 349.5), (827.1, 355.7), (814.3, 372.6)]),
    ("wioska-chata-przy-rozstaju", "Chata przy rozstaju", [(765.8, 390.6), (778, 381.9), (792.7, 398.3), (780.5, 408.8)]),
    ("wioska-samotna-chata", "Samotna chata", [(718.6, 449.3), (728.5, 437.1), (745.3, 449.8), (735.5, 462.8)]),
    ("wioska-chata-za-jeziorem", "Chata za jeziorem", [(1125.8, 302.8), (1145.1, 298.9), (1148.5, 314.2), (1129.1, 318)]),
]
for id_chaty, nazwa, rogi in CHATY:
    miejsce(id_chaty, nazwa, strefa_wielokat(rogi))

# ------------------------------------------------------------------ MIEJSCE DO ODKRYCIA
# Sama strefa na istniejącym fragmencie lasu (ciemna, gładka gęstwina) — obrazek się nie zmienia.
# Po odkryciu gracz widzi przez chwilę świecący obrys, a potem narożniki, kartę i notatki.
GESTWINA = [
    (1183, 361), (1203, 358), (1222.5, 356), (1226.5, 369), (1224, 382), (1212, 391), (1210, 408), (1208.5, 424),
    (1194, 432), (1180, 433), (1178.5, 420), (1181, 404), (1179.5, 386), (1180.5, 372),
]
miejsce("wioska-legowisko-wilkow", "Legowisko wilków", strefa_sciezka(GESTWINA))
o("</svg>")

zapisz_rysunek(out, "Rysunek_wioska.svg")
if len(sys.argv) == 1:
    # Kopia obrazka obok kopii rysunku — sam rysunek bez niego jest bezużyteczny.
    kampania = Path(__file__).resolve().parent.parent
    shutil.copyfile(kampania / OBRAZ, kampania.parent.parent / "Template" / "Przyklady" / OBRAZ)
