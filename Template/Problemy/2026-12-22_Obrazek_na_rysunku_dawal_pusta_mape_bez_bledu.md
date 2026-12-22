# Obrazek na rysunku dawał pustą mapę bez żadnego błędu

**Zgłoszono:** 2026-12-22 (znalezione przy analizie map z obrazkiem —
`Analizy/RozbudowaOMapyHybrydowe.md`, rozdział 2.2)
**Dotyczy:** skrypt map (`narzedzia/przygotuj_mape.py`), podgląd (`narzedzia/podglad_mapy.cjs`)
**Stan:** naprawiony 2026-12-22 (`Template/Changelog.md`, wpis „mapy z obrazkiem”)

## Objaw

Rysunek zawiera element `<image>` (specyfikacja wtedy tego zabraniała). Skrypt map kończył
pracę bez błędu i bez uwagi. W aplikacji w miejscu obrazka było puste, ciemne tło.

Problem **nie zgłaszał się sam**. Podgląd też kończył się powodzeniem i zapisywał pusty
obrazek PNG — dopiero oglądając go, można było zauważyć brak tła.

## Przyczyna

Skrypt przepuszczał `<image>` bez sprawdzenia, a aplikacja przy wczytywaniu mapy usuwała jego
adres (celowo — obce adresy w mapie są niedozwolone). Podgląd nie sprawdzał, czy przeglądarka
odczytała obrazek.

## Jak odtworzyć (na wersji sprzed naprawy)

Do dowolnego rysunku dopisz `<image x="0" y="0" width="1000" height="800" href="Obraz_tlo.jpg"/>`
i uruchom skrypt map, a potem podgląd.

## Naprawa

Obrazki JPG i PNG są obsługiwane (specyfikacja, rozdział 18). Skrypt sprawdza każdy i albo
osadza go w mapie, albo kończy pracę błędem z wyjaśnieniem. Kontrola jest **przed** wycięciem
mapy — inaczej obrazek z błędnymi wymiarami znikałby po cichu. Podgląd i aplikacja zgłaszają
błąd, gdy obrazka nie da się odczytać.

Pilnują tego testy w `testy/test_obrazy.py` i krok „uszkodzony obraz” w
`testy/e2e/mapy_z_obrazkiem.cjs`.
