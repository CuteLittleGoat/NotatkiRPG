# Aktualizacja map — instrukcja krok po kroku

Ta instrukcja opisuje, co zrobić, gdy **poprawiłeś rysunek mapy** (np. dorysowałeś
budynek, zmieniłeś napis, dopisałeś notatkę dla MG) i chcesz, żeby poprawiona mapa
pojawiła się w aplikacji. Jest napisana dla osoby bez wiedzy technicznej.

**Nowa mapa albo nowe miejsca od zera:**
[`dokumentacja/Dodawanie_map_i_miejsc.md`](../dokumentacja/Dodawanie_map_i_miejsc.md).
Krótsza wersja dla programisty i agenta AI: [`README.md`](README.md), rozdział
„Nowa wersja rysunku — krok po kroku”. Jak **narysować** rysunek od nowa:
[`Template/README.md`](../Template/README.md) i
[`Template/Specyfikacja_rysunku_mapy.md`](../Template/Specyfikacja_rysunku_mapy.md).

## Spis treści

1. [Jak to działa — w skrócie](#1-jak-to-działa--w-skrócie)
2. [Które pliki biorą w tym udział](#2-które-pliki-biorą-w-tym-udział)
3. [Sposób A (zalecany): wgrywasz rysunek, resztę robi agent AI](#3-sposób-a-zalecany-wgrywasz-rysunek-resztę-robi-agent-ai)
4. [Sposób B: wszystko samodzielnie na komputerze](#4-sposób-b-wszystko-samodzielnie-na-komputerze)
5. [Co się dzieje z miejscami — typowe sytuacje](#5-co-się-dzieje-z-miejscami--typowe-sytuacje)
6. [Widoczność miejsc i zakładek po aktualizacji](#6-widoczność-miejsc-i-zakładek-po-aktualizacji)
7. [Jak sprawdzić, że nowa mapa jest w aplikacji](#7-jak-sprawdzić-że-nowa-mapa-jest-w-aplikacji)
8. [Czego nie robić](#8-czego-nie-robić)
9. [Lista kontrolna](#9-lista-kontrolna)

## 1. Jak to działa — w skrócie

Aplikacja **nigdy nie pokazuje graczom rysunku od MG** — on zawiera tajemnice. Pokazuje
tylko jego „oczyszczoną kopię”, czyli **mapę dla graczy**.

Można to porównać do kserowania mapy, na której MG ma notatki ołówkiem: oryginał
(rysunek od MG) zostaje u MG, a gracze dostają kserówkę bez notatek, w kolorach
ekranu Data-Slate. Tę „kserówkę” robi **skrypt map**
(`narzedzia/przygotuj_mape.py`) — sam usuwa wszystko, co jest oznaczone jako
„tylko dla MG”, i sprawdza, czy nic tajnego nie zostało.

Dlatego **samo wgranie poprawionego rysunku nie zmienia mapy w aplikacji**. Po każdej
zmianie rysunku trzeba:

1. uruchomić skrypt map (zrobi nową mapę dla graczy),
2. jeśli na rysunku przybyło albo ubyło miejsc — poprawić spis miejsc
   (manifest `kampania.json`),
3. zmienić datę wersji map,
4. zapisać zmiany na gałęzi `main` — strona opublikuje się sama po 1–2 minutach.

Wszystko to może za Ciebie zrobić agent AI (sposób A).

## 2. Które pliki biorą w tym udział

Przykład dla kampanii Iliac (folder `kampanie/Iliac/`); w innych kampaniach jest tak samo.

| Plik | Co to jest | Kto go zmienia |
|---|---|---|
| `Rysunek_Iliac_okolice.svg`, `Rysunek_Iliac_przekroj_poziomy.svg`, `Herb_*.svg` | **rysunki od MG** (oryginały, mogą zawierać tajemnice) | Ty (albo agent, który rysuje mapy) |
| `mapa_okolice.svg`, `mapa_miasto.svg`, `mapa_herb-….svg` | **mapy dla graczy** — to je widzi aplikacja | **tylko skrypt map** — nigdy ręcznie |
| `Obraz_*.jpg`, `Obraz_*.png` (tylko mapy z obrazkiem, np. Wioska w kampanii „Wzór”) | **obrazek**, który jest tłem mapy | Ty |
| `kampania.json` | **manifest** — spis map (zakładek) i miejsc: nazwy, opisy, co jest widoczne i klikalne na start, data wersji map | Ty albo agent |
| `README.md` w folderze kampanii | opis kampanii: tabela map i miejsc | agent (przy okazji aktualizacji) |

Który rysunek należy do której mapy, zapisano w manifeście (pole `zrodlo` przy
każdej mapie) i w tabeli „Mapy (zakładki)” w `README.md` kampanii.

## 3. Sposób A (zalecany): wgrywasz rysunek, resztę robi agent AI

### Krok 1. Przygotuj poprawiony rysunek

* Zachowaj w rysunku **znaczniki** — bez nich skrypt nie wie, co jest miejscem, a co
  tajemnicą:
  * miejsca: grupy `<g data-element="…">`,
  * tajemnice: grupy `<g class="tylko-mg">`,
  * (rzadko) części miejsca narysowane w innej warstwie: `<g data-nalezy-do="…">`.
* **Nie zmieniaj identyfikatorów miejsc** (tekstu w `data-element="…"`). Notatki
  graczy są przypięte do identyfikatora — po jego zmianie notatki „odpadną” od
  miejsca (nie zginą, ale trafią do listy „Notatki bez miejsca na mapie”). Nazwę
  wyświetlaną możesz zmieniać dowolnie — to inna rzecz (rozdział 5).
* Wszystko, czego gracze nie mogą zobaczyć, musi być w grupie `tylko-mg`. Jeśli
  dopiszesz np. czerwoną przerywaną linię albo napis „dla MG” poza tą grupą, skrypt
  **odmówi pracy** (to celowe zabezpieczenie) i trzeba będzie poprawić rysunek.
* Jeśli rysunek poprawia dla Ciebie inny agent AI (np. w oknie rozmowy), przekaż mu
  specyfikację — instrukcja i gotowe polecenie: [`Template/README.md`](../Template/README.md).

### Krok 2. Wgraj rysunek na GitHub pod tą samą nazwą

Najprościej przez stronę GitHub:

1. Otwórz repozytorium na GitHubie i wejdź do folderu kampanii, np. `kampanie/Iliac`.
2. Kliknij **Add file → Upload files**.
3. Przeciągnij poprawiony plik. **Nazwa pliku musi być dokładnie taka sama jak
   dotychczasowa** (wielkość liter też) — wtedy nowy plik zastąpi stary.
4. Na dole strony kliknij **Commit changes**.

Inny sposób: kliknij plik → ikona ołówka (**Edit**) → wklej nową treść → **Commit changes**.

Jeśli **zmieniasz nazwę pliku** rysunku albo dodajesz rysunek do **nowej** mapy —
napisz o tym agentowi w kroku 3 (trzeba poprawić manifest).

Po wgraniu w aplikacji **nic się jeszcze nie zmieni** — to normalne (rozdział 1).

### Krok 3. Poproś agenta AI o przygotowanie map

Otwórz sesję agenta AI w tym repozytorium i wklej polecenie z ramki niżej. Przed
wysłaniem zamień `[…]` na nazwy plików, które zmieniłeś (np.
`kampanie/Iliac/Rysunek_Iliac_okolice.svg`). Zdanie o widoczności możesz zmienić, jeśli
chcesz inaczej (rozdział 6).

```text
Zaktualizowałem rysunki map: […]. Zrób tak, żeby poprawione mapy były widoczne w aplikacji — według kampanie/README_Aktualizacja_map.md (sposób A, krok 4). Nowe miejsca dopisz do manifestu z ustawieniami domyślnymi zgodnymi z rysunkiem (widoczność później ustawię sam w aplikacji). Pokaż mi, co się zmieniło na mapach graczy, uruchom testy i wypchnij zmiany na main.
```

### Krok 4. Co zrobi agent (żebyś wiedział, czego się spodziewać)

To jest też instrukcja dla agenta. Polecenia uruchamia się z katalogu głównego
repozytorium (przykład dla kampanii Iliac).

1. **Sprawdzenie** — skrypt w trybie, który niczego nie zapisuje:

   ```bash
   python3 narzedzia/przygotuj_mape.py kampanie/Iliac --sprawdz
   ```

   Raport mówi m.in., ile grup „tylko-mg” usunięto, jakie miejsca są na każdej mapie,
   czy są **NOWE ELEMENTY** (miejsca z rysunku, których nie ma w manifeście), czy czegoś
   **BRAK NA RYSUNKU**, i czy są **BŁĘDY** (ślady tajemnic poza `tylko-mg` — wtedy
   skrypt niczego nie zapisze). Znaczenie wszystkich komunikatów: tabela w
   [`Template/README.md`](../Template/README.md), rozdział „Sprawdzanie rysunku w tym
   repozytorium”.
2. **Manifest** (`kampania.json`):
   * nowe miejsca — dopisuje wpisy, które skrypt proponuje w części „NOWE ELEMENTY”,
     z jawną nazwą (zwykle z podpisu na rysunku), krótkim **jawnym** opisem (tylko to,
     co widać na mapie graczy) i kategorią; ustawienia na start według rozdziału 6;
   * usunięte miejsca, zmienione nazwy, nowa nazwa pliku — rozdział 5;
   * **data wersji map** — pole `wersjaMapy` (np. `"2026-12-03"`). Zmienia ją **przed**
     uruchomieniem skryptu w trybie zapisu, bo skrypt wpisuje tę datę do każdej mapy
     (inaczej test „mapy aktualne względem rysunków” nie przejdzie).
3. **Zapis map dla graczy**:

   ```bash
   python3 narzedzia/przygotuj_mape.py kampanie/Iliac
   ```

   Po zmianie manifestu skrypt uruchamia się ponownie — zawsze ostatni jest zapis po
   wszystkich zmianach.
4. **Co się zmieniło** — porównanie map dla graczy z poprzednią wersją
   (`git diff --stat`). Jeśli zmiana była tylko w części „tylko dla MG”, mapa graczy się
   nie zmieni (poza datą wersji) — to poprawne.
5. **Podgląd** zmienionych map we wszystkich kolorach (obrazki PNG w
   `testy/e2e/wyniki/podglad/`, poza repozytorium) — czy napisy się mieszczą i czy nic
   nie zdradza tajemnic:

   ```bash
   node narzedzia/podglad_mapy.cjs kampanie/Iliac/mapa_miasto.svg
   ```

   Gdy na mapie są miejsca do odkrycia — także widok „na start” (bez nich):

   ```bash
   node narzedzia/podglad_mapy.cjs kampanie/Iliac/mapa_herb-daggerfall.svg --na-start
   ```

6. **Dokumentacja kampanii** — tabela miejsc w `README.md` kampanii (np.
   [`Iliac/README.md`](Iliac/README.md)).
7. **Testy** (lista w `AGENTS.md`, rozdział 10). Gdy zmieniła się liczba miejsc
   kampanii Iliac, w teście całej aplikacji (`testy/e2e/uruchom.cjs`) trzeba poprawić
   oczekiwane liczby miejsc (indeks na zakładce Notatki — wszystkie mapy; miejsca
   klikalne na mapie, której dotyczy zmiana, np. krok „podgląd gracza” na mapie Miasto).
8. **Zapis zmian i wypchnięcie na `main`** — strona opublikuje się sama.

Agent **nie opisuje** w odpowiedzi ani w plikach treści z części „tylko dla MG” (możesz
być graczem) i **nie edytuje ręcznie** plików `mapa_*.svg`.

### Krok 5. Sprawdź wynik i ustaw widoczność

Rozdział 7 (czy nowa mapa jest w aplikacji) i rozdział 6 (widoczność).

## 4. Sposób B: wszystko samodzielnie na komputerze

Potrzebne: kopia repozytorium na komputerze (Git), **Python 3.9+**; do podglądu i
testu całej aplikacji — Node 22+ i pakiet `playwright`. Polecenia wpisuje się w
terminalu, w katalogu głównym repozytorium.

1. Podmień rysunek w folderze kampanii (ta sama nazwa pliku).
2. Sprawdzenie (niczego nie zapisuje):

   ```bash
   python3 narzedzia/przygotuj_mape.py kampanie/Iliac --sprawdz
   ```

3. Jeśli raport pokazuje **NOWE ELEMENTY** albo **BRAK NA RYSUNKU** — popraw
   `kampania.json` (rozdział 5). Jeśli pokazuje **BŁĄD** — popraw rysunek i wróć do
   punktu 2.
4. W `kampania.json` zmień `wersjaMapy` na dzisiejszą datę.
5. Zapis map dla graczy:

   ```bash
   python3 narzedzia/przygotuj_mape.py kampanie/Iliac
   ```

6. Podgląd (nieobowiązkowy, ale zalecany):

   ```bash
   node narzedzia/podglad_mapy.cjs kampanie/Iliac/mapa_miasto.svg
   ```

7. Testy:

   ```bash
   node testy/jednostkowe.mjs
   ```

   ```bash
   python3 -m unittest discover -s testy -p "test_*.py" -v
   ```

   ```bash
   node testy/e2e/uruchom.cjs
   ```

8. Zapisz zmiany (rysunek, manifest, wszystkie zmienione `mapa_*.svg`) i wypchnij je na `main`:

   ```bash
   git add kampanie/Iliac
   ```

   ```bash
   git commit -m "Kampania Iliac: nowa wersja map"
   ```

   ```bash
   git push origin main
   ```

Bez komputera z Pythonem można też wgrać rysunek przez stronę GitHub (sposób A, krok 2) i
poczekać na test „Testy” w zakładce **Actions** — jeśli mapy dla graczy nie zostały
odświeżone, test „mapy aktualne względem rysunków” się nie powiedzie i podpowie
polecenie do uruchomienia. Samej mapy w aplikacji to jednak nie zaktualizuje — skrypt i
tak trzeba uruchomić (sposób A albo B).

## 5. Co się dzieje z miejscami — typowe sytuacje

Przykłady są wymyślone (kampania przykładowa „Wzór” ma podobne).

| Sytuacja | Co pokaże skrypt | Co zrobić |
|---|---|---|
| zmieniłeś tylko rzeczy w części „tylko dla MG” (np. notatkę MG) | mapa graczy bez zmian (poza datą wersji) | nic więcej — to poprawne |
| zmieniłeś wygląd istniejącego miejsca (kształt, kolor, napis na mapie) | nic szczególnego | nic więcej — mapa graczy się zaktualizuje |
| dorysowałeś **nowe miejsce** (nowa grupa `data-element`, np. `wieza-zegarowa`) | **NOWE ELEMENTY** + gotowy wpis do manifestu | dopisać wpis do `kampania.json` (nazwa, jawny opis, kategoria, ustawienia na start — rozdział 6). Bez wpisu miejsce **widać** na mapie jako zwykły fragment rysunku, ale nie da się go kliknąć, nie ma go w indeksie ani pól admina |
| **usunąłeś miejsce** z rysunku | **BRAK NA RYSUNKU** | usunąć wpis z manifestu albo przywrócić miejsce na rysunku. Notatki graczy nie giną — trafiają do listy „Notatki bez miejsca na mapie” |
| **zmiana nazwy** miejsca (np. „Stara karczma” → „Karczma pod Łabędziem”) | nic | w manifeście zmienić `nazwa`, a starą nazwę dopisać do `aliasy` (wyszukiwarka dalej ją znajdzie). **Identyfikatora nie zmieniać** |
| przesunąłeś miejsce na inną mapę (inny panel rysunku) | **UWAGA: … jest w manifeście na mapie „…”** | poprawić pole `mapa` przy miejscu w manifeście |
| nowe miejsce ma być **do odkrycia** (na start zasłonięte przed graczami) | **NOWE ELEMENTY** | wpis z `"widocznyDomyslnie": false` — zasady: [`Template/Specyfikacja_rysunku_mapy.md`](../Template/Specyfikacja_rysunku_mapy.md), rozdział 5.7, i [`README.md`](README.md), „Miejsce do odkrycia, krok po kroku” |
| zmieniłeś **nazwę pliku** rysunku | skrypt nie znajdzie rysunku | w manifeście poprawić `zrodlo.plik` przy mapie |
| zmieniłeś **rozmiar** rysunku albo położenie mapy na nim | puste brzegi, ucięta mapa albo miejsca „na kilku mapach” | poprawić `zrodlo.obszar` (fragment rysunku: `"x y szerokość wysokość"`) i ewentualnie `start` (punkt, na którym mapa otwiera się na telefonie) |
| skrypt zgłasza **BŁĄD: … podejrzane elementy** | ślad tajemnicy poza `tylko-mg` (np. czerwona przerywana linia albo dopisek „dla MG”); skrypt niczego nie zapisał | przenieść wskazane elementy do grupy `<g class="tylko-mg">` na rysunku i zacząć od sprawdzenia |

**Mapy z obrazkiem** (JPG albo PNG, np. Wioska):

| Sytuacja | Co zrobić |
|---|---|
| poprawiony obrazek, **ten sam kadr i proporcje** (np. żywsze kolory, usunięty napis) | wgrać pod tą samą nazwą i poprosić o uruchomienie skryptu map. Strefy zostają |
| obrazek przycięty, przesunięty albo zrobiony od nowa | wgrać i napisać o tym agentowi — wszystkie strefy trzeba przesunąć. **Skrypt tego nie wykryje**, więc koniecznie obejrzyj podgląd stref |
| nowe miejsce na tym samym obrazku | napisać, co i gdzie ma być; agent doda strefę i wpis w manifeście |
| zmiana mapy narysowanej na obrazek (albo odwrotnie) | zachować `id` mapy i miejsc — notatki i ustawienia zostaną |

Obrazek: JPG albo PNG, dłuższy bok 1600–3000 pikseli, do 2 MB (pełna tabela:
[specyfikacja, rozdział 18](../Template/Specyfikacja_rysunku_mapy.md#18-mapy-z-obrazkiem)).
Zdjęcia z telefonu nie wrzucaj samodzielnie — zwykle zawiera miejsce wykonania; dołącz je w
rozmowie z agentem. Podgląd stref:

```bash
node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg --strefy
```

Opis każdego pola manifestu: [`README.md`](README.md), rozdział „Manifest `kampania.json` — pola”.

**Pamiętaj:** manifest i mapy dla graczy są publiczne (każdy, kto zna adres pliku, może
je przeczytać). Nazwy i opisy miejsc w manifeście muszą być jawne — także przy
miejscach do odkrycia.

## 6. Widoczność miejsc i zakładek po aktualizacji

Są **dwa poziomy** ustawień:

1. **Ustawienia domyślne** — zapisane w manifeście. Obowiązują, dopóki admin niczego
   nie zmienił w aplikacji.
2. **Ustawienia admina** — zapisane w bazie, gdy admin kliknie 👁 / ◈ albo pole przy
   zakładce. **Mają pierwszeństwo** przed manifestem.

Co z tego wynika przy aktualizacji map:

* **Miejsca, które już były**, zachowują ustawienia admina — aktualizacja rysunku ich
  nie zmienia.
* **Nowe miejsce** dostaje ustawienia domyślne z manifestu. Domyślnie „zgodnie z
  rysunkiem” znaczy:
  * zwykła grupa `data-element` na rysunku → miejsce **widoczne** (pole
    `widocznyDomyslnie` pomija się);
  * miejsce, które ma być **do odkrycia** → `"widocznyDomyslnie": false` (to trzeba
    powiedzieć agentowi — z samego rysunku tego nie widać, bo miejsce do odkrycia
    rysuje się tak jak zwykłe);
  * **klikalne** (◈ — złote narożniki, notatki przy miejscu) → pole
    `dostepnyDomyslnie`: `true` = klikalne od początku, `false` = widoczne jak zwykłe
    tło mapy, czeka, aż admin zaznaczy ◈. Skrypt proponuje `false`; w kampanii Iliac
    nowe miejsca dotąd dostawały `true` (klikalne od początku). Jeśli masz preferencję —
    napisz ją agentowi w poleceniu.
* Wszystko możesz potem zmienić w aplikacji (konto admina): przy miejscu w indeksie, w
  karcie miejsca albo w zakładce **ADMIN** — **👁 widoczne** i **◈ klikalne**; przy
  zakładce — pole „widoczna dla graczy”.
* Przycisk **PRZYWRÓĆ DOMYŚLNE** w zakładce ADMIN jest osobny przy każdej mapie. Usuwa
  ustawienia admina **tej jednej mapy** (widoczność zakładki, kolor, 👁 i ◈ jej miejsc) i
  wraca do manifestu — także zasłania z powrotem odkryte miejsca. Innych map i notatek nie rusza.

## 7. Jak sprawdzić, że nowa mapa jest w aplikacji

1. Na GitHubie, zakładka **Actions**: po zapisaniu zmian na `main` pojawia się „pages
   build and deployment” (publikacja, 1–2 minuty) i „Testy”. Oba powinny mieć zielony
   znaczek ✓.
2. Otwórz aplikację, zaloguj się i wejdź do kampanii. Na dole ekranu jest napis
   **„MAPA v…”** z datą wersji map — powinna być nowa data.
3. Otwórz zmienioną mapę. Aplikacja za każdym razem pobiera najnowszy plik mapy, więc
   zwykle nie trzeba nic czyścić. Jeśli mimo to widzisz starą wersję — odśwież stronę
   (na komputerze **Ctrl + F5**, na telefonie przeciągnij stronę w dół albo zamknij i
   otwórz kartę).
4. Sprawdź nowe miejsca w **INDEKSIE** i ustaw ich widoczność (rozdział 6). Pole
   **PODGLĄD GRACZA** pokazuje, co widzą gracze.

## 8. Czego nie robić

* Nie poprawiaj ręcznie plików `mapa_*.svg` — następne uruchomienie skryptu i tak je
  nadpisze, a test wykryje różnicę.
* Nie zmieniaj identyfikatorów miejsc (`data-element`, pole `id` w manifeście).
* Nie wpisuj tajemnic do manifestu (nazwy, opisy, aliasy) — jest publiczny.
* Nie wyłączaj zabezpieczeń skryptu (sprawdzanie śladów MG) — gdy skrypt odmawia
  pracy, popraw rysunek.
* Nie usuwaj starego rysunku przed wgraniem nowego pod inną nazwą, jeśli nie poprawiasz
  też manifestu (`zrodlo.plik`) — skrypt musi wiedzieć, z którego pliku robić mapę.

## 9. Lista kontrolna

- [ ] Rysunek ma znaczniki (`data-element`, `tylko-mg`), identyfikatory bez zmian.
- [ ] Rysunek wgrany do folderu kampanii pod tą samą nazwą (albo poprawione `zrodlo.plik`).
- [ ] Sprawdzenie skryptem (`--sprawdz`) bez `BŁĄD` i bez `UWAGA`.
- [ ] Nowe miejsca dopisane do manifestu (jawna nazwa, jawny opis, kategoria, ustawienia na start).
- [ ] `wersjaMapy` w manifeście = dzisiejsza data — zmieniona **przed** zapisem map.
- [ ] Mapy zapisane skryptem (bez `--sprawdz`), po wszystkich zmianach manifestu.
- [ ] Podgląd obejrzany: napisy w kadrze, nic nie zdradza tajemnic.
- [ ] Mapa z obrazkiem: podgląd `--strefy` obejrzany, strefy leżą na swoich budynkach.
- [ ] Tabela miejsc w `README.md` kampanii aktualna.
- [ ] Testy przechodzą.
- [ ] Zmiany na `main`; w zakładce Actions zielone ✓; w aplikacji nowa data „MAPA v…”.
- [ ] Widoczność nowych miejsc ustawiona w aplikacji (👁, ◈).
