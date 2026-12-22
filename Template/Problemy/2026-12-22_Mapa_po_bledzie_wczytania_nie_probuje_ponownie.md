# Mapa po błędzie wczytania nie próbowała ponownie aż do odświeżenia strony

**Zgłoszono:** 2026-12-22 (znalezione przy analizie map z obrazkiem —
`Analizy/RozbudowaOMapyHybrydowe.md`, dodatek C, punkt C2)
**Dotyczy:** aplikacja — `aplikacja/js/kampania.js`
**Stan:** naprawiony 2026-12-22 (`Template/Changelog.md`, wpis „mapy z obrazkiem”)

## Objaw

Podczas otwierania mapy na chwilę zniknął internet. Na zakładce pojawiło się „Nie udało się
wczytać mapy…”. Przejście na inną zakładkę i powrót niczego nie zmieniały — pomagało dopiero
odświeżenie całej strony. Błąd było widać, ale nie to, że wystarczy odświeżyć.

## Przyczyna

Aplikacja zapamiętywała przeglądarkę mapy także wtedy, gdy wczytanie się nie udało. Przy
następnym wejściu na zakładkę uznawała, że mapa jest już gotowa.

## Jak odtworzyć (na wersji sprzed naprawy)

1. Otwórz kampanię na zakładce Notatki, w narzędziach deweloperskich zablokuj adres pliku mapy.
2. Wejdź na zakładkę tej mapy — pojawi się błąd.
3. Odblokuj adres, przejdź na Notatki i z powrotem — błąd zostaje.

## Naprawa

Po nieudanym wczytaniu aplikacja zapomina tę próbę, więc następne wejście na zakładkę pobiera
mapę od nowa (`przygotujMape()` w `kampania.js`).

Pilnuje tego krok „uszkodzony obraz i ponowienie” w `testy/e2e/mapy_z_obrazkiem.cjs`.
