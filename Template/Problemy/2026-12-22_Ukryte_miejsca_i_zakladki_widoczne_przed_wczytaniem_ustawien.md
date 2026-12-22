# Ukryte miejsca i zakładki były widoczne, zanim przyszły ustawienia admina

**Zgłoszono:** 2026-12-22 (znalezione przy analizie map hybrydowych —
`Analizy/RozbudowaOMapyHybrydowe.md`, dodatek C, punkt C1)
**Dotyczy:** aplikacja — `aplikacja/js/kampania.js`
**Stan:** naprawiony 2026-12-22 (`Template/Changelog.md`, wpis z tą datą)

## Objaw

Gracz albo Edytor otwiera kampanię i przez chwilę widzi miejsce, które admin zasłonił,
albo zakładkę, którą admin ukrył. Potem znikają. Przy szybkiej sieci trwało to ok.
0,1 s, przy wolnej — ponad sekundę, a **bez połączenia z bazą ukryte rzeczy zostawały
widoczne cały czas**.

Problem **nie zgłasza się sam**: nie ma żadnego błędu, a na szybkim łączu łatwo go
przeoczyć. Dotyczy tylko tego, co w manifeście jest widoczne, a ukryte zostało dopiero
w aplikacji. Miejsca do odkrycia (`"widocznyDomyslnie": false`) były zasłonięte od razu.

## Przyczyna

Strona otwierała zakładki i mapę, nie czekając na dokument `ustawienia/mapy` z bazy. Do
jego nadejścia obowiązywały wartości domyślne z manifestu. Bez połączenia biblioteka
Firestore oddaje pustą odpowiedź z pamięci (`fromCache`), a aplikacja brała ją za „brak
ustawień”, czyli znów za wartości domyślne.

## Jak odtworzyć (na wersji sprzed naprawy)

1. W kampanii „Wzór” jako admin odznacz 👁 przy Wysogrodzie i ukryj zakładkę Pałac.
2. W drugiej przeglądarce zaloguj się jako Gracz, w narzędziach deweloperskich włącz
   spowolnienie sieci i odśwież mapę Kraina — Wysogród i zakładka Pałac pojawią się na
   chwilę.

## Naprawa

Gracz i Edytor nie widzą żadnej zakładki, mapy ani indeksu, dopóki ustawienia nie
przyjdą **z serwera** (odpowiedź z pamięci się nie liczy). W tym czasie na ekranie jest
napis „WCZYTYWANIE USTAWIEŃ…”; po 10 s bez odpowiedzi albo przy braku połączenia —
„BRAK POŁĄCZENIA Z BAZĄ” (strona otwiera się sama, gdy połączenie wróci), a przy błędzie
odczytu — „NIE UDAŁO SIĘ WCZYTAĆ USTAWIEŃ”. Admin nie czeka, bo i tak widzi wszystko.

Pilnuje tego 7 kroków części „wolna sieć” w `testy/e2e/uruchom.cjs` (opóźnione ustawienia, brak
odpowiedzi, brak połączenia, odmowa; Gracz, Edytor i Admin). Skrypt w karcie co klatkę
sprawdza, czy nie widać czegoś ukrytego.

**Poza tą naprawą:** bez połączenia z bazą na liście kampanii i w nagłówku strony może
pojawić się **nazwa** kampanii ukrytej przez admina, jeśli w rejestrze `kampanie.json`
jest ona domyślnie widoczna. Map, miejsc ani notatek takiej kampanii nie widać.
