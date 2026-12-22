# Rozbudowa NotatkiRPG o mapy hybrydowe (rastrowo-wektorowe)

> **Wdrożone 2026-12-22:** mapy z obrazkiem JPG albo PNG i strefami kliknięcia, według
> rekomendacji i decyzji z rozdz. 18. Przykład: mapa „Wioska” w kampanii „Wzór”.
>
> * **Opis dla użytkownika:** [`dokumentacja/Dodawanie_map_i_miejsc.md`](../dokumentacja/Dodawanie_map_i_miejsc.md);
>   zasady, formaty i limity: [specyfikacja, rozdział 18](../Template/Specyfikacja_rysunku_mapy.md#18-mapy-z-obrazkiem).
> * **Kod:** `narzedzia/przygotuj_mape.py`, `podglad_mapy.cjs`, `przygotuj_obraz.cjs`;
>   `aplikacja/js/mapa.js`, `kampania.js`, `aplikacja/css/slate.css`; testy: `testy/test_obrazy.py`,
>   `testy/e2e/mapy_z_obrazkiem.cjs`.
> * **Zmiany względem projektu:** użytkownik zdecydował „nie poprawiaj samego obrazka. nie
>   dorysowuj tam elementów”, więc jego obrazek (6198 × 2706 px) użyto bez zmian. Dlatego
>   granice są wyższe niż w rozdz. 11.4: dłuższy bok 8192 px (było 4096), 16,8 mln pikseli
>   (było 12 mln). Miejsca wskazał opisem, a nie numerami na kopii, i zlecił ich zaznaczenie
>   agentowi. Miejsce do odkrycia na Wiosce to sama strefa, bez osobnego obrazka.
> * **Naprawiono też** C2 z dodatku C. C3 zostaje bez zmian.
> * **Niesprawdzone:** prawdziwe telefony i tablety (test użytkownika, krok 8 z rozdz. 16) i
>   prawdziwa baza. Przeglądarka testowa to tylko Chromium.
>
> Dalsza część opisuje stan i plan **sprzed wdrożenia**.

**Data analizy:** 2026-12-16; sprawdzenie, uzupełnienie i decyzje użytkownika: 2026-12-22  
**Status:** wdrożone 2026-12-22 (notka wyżej).  
**Stan odniesienia:** commit [d7105d2](https://github.com/CuteLittleGoat/NotatkiRPG/commit/d7105d2) (kod aplikacji i skryptów bez zmian od [0ad19ae](https://github.com/CuteLittleGoat/NotatkiRPG/commit/0ad19ae7cda9bcfbdf3ff345d283f538271ee972)). Później, 2026-12-22, naprawiono usterkę C1 (dodatek C) — zmienił się `aplikacja/js/kampania.js`.  
**Zakres zgody w czasie pisania analizy:** zmiana wyłącznie niniejszego pliku. Wdrożenie nastąpiło na osobne polecenie użytkownika.

**Jak czytać:**

* **użytkownik** — wystarczą rozdziały [2 (W skrócie)](#2-w-skrócie), [12 (Jak przygotować mapę)](#12-instrukcja-dla-mg--tworzenie-i-aktualizacja-mapy) i [18 (Decyzje i co z nich wynika)](#18-decyzje-użytkownika-i-co-z-nich-wynika);
* **osoba lub agent AI, który będzie wdrażać** — całość; plan zmian w kodzie jest w rozdziale 10, kolejność prac w 16, a wyniki prób i sprawdzone fragmenty kodu w dodatkach A i B.

## 1. Polecenie użytkownika

> Czy jest możliwość, żeby mapą był obrazek a klikalne elementy były jakoś na niego nałożone? Przykładowo mam odręcznie rysowaną mapę wioski. Chciałbym, żeby gracze widzieli ten obrazek, ale mogli klikać wybrane przeze mnie elementy.

Polecenie utworzenia analizy:

> Masz moją jednorazową zgodę na utworzenie pliku MD zawierającego analizę. Zapisz ją jako Analizy/RozbudowaOMapyHybrydowe.md
>
> Napisz bardzo dokładną dokumentację jaki ma być efekt końcowy, co trzeba zmienić w kodzie, jakie są zagrożenia, co należy sprawdzić, jakie testy przeprowadzić itd.
>
> Plik z analizą może być bardzo dokładny i szczegółowo opisywać problem.
> Jeżeli potrzebujesz jeszcze jakiś odpowiedzi na pytania doprecyzowujące to zadaj je przed utworzeniem pliku.

Dodatkowe polecenie: „Plik wrzuć na Main”.

Polecenie sprawdzenia i uzupełnienia (2026-12-22):

> Będziesz pracować tylko w repo "NotatkiRPG". Całe repo masz do odczytu. Edytować możesz tylko plik Analizy/RozbudowaOMapyHybrydowe.md
>
> Sprawdź analizę Analizy/RozbudowaOMapyHybrydowe.md - w razie potrzeby dopisz do pliku możliwe rozwiązania i ewentualne problemy oraz pytania jakie masz przed wdrożeniem. W tej rozmowie przygotuj tylko plik Analizy/RozbudowaOMapyHybrydowe.md tak, żeby był gotowym plikiem projektowym do rozbudowy aplikacji.

Odpowiedzi na pytania i polecenie ich dopisania (2026-12-22) — odpowiedzi są przytoczone dosłownie w rozdz. 18:

> Dopisz moje odpowiedzi do analizy. Co do formatu mapy to jaki proponujesz? Trzeba będzie gdzieś w dokumentacji też zapisać jakie są obsługiwane (po wdrożeniu).

## 2. W skrócie

**Tak, da się to zrobić.** Mapą może być zwykły obrazek (zdjęcie, skan, rysunek), a wybrane miejsca będą na nim klikalne. Zostało to sprawdzone na działającej próbnej wersji, zrobionej na kopii aplikacji poza repozytorium. W samej aplikacji nic jeszcze nie zmieniono.

Jak to będzie wyglądać:

1. Robisz zdjęcie albo skan mapy wioski i na kopii obrysowujesz miejsca, które mają być klikalne (karczma, kuźnia, studnia…).
2. Agent AI nakłada na obrazek przezroczyste **strefy** w tych miejscach. Skrypt robi z tego mapę dla graczy, tak jak dla obecnych map.
3. Gracz widzi Twój oryginalny obrazek z dyskretnymi narożnikami przy klikalnych miejscach. Kliknięcie otwiera zwykłą kartę miejsca z notatkami.

**Najlepszy format obrazka: JPG, dłuższy bok ok. 2400 pikseli, do 2 MB.** PNG też działa (rozdz. 7.2). Pierwsza mapa powstanie w kampanii „Wzór” z obrazka, który użytkownik wrzuci do folderu `kampanie/Template/` (rozdz. 12.1).

Notatki, indeks, wyszukiwarka, odkrywanie miejsc i pola 👁 / ◈ działają tak samo jak na obecnych mapach. Niczego nie trzeba przerysowywać, a baza danych, logowanie i istniejące mapy się nie zmieniają.

**Rekomendacja:** rozszerzyć istniejący format map (SVG) o osadzone obrazy i jawnie oznaczone przezroczyste strefy. Nie tworzyć drugiej przeglądarki map, osobnego systemu notatek ani nowej bazy.

### 2.1. O czym trzeba pamiętać

* **Zdjęcie z telefonu zwykle zawiera miejsce jego zrobienia (GPS), np. adres domu.** Repozytorium jest publiczne, a raz wrzucony plik zostaje w historii nawet po usunięciu. Dlatego surowego zdjęcia nie wrzuca się do repozytorium: najpierw trzeba je oczyścić (rozdz. 12.1).
* **Ukrycie strefy nie usuwa budynku narysowanego na obrazku.** Jeśli budynek ma się pojawić dopiero po odkryciu, potrzebne są dwa obrazki: mapa bez tego budynku i sam budynek (rozdz. 8.2).
* **Komputer nie rozumie, co jest na obrazku.** Obecna kontrola znajduje dopiski MG w rysunku wektorowym, ale na zdjęciu ich nie zobaczy. Przed publikacją obrazek musi obejrzeć człowiek.
* **Wrzucenie obrazka to jego publikacja.** Zrzut z Google Maps ma ograniczenia, a ilustracji ze znanych światów (np. „Gry o Tron”) nie wolno publikować bez zgody. Bezpieczne źródła są w rozdz. 11.3.
* **Pliki map są publiczne.** Rzeczy „do odkrycia” aplikacja tylko zasłania. Najważniejszych tajemnic nie umieszcza się na mapie dla graczy w żadnej postaci. Tak jest już dziś.

### 2.2. Co zmieniło sprawdzenie z 2026-12-22

Główny pomysł z pierwszej wersji analizy się potwierdził. Próby wykazały jednak kilka błędów i luk. Zostały poprawione w dalszych rozdziałach.

| Co wykazała próba | Skutek, gdyby tego nie zmienić | Przyjęte rozwiązanie |
|---|---|---|
| Zalecany rozmiar mapy „1 jednostka = 1 piksel obrazka” (2400 × 1600) jest zły | mapa otwierałaby się mocno przybliżona: na telefonie widać 20% szerokości zamiast 41%, na komputerze 51% zamiast 100%, a znaczniki byłyby o połowę mniejsze | dłuższy bok mapy **1000–1600 jednostek**, niezależnie od liczby pikseli (rozdz. 7.1) |
| Dzisiejszy skrypt map przepuszcza obrazek bez słowa ostrzeżenia, a aplikacja go usuwa | puste, ciemne tło i kolorowe plamy zamiast mapy, bez żadnego komunikatu | sprawdzanie obrazów w skrypcie i czytelny błąd w aplikacji (rozdz. 10) |
| W kolorach zielonym, bursztynowym i czerwonym niezmieniony obrazek wygląda źle | jasny papier pod liniami ekranu, narożniki i napisy prawie niewidoczne | cały obszar mapy z obrazkiem zawsze w kolorach oryginału; kolor zmienia tylko interfejs wokół (rozdz. 9.3, decyzja 2) |
| Miejsce będące samą strefą, odkryte, ale jeszcze nieklikalne, niczego graczowi nie pokazuje | napis „Nowe odkrycie”, a na mapie nic się nie zmienia | krótki obrys przy odkryciu; takie miejsce od razu klikalne (rozdz. 8.1, decyzja 4) |
| Inkscape zapisuje strefy inaczej, niż zakładano: gubi oznaczenie przy „Obiekt w ścieżkę”, używa milimetrów i dodaje przesunięcia warstw | poprawnie narysowana mapa byłaby odrzucana albo strefy byłyby przesunięte | ścieżki i przesunięcia obsługiwane od pierwszej wersji (rozdz. 7.3) |
| Przezroczysty obrazek łapie kliknięcia całym prostokątem | niewidoczny róg jednego budynku zasłania drugi | klikalne są tylko strefy, nigdy obrazek (rozdz. 7.3) |
| Obawa, że osadzony obrazek zwiększa pobieranie o 1/3, nie potwierdziła się | — | GitHub Pages wysyła mapy skompresowane; narzut praktycznie znika (rozdz. 6) |
| Przy okazji: aplikacja przy wolnym łączu mogła przez chwilę pokazać graczowi zasłonięte miejsce | możliwe zdradzenie niespodzianki, niezależnie od nowych map | **naprawione 2026-12-22** jako osobna, mała poprawka (dodatek C, decyzja 7) |

## 3. Zakres analizy i źródła

| Źródło | Znaczenie |
|---|---|
| [AGENTS.md](../AGENTS.md) | Zasady pracy, bezpieczeństwo, ochrona mechaniki dotyku, wymagania testów. |
| [README.md](../README.md) | Ogólny model aplikacji, role, logowanie, konfiguracja, ograniczenia i dane. |
| [kampanie/README.md](../kampanie/README.md) | Manifest, konwencja rysunków, miejsca i pliki generowane. |
| [Template/Specyfikacja_rysunku_mapy.md](../Template/Specyfikacja_rysunku_mapy.md) | Kontrakt SVG, m.in. pkt 5.4 i 5.8, lista dozwolonych elementów. |
| [narzedzia/przygotuj_mape.py](../narzedzia/przygotuj_mape.py) | Odczyt rysunku, filtrowanie materiału MG, geometria, generowanie map i motywów. |
| [aplikacja/js/mapa.js](../aplikacja/js/mapa.js) | Wczytanie, oczyszczanie SVG, strefy, dekoracje, gesty, wybór i widoczność. |
| [aplikacja/css/slate.css](../aplikacja/css/slate.css) | Wygląd map, stref i wskaźników, widoczność oraz interakcja. |
| [aplikacja/js/kampania.js](../aplikacja/js/kampania.js) | Połączenie manifestu, stanu, mapy, kart miejsc i zdarzeń. |
| [aplikacja/js/stan.js](../aplikacja/js/stan.js), [odkrycia.js](../aplikacja/js/odkrycia.js) | Widoczność, klikalność, stan domyślny i zmiany w trakcie sesji. |
| [aplikacja/js/dane.js](../aplikacja/js/dane.js), [firebase/firestore.rules](../firebase/firestore.rules) | Dane i aktualizacje w czasie rzeczywistym; zakres, którego nie trzeba rozszerzać. |
| [aplikacja/js/indeks.js](../aplikacja/js/indeks.js), [notatki.js](../aplikacja/js/notatki.js), [panel.js](../aplikacja/js/panel.js), [admin.js](../aplikacja/js/admin.js) | Istniejące widoki do ponownego wykorzystania. |
| [narzedzia/podglad_mapy.cjs](../narzedzia/podglad_mapy.cjs) | Generowanie podglądów PNG i widok na start. |
| [testy/README.md](../testy/README.md), [testy/test_przygotuj_mape.py](../testy/test_przygotuj_mape.py), [testy/e2e/uruchom.cjs](../testy/e2e/uruchom.cjs), [testy/jednostkowe.mjs](../testy/jednostkowe.mjs) | Plan regresji i nowe scenariusze testowe. |

Pierwsza wersja analizy (2026-12-16) powstała wyłącznie z czytania kodu. Podczas sprawdzenia 2026-12-22:

* uruchomiono wszystkie obecne testy poza testem reguł bazy (projekt nie zmienia reguł) — wszystkie przeszły;
* zbudowano działającą próbną wersję (skrypt map, `mapa.js`, `kampania.js`, `slate.css`) **na kopii poza repozytorium** i sprawdzono ją na wymyślonej mapie wioski oraz na wszystkich obecnych testach i mapach;
* sprawdzono zachowanie obrazów w silnikach Chromium, Firefox i WebKit (silnik Safari) oraz pliki zapisywane przez Inkscape 1.2.2.

Wyniki są w [dodatku A](#dodatek-a-wyniki-prób-2026-12-22). Nie łączono się z prawdziwą bazą. Nie użyto prawdziwego telefonu ani tabletu. Przed implementacją trzeba sprawdzić, czy kod nie zmienił się od stanu odniesienia.

## 4. Definicje i cel końcowy

### 4.1. Rodzaje map

* **Wektorowa** — dotychczasowy rysunek SVG, którego budynki, napisy, drogi i symbole są opisane kształtami. Nadal ma działać bez zmian.
* **Rastrowa** — obraz składający się z pikseli, np. zdjęcie, skan lub ilustracja PNG/JPG.
* **Hybrydowa** — dokument SVG zawierający co najmniej jeden osadzony obraz rastrowy i opcjonalnie wektory. Klikalne miejsca są reprezentowane przez istniejące grupy SVG.
* **Strefa interaktywna (hitbox)** — geometryczny obszar SVG przypisany do miejsca, niekoniecznie widoczny jako osobna grafika.
* **Jawne tło** — obraz, który gracz może zobaczyć w całości niezależnie od aktualnego stanu miejsc.
* **Warstwa ujawniana** — dodatkowa grafika (wektorowa lub rastrowa) należąca do konkretnego miejsca, niewidoczna w aplikacji przed jego odkryciem.
* **Materiał wyłącznie dla MG** — treść, której nie wolno umieścić w wygenerowanych mapach graczy. Nie jest tym samym co miejsce do odkrycia.

### 4.2. Doświadczenie gracza

Gracz otwiera kampanię, wybiera zakładkę z mapą wioski i widzi ilustrację bez potrzeby włączania specjalnego trybu. Może przybliżać, oddalać i przesuwać ją identycznie jak obecne mapy. Kliknięcie albo stuknięcie wybranego obiektu otwiera istniejącą kartę miejsca. Kliknięcie pustego tła nie otwiera karty.

Gracz nie musi rozumieć formatu SVG ani odróżniać map wektorowych od hybrydowych. Obie występują obok siebie w jednej kampanii i korzystają ze wspólnego indeksu. Jeżeli miejsce prowadzi do mapy szczegółowej, przejście działa tak jak dotychczas. Edytor może dodawać, zmieniać i usuwać notatki zgodnie ze swoją rolą; Gracz je czyta, a Admin nie uzyskuje automatycznie prawa do edycji wpisów graczy.

### 4.3. Doświadczenie admina i autora mapy

Mapa powstaje poza aplikacją: autor wskazuje miejsca na obrazku, a strefy nakłada agent AI (albo autor w Inkscape) — rozdz. 12. Admin korzysta ze znanych pól 👁 (widoczność) i ◈ (klikalność), podglądu gracza, wyboru motywu oraz mechanizmu odkrywania. Nie jest potrzebny nowy panel zarządzania współrzędnymi, upload obrazów do Firebase ani edytor map w przeglądarce.

Pierwsza wersja powinna zapewnić:

1. dowolne połączenie jawnego tła i zwykłych kształtów wektorowych;
2. strefy prostokątne, okrągłe, eliptyczne, wielokątne i dowolne ścieżki;
3. kilka stref przypisanych do jednego miejsca, np. budynek i ręcznie narysowany podpis;
4. możliwość umieszczenia zwykłego miejsca wektorowego na obrazku;
5. podświetlenie dostępnej strefy podczas najechania, fokusu klawiaturą i wyboru;
6. dyskretne oznaczenia dostępnych miejsc również bez najechania (ważne na dotyku);
7. wskaźnik notatek oraz odkrywanie w czasie rzeczywistym;
8. odrębne warstwy jawne i ujawniane, bez konieczności modyfikowania bazy.

### 4.4. Poza zakresem

Nie wdrażać przy okazji edytora map w aplikacji, automatycznego rozpoznawania budynków, OCR, wektoryzacji ilustracji, pionków, siatki taktycznej, automatycznego pola widzenia, maskowania pędzlem, dynamicznych świateł, Firebase Storage, nowego logowania, nowych ról ani zmian zasad publikacji repozytorium. Prawdziwe szyfrowanie i serwerowy dostęp do tajnych map to odrębny problem architektoniczny.

## 5. Jak działa obecny mechanizm i gdzie jest blokada

### 5.1. Format i proces przygotowania

Manifest określa pliki map graczy oraz ich źródło: `mapy[].zrodlo.plik` i `mapy[].zrodlo.obszar`. Skrypt przygotowania odczytuje rysunek SVG, usuwa `tylko-mg`, wycina obszar, sprawdza oznaczenia, usuwa tytuły i style źródłowe, przygotowuje motywy oraz generuje `mapa_*.svg`. Identyfikator `data-element` odpowiada identyfikatorowi z manifestu. `data-nalezy-do` przypisuje grafikę leżącą poza grupą miejsca. Skrypt nie powinien samowolnie dopisywać miejsc do manifestu.

Specyfikacja (tabela elementów SVG, ok. wiersza 595 w analizowanym stanie) wprost zabrania `<image>`. W przeglądarce funkcja `oczysc(korzen)` w `mapa.js` (ok. 658–669) usuwa atrybuty `href`/`xlink:href`, jeżeli nie zaczynają się od `#`. Dotyczy to zarówno URL obrazów zewnętrznych, jak i obrazów w formie data URI. W konsekwencji sam import skanu do SVG i uruchomienie skryptu nie wystarczy: obraz straci odwołanie podczas wczytywania do aplikacji. Próba to potwierdziła i pokazała, że **nikt o tym nie ostrzega**: skrypt kończy się powodzeniem, a gracz widzi puste tło.

Python już zna `image` w `ZNACZNIKI_GRAFIKI` oraz potrafi uwzględnić prostokąt obrazu w obliczeniach geometrii (podobnie jak `rect`). Nie jest to jednak kompletna ani bezpieczna obsługa rastra. Brakuje kontraktu formatu i walidacji zawartości obrazu.

### 5.2. Interakcja

`PrzegladarkaMapy.wczytaj(adres, stany)` parsuje XML, oczyszcza SVG, importuje do dokumentu, odczytuje `viewBox`, rejestruje wszystkie `data-element` i `data-nalezy-do`, nadaje stan przed dołączeniem do DOM, a następnie podłącza gesty.

`przygotujDekoracje()` (ok. 112–184) tworzy przezroczyste strefy wzdłuż linii i pod napisami, wylicza prostokąty obrysów przez `getBBox()`, zapewnia minimalną strefę dla małych obiektów, rysuje narożniki wokół największych podpisów i kropkę notatek. Bez tekstowego podpisu miejsce może działać, ale obecnie nie otrzyma narożników wokół obszaru; kropka trafia w róg obwiedni grupy. Dlatego nie wystarczy użyć przypadkowego przezroczystego prostokąta. Potrzeba jawnej konwencji określającej, który kształt jest strefą i jak wyświetlać jego dekoracje.

CSS stosuje `pointer-events: none` na warstwie rysunku, a `pointer-events: auto` i kursor dłoni dla dostępnego miejsca. Strefy generowane przez aplikację mają przezroczyste wypełnienie. Klasy `el-niewidoczny`, `el-zasloniety`, `el-dostepny`, `el-nieklikalny`, `el-ma-notatki` oraz `wybrany` sterują prezentacją.

### 5.3. Dane

`Stan` oblicza dostępność na podstawie manifestu, mapy, roli i dokumentu `kampanie/{id}/ustawienia/mapy`. Odkrywanie i zasłanianie nie zależy od sposobu narysowania obiektu. Istniejące pola `elementyWidoczne.{id}` oraz `elementy.{id}` wystarczą. Zmiana id zerwałaby powiązania notatek, dlatego identyfikatory należy zachowywać również podczas zamiany mapy wektorowej na hybrydową.

**Wniosek:** mechanika potrzebna do kliknięć, synchronizacji i kart miejsc już istnieje. Rozbudować należy format rysunku i renderowanie, nie logikę biznesową.

## 6. Warianty techniczne i wybór

| Wariant | Zalety | Wady | Nakład | Ocena |
|---|---|---|---|---|
| A. SVG z osadzonym obrazem (data URI) i strefami SVG | Jeden układ współrzędnych, jeden plik mapy dla graczy, obecny skrypt i podgląd, brak dodatkowych zapytań | Plik mapy na dysku większy o ok. 1/3 od obrazu; obrazy utrudniają przegląd zmian w Git | średni | **Wybrany** |
| B. Mapa dla graczy wskazuje osobny PNG/JPG | Mniejszy SVG, osobna pamięć podręczna obrazu | Rozwiązywanie ścieżek względem pliku mapy, sprawdzanie adresów, wersje dwóch plików, ryzyko pozostawienia materiału MG w osobnym pliku | większy | Przyszła optymalizacja, tylko jeśli będzie potrzebna |
| C. HTML `img` + nałożony SVG albo canvas | Prosty obraz jako osobny zasób | Dwie warstwy do synchronizowania przy przybliżaniu i gestach; ryzyko zepsucia dotyku na tabletach | duży | Odradzany |
| D. Współrzędne w osobnym pliku JSON | Łatwy import prostych punktów | Nowy format do utrzymania, trudne złożone obrysy, i tak potrzebne rysowanie | średni | Odradzany |
| E. Wektoryzacja całego skanu | Działa w obecnym formacie | Niszczy wygląd rysunku, tysiące ścieżek | duży | Odradzany |

**Wariant A, doprecyzowany po próbach: obraz osobno w źródle, osadzony w wyniku.**

* **Źródło** (robi autor lub agent): lekki `Rysunek_wioska.svg` ze strefami, a obok niego plik `Obraz_wioska.jpg`. W rysunku jest tylko nazwa pliku: `href="Obraz_wioska.jpg"`. Dzięki temu rysunek daje się normalnie czytać i poprawiać (agent AI nie musi wczytywać megabajtów zakodowanego obrazu), a obrazek można podmienić bez ruszania stref.
* **Wynik** (robi skrypt): `mapa_wioska.svg` z obrazem zawsze osadzonym i oczyszczonym. Aplikacja niczego nie dociąga z innych adresów.
* Obraz już osadzony w rysunku (tak zapisuje go Inkscape z opcją „osadź”) też jest przyjmowany.

Obawa o rozmiar okazała się nieistotna: osadzenie zwiększa plik o 33%, ale po kompresji wynik ma 92–101% wielkości samego obrazu, a GitHub Pages wysyła mapy skompresowane (sprawdzone na działającej stronie). Wariantów A i B nie należy wdrażać równolegle.

Etapy wdrożenia opisuje rozdz. 16. Warstwy odkrywane (osobny obrazek budynku) używają tego samego mechanizmu co tło, więc nie wymagają osobnego etapu, tylko osobnego sprawdzenia.

## 7. Kontrakt formatu SVG

To jest opis formatu do przeniesienia do `Template/Specyfikacja_rysunku_mapy.md` przy wdrożeniu. Wszystko poza punktami oznaczonymi „nie było w próbie” działało w próbnej wersji.

### 7.1. Współrzędne i wymiary

**Dłuższy bok mapy ma 1000–1600 jednostek, niezależnie od liczby pikseli obrazu.** Obraz 2400 × 1600 px wstawia się jako prostokąt 1200 × 800 jednostek; na jednostkę przypadają wtedy 2 piksele i obraz pozostaje ostry po przybliżeniu. Taką skalę mają wszystkie obecne mapy i na nią ustawione są stałe w `mapa.js` (widok startowy 0,8–1 px na jednostkę, najmniejsza strefa 30 jednostek, kropka notatek o promieniu 4,5 jednostki).

Porównanie widoku startowego tej samej ilustracji — jaka część szerokości mapy jest widoczna:

| Ekran | viewBox 1200 × 800 (dobrze) | viewBox 2400 × 1600 (źle) |
|---|---|---|
| komputer 1280 × 800 | 100% | 51% |
| komputer 1920 × 1080 | 100% | 84% |
| iPad Mini | 64% | 40% |
| iPhone 13 | 41% | 20% |

Zasady:

* jeden rysunek hybrydowy na zakładkę; `zrodlo.obszar` = cały `viewBox` rysunku, tło wypełnia kadr;
* skrypt odrzuca mapę z obrazem, której dłuższy bok jest poza 800–2000 jednostek, i mówi, co poprawić. Map czysto wektorowych ta kontrola nie dotyczy;
* **obraz nie wystaje poza kadr** (tolerancja 1 jednostka): przycięcie mapy nie usuwa pikseli z pliku, więc to, co „poza mapą”, i tak trafiłoby do publicznego pliku. Taką kontrolę trzeba dodać — nie było jej w próbie;
* proporcje prostokąta i obrazu zgodne z dokładnością do 1%; większe rozciągnięcie to błąd z podaniem obu wymiarów;
* współrzędne stref podaje się w jednostkach mapy — nigdy w pikselach ekranu ani w pikselach obrazu. Przelicznik: jednostki = piksele obrazu × (szerokość mapy ÷ szerokość obrazu).

### 7.2. Obraz jako element SVG

**Obsługiwane formaty obrazów** — ta tabela trafi do dokumentacji (rozdz. 13):

| Format | Na mapie | Uwagi |
|---|---|---|
| **JPG / JPEG** | **tak — zalecany** | zdjęcia, skany, ilustracje; najmniejszy plik i najszybsze otwieranie |
| **PNG** | **tak** | zrzuty ekranu, rysunki kreskowe i obrazki z przezroczystym tłem; duże zdjęcie w PNG otwiera się ok. 4 razy dłużej niż JPG |
| WebP, AVIF, GIF, BMP | nie wprost | narzędzie z rozdz. 10.7 zamienia je na JPG (sprawdzone) |
| HEIC (zdjęcia z iPhone'a) | nie | zapisać w telefonie jako JPG |
| PDF, TIFF, pliki programów graficznych | nie | wyeksportować do JPG lub PNG |
| animacje | nie | z animowanego GIF narzędzie bierze jeden nieruchomy obraz |

Zalecenie: **JPG, dłuższy bok ok. 2400 pikseli** (dobrze działa 1600–3000), do 2 MB, w poziomie, o proporcjach od kwadratu do 16:9. Obrazek mniejszy niż ok. 1500 pikseli będzie nieostry po przybliżeniu.

Zasady zapisu:

* Element `image` z jednym adresem `href` albo `xlink:href`; dwa różne adresy to błąd.
* Adres to **nazwa pliku PNG/JPG leżącego obok rysunku** (`Obraz_wioska.jpg`: litery bez polskich znaków, cyfry, `_`, `-`; bez folderów i `../`) albo obraz osadzony `data:image/png|jpeg;base64,…` (zawijanie wierszy z Inkscape dozwolone).
* Zabronione i odrzucane z komunikatem: adresy internetowe, GIF, SVG jako obraz, WebP, animacje (APNG), JPEG w kolorach do druku (CMYK), pliki uszkodzone lub ucięte, obraz w `defs`, `pattern`, `clipPath`, `mask`, `marker` albo `symbol`.
* WebP i inne formaty nie są przyjmowane wprost: każdy wymagałby osobnego sprawdzania w skrypcie. Zamienia je narzędzie z rozdz. 10.7.
* Zdjęcie obrócone tylko znacznikiem aparatu (EXIF) jest odrzucane. Przeglądarka po usunięciu znacznika pokazałaby je bokiem, a strefy rozjechałyby się z rysunkiem. Obrót utrwala narzędzie z rozdz. 10.7.
* Skrypt zostawia przy obrazie tylko: `x`, `y`, `width`, `height`, `transform`, `opacity`, `class`. Wynik ma zawsze `preserveAspectRatio="none"` i `href="data:image/…"`.
* Skrypt ostrzega (bez zatrzymywania), gdy na jednostkę mapy przypada mniej niż 1,3 piksela obrazu — mapa będzie nieostra po przybliżeniu. Nie było tego w próbie.
* Tło leży na samym spodzie, poza grupami miejsc. Obraz do odkrycia leży w grupie swojego miejsca albo w grupie z `data-nalezy-do`.

### 7.3. Strefy klikalne

Nowy znacznik `data-strefa="true"` na kształcie leżącym wewnątrz `<g data-element="…">`.

* Dozwolone kształty: `rect`, `circle`, `ellipse`, `polygon` **i `path`**. Ścieżka jest konieczna: polecenie „Obiekt w ścieżkę” w Inkscape zamienia w nią koła i wielokąty. Niedomknięta ścieżka jest dozwolona — przeglądarka domyka jej wnętrze sama.
* Jedna lub więcej stref na miejsce, np. budynek i podpis. Wszystkie otwierają tę samą kartę.
* **Gdy miejsce ma strefy, klikalne są tylko one.** Obrazek i ozdoby nie przejmują kliknięć: próba wykazała, że przezroczysty PNG łapie je całym prostokątem. Miejsca bez `data-strefa` działają jak dotychczas.
* **Pierwsza strefa jest główna**: na niej centruje się widok z indeksu i przy niej stoi jedna kropka notatek.
* Autor może rysować strefy dowolnym kolorem pomocniczym. Skrypt zostawia sam kształt i ustawia `fill="transparent" stroke="none"`. Wyjątek: czerwona linia przerywana zatrzymuje skrypt, bo oznacza materiał MG.
* Przekształcenia (`transform`) strefy i warstw są obsługiwane: Inkscape dodaje je stale, a ręczne „prostowanie” byłoby źródłem błędów.
* Skrypt odrzuca strefę poza grupą miejsca, na niedozwolonym elemencie, mniejszą niż 2 × 2 jednostki, ze środkiem poza mapą albo z błędnymi liczbami. Wielokąt musi mieć co najmniej 3 różne punkty i niezerowe pole. (Dwie ostatnie kontrole trzeba dopisać: próbna wersja przepuściła współrzędną „nan” i wielokąt będący kreską.)
* Strefy mniejsze niż 30 jednostek aplikacja poszerza do 30 (ok. 24 px na telefonie), jak dziś małe miejsca. Lepiej od razu rysować większe.
* Kolejność decyduje: duży region wcześniej w pliku, mały budynek później. Miejsce niedostępne dla gracza przepuszcza kliknięcie do tego, co pod nim.
* `<title>` grupy służy tylko raportowi skryptu. Nazwę w aplikacji podaje manifest.

### 7.4. Przykład źródłowy (fikcyjna wioska)

Obok rysunku leży `Obraz_wioska.jpg` (2400 × 1600 px) i `Obraz_wieza.png` (240 × 320 px, przezroczyste tło).

~~~xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <image x="0" y="0" width="1200" height="800" href="Obraz_wioska.jpg"/>

  <g data-element="wioska-karczma">
    <title>Karczma</title>
    <rect data-strefa="true" x="210" y="290" width="95" height="60" fill="#00c8ff"/>
    <!-- druga strefa: odręczny podpis pod budynkiem -->
    <rect data-strefa="true" x="205" y="356" width="105" height="30" fill="#00c8ff"/>
  </g>

  <g data-element="wioska-studnia">
    <title>Studnia</title>
    <circle data-strefa="true" cx="565" cy="395" r="26" fill="#00c8ff"/>
  </g>

  <g data-element="wioska-kuznia">
    <title>Kuźnia</title>
    <polygon data-strefa="true" points="780,320 865,300 895,370 800,390" fill="#00c8ff"/>
  </g>

  <!-- Miejsce do odkrycia z własną grafiką: na Obraz_wioska.jpg wieży nie ma. -->
  <g data-element="wioska-wieza">
    <title>Wieża</title>
    <image x="960" y="120" width="120" height="160" href="Obraz_wieza.png"/>
    <polygon data-strefa="true" points="1020,125 1070,275 970,275" fill="#00c8ff"/>
  </g>

  <!-- Zwykłe miejsce wektorowe na obrazku — jak na obecnych mapach. -->
  <g data-element="wioska-brama">
    <title>Brama</title>
    <rect x="100" y="600" width="40" height="18" fill="#806850"/>
    <text x="120" y="636" font-size="16" text-anchor="middle">Brama</text>
  </g>
</svg>
~~~

Fragment manifestu — bez żadnych nowych pól:

~~~json
{
  "mapy": [
    {
      "id": "wioska",
      "nazwa": "Wioska",
      "plik": "mapa_wioska.svg",
      "kolor": "oryginalny",
      "widocznaDomyslnie": true,
      "zrodlo": { "plik": "Rysunek_wioska.svg", "obszar": "0 0 1200 800" }
    }
  ],
  "kategorie": { "budynki": "Budynki" },
  "elementy": [
    {
      "id": "wioska-karczma",
      "nazwa": "Karczma",
      "aliasy": [],
      "kategoria": "budynki",
      "opis": "Miejscowa karczma.",
      "mapa": "wioska",
      "widocznyDomyslnie": true,
      "dostepnyDomyslnie": true
    },
    {
      "id": "wioska-wieza",
      "nazwa": "Wieża",
      "aliasy": [],
      "kategoria": "budynki",
      "opis": "Stara wieża.",
      "mapa": "wioska",
      "widocznyDomyslnie": false,
      "dostepnyDomyslnie": true
    }
  ]
}
~~~

Aplikacja sama rozpoznaje mapę hybrydową po zawartości pliku. Znacznik „to jest mapa hybrydowa” w manifeście nie jest potrzebny.

### 7.5. Kolejność warstw

Od spodu do góry:

1. jawne tło (obraz);
2. jawne wektory i duże regiony;
3. grafika do odkrycia w grupach miejsc;
4. strefy (duże przed małymi);
5. oznaczenia dodawane przez aplikację (narożniki, obrysy, kropki).

Grafikę wymagającą innej kolejności umieszcza się w grupie z `data-nalezy-do`. Nie dodawać osobnej warstwy HTML ani niezależnego skalowania.

## 8. Widoczność, klikalność i odkrywanie

### 8.1. Tabela stanów dla gracza

| 👁 widoczne | ◈ klikalne | Grafika miejsca należąca do grupy | Strefa, karta i indeks |
|---|---|---|---|
| Nie | Nie | Niewidoczna | Niewidoczne, brak fokusu i interakcji |
| Nie | Tak (niespójne dane) | Niewidoczna | Nadal niedostępne — widoczność ma pierwszeństwo |
| Tak | Nie | Widoczna | Brak wskazówek i kliknięć, karta niedostępna z indeksu |
| Tak | Tak | Widoczna | Aktywna strefa, oznaczenie i karta |

**Miejsce będące samą strefą** (bez własnej grafiki) w stanie „Tak / Nie” niczym się nie wyróżnia, bo nie ma czego pokazać. Dlatego:

* w manifeście takie miejsce do odkrycia ma zwykle `"widocznyDomyslnie": false` i `"dostepnyDomyslnie": true` — po odkryciu jest od razu klikalne;
* w chwili odkrycia jego obrys świeci przez kilka sekund, także bez ◈;
* ponowne zasłonięcie odznacza też ◈ (tak działa to dziś), więc przy kolejnym odkryciu admin zaznacza oba pola.

W każdym z tych stanów wspólne jawne tło pozostaje niezmienione. Admin widzi wszystkie miejsca dostępne do zarządzania (także nieklikalne i zasłonięte), z odróżnialnymi dekoracjami zgodnymi z dotychczasową konwencją. Podgląd gracza ma rzeczywiście odtwarzać stan gracza, nie tylko zmieniać kolory.

### 8.2. Trzy różne przypadki

**A. Budynek jawny od początku, karta ujawniana później.** Budynek jest częścią tła. MG może zaznaczyć strefę, ale ustawić 👁 i/lub ◈ na nie. Gracz zobaczy budynek, lecz nie otrzyma wskazówki, że istnieje przypisana karta. Po odkryciu pojawi się oznaczenie strefy i ewentualnie dostęp do karty. Nie obiecywać, że budynek zniknie.

**B. Budynek pojawia się na mapie dopiero po odkryciu.** Przygotować tło bez budynku, a w osobnym obrazie (np. przezroczysty PNG) umieścić wyłącznie grafikę budynku. Położyć ją dokładnie w miejscu docelowym, wewnątrz grupy miejsca lub w `data-nalezy-do`. Skrypt zachowuje tę warstwę, aplikacja ukrywa ją przed odkryciem. Po zasłonięciu znów widoczne jest naturalne tło. Ta sama technika pozwala na stopniowe odsłanianie fragmentów herbu, planu budynku lub mapy terenu. Nie jest to mechanizm ochrony tajemnic przed osobą czytającą pliki.

**C. Prawdziwy sekret MG.** Nigdy nie umieszczać go w jawnych pikselach ani warstwach przeznaczonych do odkrycia, jeśli gracz nie powinien móc pobrać go z publicznych plików. Oznaczenie osobnego elementu jako `tylko-mg` pozwala usunąć go z wygenerowanego SVG; źródłowy rysunek i jego historia nadal mogą być dostępne w repozytorium. Zgodnie z obecną polityką repozytorium nie zmieniać zasad publikacji w ramach tego zadania. Materiał wymagający rzeczywistej poufności przechowywać poza publicznym repozytorium.

### 8.3. Dlaczego nie domyślna maska na wspólnym obrazie?

Zasłonięcie prostokątem nie usuwa pikseli z pliku i może pozostawić widoczne brzegi, napisy, drogi lub sam kształt maski, zdradzając lokalizację tajemnicy. Ukrycie odkrywanego elementu i pokazanie maski wymaga odwróconej logiki stanu, której `data-nalezy-do` dziś nie zapewnia. Nie wprowadzać odwróconych masek w pierwszej wersji. Jeżeli użytkownik zechce dodatkowo maskować istniejące fragmenty bez edycji obrazu, zaprojektować osobny wariant z wyraźnie opisanym ograniczeniem: maska to kosmetyka, nie zabezpieczenie.

### 8.4. Synchronizacja

Zachować istniejące potwierdzenie odkrycia, anulowanie, pojedynczy zapis przy zasłanianiu, przyciski zbiorcze nieodkrywające nowych miejsc, przywracanie domyślnych i reakcję innych otwartych kart na zmianę. Przy odkryciu powinien migać lub podświetlać się znacznik strefy także wtedy, gdy jej wypełnienie jest całkowicie przezroczyste. Nie migać całym tłem. Jeżeli wybrany element przestanie być dostępny, zamknąć/odświeżyć jego kartę zgodnie z obecnym zachowaniem i wyłączyć fokus. Nie odsłaniać miejsc w oczekiwaniu na ustawienia z Firestore; stan miejsc policzyć dopiero po odczytaniu obrazu, tuż przed wstawieniem mapy (rozdz. 10.2). Obecna aplikacja nie czeka na ustawienia z bazy — opis i rozwiązanie w dodatku C.

## 9. Wygląd i ergonomia

### 9.1. Oznaczenia miejsc

| Wariant | Co widzi gracz | Zalety | Wady |
|---|---|---|---|
| **a. Narożniki stale, pełny obrys przy wskazaniu i wyborze** (wybrany przez użytkownika) | dyskretne narożniki przy każdym dostępnym miejscu, obrys kształtu po najechaniu, zaznaczeniu klawiaturą albo wyborze | obrazek prawie nietknięty, na telefonie widać, co da się kliknąć; tak samo wyglądają obecne mapy | przy bardzo gęstych miejscach narożniki się zbliżają |
| b. Pełny obrys stale | cienka linia wokół każdego dostępnego miejsca | najbardziej czytelne | mocno zmienia wygląd odręcznej mapy |
| c. Nic, dopóki gracz nie najedzie | sam obrazek | obrazek nietknięty | na telefonie nie ma najeżdżania — gracz musi zgadywać; odradzany |

Wariant a działał w próbnej wersji. Szczegóły:

* narożniki i obrys dostaje każda strefa, a kropkę notatek tylko pierwsza;
* obrys powtarza rzeczywisty kształt strefy i ma stałą grubość przy każdym przybliżeniu;
* aplikacja nie dopisuje nazw na obrazku. Nazwa jest w karcie, indeksie i opisie dla czytników ekranu;
* oznaczenia admina (miejsca zasłonięte i nieklikalne) wyglądają jak na obecnych mapach. Kolor nie jest jedyną wskazówką.

### 9.2. Wskaźniki notatek i dostępność

Jedna kropka na miejsce przy głównej strefie. Kropka nie jest osobnym celem kliknięcia. Zachować `role="button"`, `tabindex="0"`, `aria-label` z manifestu i otwieranie klawiszami Enter i Spacja. Element ukryty lub niedostępny nie może być osiągalny klawiszem Tab. Fokus musi być czytelny na jasnym i ciemnym obrazie. Indeks pozostaje drugą drogą do każdego miejsca, także dla osób, którym trudno trafić w małą strefę.

### 9.3. Kolory (motywy)

**Decyzja użytkownika: na mapie z obrazkiem kolor zmienia tylko interfejs.** Obrazek, strefy i wektory narysowane na nim mają zawsze oryginalne kolory. Zielony, bursztynowy lub czerwony zmienia ekran wokół: pasek, przyciski, indeks i kartę.

Dziś kolor wybrany dla mapy zmienia cały ekran jej zakładki razem z rysunkiem. Samo pozostawienie obrazka bez zmian nie wystarcza: w pierwszej próbie linie ekranu przebarwiały papier, a jasne narożniki i napisy prawie na nim znikały. Trzeba więc zostawić w oryginale cały obszar mapy:

* skrypt nie dodaje mapie z obrazem kolorów motywów (klas `ds-…`); w pliku są tylko kolory rysunku;
* aplikacja oznacza taką mapę klasą `z-obrazem`, a style dają jej te same znaczniki co w „kolorach oryginału” (malinowe narożniki, czytelne i na jasnym, i na ciemnym tle) i wyłączają linie ekranu;
* lista kolorów mapy w zakładce Admin zostaje. Obok niej jedno zdanie: „Na mapach z obrazkiem kolor zmienia tylko ekran wokół mapy”.

Sprawdzone w próbie: wycinek ekranu z mapą jest co do piksela identyczny przy czterech ustawieniach koloru, a kolor interfejsu się zmienia. Obecne mapy wektorowe działają bez zmian.

Warianty odrzucone: przemalowanie obrazka filtrem (działało, ale mogło spowolnić tablet, a zrzutu z Google Maps nie wolno przebarwiać) oraz usunięcie wyboru koloru dla takich map (wymagałoby nowego pola w manifeście).

## 10. Szczegółowy plan zmian w kodzie

Nazwy nowych funkcji i klas pochodzą z próbnej wersji i można je przyjąć bez zmian. Zasady: polskie identyfikatory bez znaków diakrytycznych, czysty JS, biblioteka standardowa Pythona, bez kroku budowania i bez nowych bibliotek. Sprawdzone fragmenty kodu są w [dodatku B](#dodatek-b-sprawdzone-fragmenty-kodu).

Zmieniane pliki aplikacji i narzędzi:

| Plik | Zmiana | Rozmiar w próbie |
|---|---|---|
| `narzedzia/przygotuj_mape.py` | sprawdzanie, czyszczenie i osadzanie obrazów; strefy | ok. 210 wierszy |
| `aplikacja/js/mapa.js` | wyjątek dla osadzonych obrazów, odczyt przed pokazaniem, oznaczenia stref, klasa `z-obrazem` | ok. 90 wierszy |
| `aplikacja/js/kampania.js` | świeży stan miejsc, ponowienie po błędzie, klasa `z-obrazem` | ok. 6 wierszy |
| `aplikacja/css/slate.css` | kliknięcia w strefy, obrys, oryginalne kolory mapy z obrazem | ok. 35 wierszy |
| `aplikacja/js/admin.js` | jedno zdanie przy liście kolorów (rozdz. 9.3) | do napisania |
| `narzedzia/podglad_mapy.cjs` | błąd przy uszkodzonym obrazie, `--strefy` | do napisania |
| `narzedzia/przygotuj_obraz.cjs` (nowy) | oczyszczanie zdjęć | ok. 20 wierszy |

### 10.1. narzedzia/przygotuj_mape.py

W `przygotuj_mape()` po `wytnij_obszar()` zachować **dokładnie tę kolejność**:

1. `kontrola_bezpieczenstwa(svg)` — na oryginalnych kolorach. Musi być **przed** czyszczeniem stref: w pierwszej próbie była po nim i czerwona linia przerywana oznaczona jako strefa przechodziła bez błędu. Kontrola pomija treść `data:image/…` w adresie obrazu, żeby nie szukać słów w zakodowanych danych.
2. `przygotuj_strefy(svg, obszar, id)` — zasady z rozdz. 7.3. Liczby odczytywać ściśle: obecna funkcja `liczba()` zamienia tekst „nan” na 0 i błąd przechodzi po cichu.
3. `przygotuj_obrazy(svg, folder, id)` — adres, odczyt pliku, `czysc_png()` / `czysc_jpeg()`, limity, proporcje, położenie w kadrze, osadzenie. Nowy argument `folder` to `plik_zrodla.parent`.
4. Kontrola skali mapy z obrazem (800–2000 jednostek).
5. Dalej bez zmian: `odczytaj_elementy`, `sprawdz_czesci`, usuwanie tytułów i stylów, przemalowanie, przycięcie.

Ponadto:

* `Przemalowanie.przemaluj()` pomija `image` i elementy z `data-strefa`;
* mapa z co najmniej jednym obrazem nie dostaje klas `ds-…` ani reguł motywów — także dla zwykłych wektorów na niej (dodatek B.5);
* obrazy w `tylko-mg` znikają przed sprawdzaniem (jak dotychczas), więc nie są ani odczytywane, ani wymieniane w raporcie;
* `czysc_png()` sprawdza sygnaturę i sumę kontrolną każdego fragmentu, odrzuca animacje, zostawia tylko dane obrazu i profil kolorów, ucina wszystko po końcu obrazu;
* `czysc_jpeg()` przechodzi segmenty pliku, odrzuca CMYK, nietypowe odmiany i obrót EXIF, usuwa EXIF (z GPS), XMP, IPTC i komentarze, ucina dane po końcu obrazu. Pikseli nie dekompresuje;
* raport podaje dla każdego obrazu: rodzaj, wymiary, wielkość, ile bajtów metadanych usunięto, liczbę pikseli na jednostkę; dla mapy: liczbę stref na miejsce. Nigdy nie wypisuje danych obrazu;
* raport przypomina: „Skrypt nie widzi, co jest na obrazku — obejrzyj go przed publikacją”;
* każdy błąd zatrzymuje całość **przed** zapisem któregokolwiek pliku (tak działa już dziś). `--sprawdz` wykonuje te same kontrole.

Warunek odbioru: po zmianie skryptu ponownie wygenerowane mapy kampanii Wzór i Iliac nie różnią się ani jednym znakiem. W próbie tak było.

### 10.2. aplikacja/js/mapa.js — wczytanie

`oczysc()` zachowuje wszystkie obecne zakazy. Jedyny nowy wyjątek: atrybut `href` elementu `image` w przestrzeni nazw SVG, pasujący do `^data:image/(png|jpeg);base64,`. Nie używać ogólnego warunku `startsWith("data:image/")`, bo przepuściłby SVG jako obraz.

Kolejność w `wczytaj()`:

1. pobranie i `oczysc()` jak dotychczas;
2. `await sprawdzObrazy(korzen)` — każdy obraz musi mieć dozwolony adres, mieścić się w limicie i dać się odczytać (`Image.decode()`, limit czasu 20 s). W przeciwnym razie wyjątek: **mapa się nie otwiera**, więc nie ma stref nad pustym tłem;
3. dopiero teraz policzenie stanu miejsc — parametr `stany` może być funkcją. Odczyt obrazu trwa, a w tym czasie admin mógł coś zasłonić;
4. `ustawStany()`, a potem wstawienie na stronę.

Między policzeniem stanu a wstawieniem na stronę nie może być żadnego `await`. Inaczej zasłonięte miejsce mogłoby mignąć.

Kontrola w aplikacji ma być **prosta**: lista dozwolonych adresów, limit i udane odczytanie. Pierwsza wersja analizy proponowała pełne, zdublowane sprawdzanie PNG i JPEG w JavaScripcie. To dużo kodu bez korzyści: kto może podmienić plik mapy w repozytorium, może podmienić także kod aplikacji. Uwaga: ucięty PNG przeglądarki pokazują bez zgłoszenia błędu, więc wykrywa go tylko skrypt.

### 10.3. aplikacja/js/mapa.js — strefy i oznaczenia

W `przygotujDekoracje()` grupa z co najmniej jedną `[data-strefa]` idzie do nowej metody `dekorujStrefy()`. Pozostałe grupy — obecną ścieżką bez zmian. Metoda:

* dodaje grupie klasę `el-ze-strefa`;
* dla każdej strefy liczy obwiednię w układzie grupy, z uwzględnieniem przekształceń strefy i warstw (`getScreenCTM().inverse().multiply(…)`); nie mylić `getBBox()` z `getBoundingClientRect()`;
* tworzy narożniki i `el-obrys` — kopię samej geometrii i macierzy, bez `style`, `href`, `id` i innych atrybutów;
* strefę mniejszą niż `MIN_STREFA` uzupełnia przezroczystym prostokątem;
* z pierwszej strefy bierze środek (do centrowania) i miejsce kropki;
* przy ponownym wywołaniu usuwa poprzednie `el-dekor`, jak dziś; nie generuje NaN.

`ustawStany()` i obsługa gestów pozostają bez zmian. Nie podłączać zdarzeń do obrazów ani stref z osobna. Rozwiązań dotyku wymienionych w `AGENTS.md` nie ruszać.

### 10.4. aplikacja/css/slate.css

* `image` nigdy nie łapie kliknięć; w grupie `el-ze-strefa` łapią je tylko `[data-strefa]` i poszerzenia, z `pointer-events: visibleFill` i tylko gdy miejsce jest dostępne;
* `[data-strefa]` jest przezroczysta w każdym stanie; wygląd zmienia wyłącznie `el-obrys`;
* obrys widoczny przy najechaniu, fokusie, wyborze oraz przez czas klasy `el-odkryte` — także gdy miejsce nie jest klikalne;
* zasłanianie dotychczasowym `visibility: hidden !important`, nie `display: none`;
* mapa z obrazem (`z-obrazem`): malinowe narożniki i brak linii ekranu przy każdym kolorze — przez rozszerzenie dwóch istniejących reguł `.motyw-oryginalny` (dodatek B.5). Bez filtrów.

### 10.5. Pozostałe moduły aplikacji

| Moduł | Zalecenie |
|---|---|
| `kampania.js` | `przygotujMape()`: przekazać `() => stanyElementow(mapa)` zamiast gotowej listy; po błędzie wczytania usunąć mapę z `przegladarki`, żeby ponowne wejście na zakładkę spróbowało jeszcze raz (dziś błąd zostaje do odświeżenia strony). |
| `stan.js` | Bez zmian. |
| `admin.js` | Tylko zdanie „Na mapach z obrazkiem kolor zmienia tylko ekran wokół mapy” przy listach kolorów. |
| `odkrycia.js` | Bez zmian. |
| `indeks.js`, `panel.js`, `notatki.js`, `karty.js`, `formularze.js` | Bez zmian. |
| `dane.js`, `firebase.js`, `kopia.js`, `kopia-format.js`, `firestore.rules` | Bez zmian. Obrazów nie zapisuje się w bazie ani w kopii CSV. |
| `sesja.js`, `logowanie.js`, `start.js` | Bez zmian. |

Uwaga: `Stan.rodzajNotatki` pokazuje notatkę o niedostępnym miejscu jako „bez miejsca”. Zasłonięcie miejsca nie ukrywa więc treści wcześniej zapisanej notatki. To istniejące zachowanie; ewentualna zmiana wymaga osobnej decyzji.

### 10.6. narzedzia/podglad_mapy.cjs

* **Błąd przy uszkodzonym obrazie.** Dziś podgląd uszkodzonej mapy kończy się bez błędu i zapisuje pusty obrazek. Przed zrzutem odczytać wszystkie obrazy (`decode()`), a przy niepowodzeniu wypisać komunikat i zakończyć kodem różnym od zera. Stałe 150 ms czekania w próbie wystarczyło nawet dla obrazu 12 mln pikseli, ale nie daje gwarancji.
* **Nowa opcja `--strefy`**: rysuje na podglądzie obrysy stref z numerem i identyfikatorem miejsca. Użytkownik jednym spojrzeniem sprawdza, czy strefy trafiły w budynki. Bez zmiany pliku SVG. Nie było w próbie.
* `--wycinek`, `--na-start` i cztery motywy zostają. Dla mapy z obrazem wszystkie cztery obrazki wyjdą jednakowe, więc wystarczy `--motywy=oryginalny`. `--na-start` musi ukrywać także obrazy w grupach miejsc.

### 10.7. narzedzia/przygotuj_obraz.cjs (nowe, małe narzędzie)

Zamienia zdjęcie albo skan w obraz gotowy do mapy: utrwala obrót aparatu, zmniejsza dłuższy bok (domyślnie do 2800 px), zapisuje JPG lub PNG bez żadnych metadanych i bez kolorów ukrytych pod przezroczystością. Używa przeglądarki z pakietu Playwright, który projekt już ma do podglądów i testów.

W próbie zdjęcie 4200 × 2800 px z obrotem i współrzędnymi GPS zmieniło się w obraz 1867 × 2800 px, 294 KB, bez GPS. Obrazki WebP, AVIF, GIF, BMP i PNG o wymiarach 2400 × 1600 px zmieniły się w JPG po 225–314 KB. Plików HEIC (domyślny format iPhone'a) narzędzie nie czyta — trzeba zapisać zdjęcie jako JPG.

## 11. Bezpieczeństwo, prywatność i limity

### 11.1. Zasada minimalnego wyjątku

Po wstawieniu mapa staje się częścią strony, a nie biernym obrazkiem. Dopuszczenie dowolnych adresów pozwoliłoby jej wysyłać żądania albo psuć interfejs. Wyjątek dotyczy więc wyłącznie statycznego PNG i JPEG osadzonego w elemencie `image`. Wszystko inne pozostaje zabronione: adresy zdalne, `//host`, `file:`, `blob:`, `javascript:`, `data:text/html`, `data:image/svg+xml`, atrybuty `on*`, elementy aktywne. Odwołania `#id` potrzebne wektorom zostają. Zakaz dotyczy zasobów mapy, nie połączeń aplikacji z Firebase.

W próbie ręcznie podmieniona mapa z obcym adresem obrazu nie otworzyła się i **nie wysłała żadnego żądania**.

### 11.2. Prywatność i spoilery w obrazach

| Zagrożenie | Co robi skrypt | Co musi zrobić człowiek |
|---|---|---|
| GPS, data, model telefonu w zdjęciu | usuwa z mapy dla graczy | **nie wrzucać surowego zdjęcia do repozytorium** — plik źródłowy też jest publiczny i zostaje w historii Git |
| dane po końcu pliku (np. pozostałość przyciętego zrzutu, film z „ruchomego zdjęcia”) | ucina z mapy dla graczy | jak wyżej |
| dopiski MG na obrazku | **nie widzi ich** | wymazać na kopii i zapisać nowy, płaski obraz; obejrzeć w pełnej wielkości |
| treść przycięta kadrem albo zasłonięta maską | nie usuwa jej z pliku (obraz wystający poza kadr odrzuci) | przyciąć sam obraz w programie graficznym |
| kolory ukryte pod przezroczystością PNG | nie usuwa | zapisać obraz narzędziem z rozdz. 10.7 (zeruje je) |
| cudza ilustracja | nie sprawdza | sprawdzić źródło w rozdz. 11.3; kupiony podręcznik nie daje prawa do umieszczenia skanu w publicznym repozytorium |

Późniejsze usunięcie pliku nie usuwa go z historii repozytorium ani z cudzych kopii. Materiał, który musi pozostać tajny, trzyma się poza publicznym repozytorium. Logowanie w aplikacji nie chroni plików na GitHub Pages.

### 11.3. Skąd wziąć obrazek

Repozytorium i strona są publiczne, więc wrzucenie obrazka jest jego publikacją — niezależnie od logowania w aplikacji. To nie jest porada prawna; stan źródeł na 2026-12-22.

| Źródło | Czy można | Na co uważać |
|---|---|---|
| **Własny rysunek, zdjęcie własnej mapy** | tak | wyczyścić z GPS (rozdz. 12.1) |
| **Generatory map Watabou**, np. [Village Generator](https://watabou.github.io/village-generator/) (wioski) — **zalecane dla przykładu** | tak; autor [pozwala](https://watabou.github.io/faq.html) kopiować, zmieniać i używać map dowolnie, bez obowiązku podania źródła | nie sprzedawać samych map |
| **OpenStreetMap** (prawdziwe miejsca) | tak, [pod warunkiem](https://www.openstreetmap.org/copyright) podania źródła „© OpenStreetMap contributors” i licencji | podpis musi być widoczny przy mapie |
| **Google Maps, zrzut ekranu** | z ograniczeniami. [Zasady Google](https://about.google/brand-resource-center/products-and-services/geo-guidelines/) pozwalają zrobić zrzut i dodać własne oznaczenia, ale nie wolno zmieniać kolorów ani usuwać lub przycinać podpisu z prawami autorskimi. Dla stron internetowych wskazują osadzanie mapy Google; o zwykłym zrzucie na stronie nie mówią wprost | zostawić podpis na dole obrazka; przyciąć z ekranu zdjęcie konta i pole wyszukiwania; nie pokazywać okolicy własnego domu |
| **Ilustracja ze znanego świata** (np. „Gra o Tron”) | nie bez zgody właściciela praw — nawet jeśli obrazek jest dostępny w Internecie | odradzane w publicznym repozytorium; podobny klimat da generator albo własny rysunek |

Źródło i warunki użycia obrazka zapisuje się w `README.md` kampanii. Dla mapy przykładowej ma to dodatkowe znaczenie: kampania „Wzór” jest przeznaczona do kopiowania, więc obrazek pójdzie dalej razem z nią.

### 11.4. Limity

| Parametr | Zalecenie dla autora | Twarda granica w skrypcie |
|---|---|---|
| Dłuższy bok obrazu | 1600–3000 px | 4096 px |
| Liczba pikseli jednego obrazu | 4–8 mln | 12 mln |
| Wielkość jednego obrazu | 0,3–2 MB | 5 MiB |
| Suma obrazów na mapę | poniżej 3 MB | 8 MiB |
| Suma pikseli na mapę | jak najmniej | 20 mln |
| Liczba obrazów na mapę | tło + potrzebne warstwy | 32 |

* Granice obowiązują w skrypcie. Aplikacja sprawdza dwie: długość adresu jednego obrazu (7 MiB tekstu, czyli 5 MiB obrazu z zapasem) i 12 mln pikseli. Test porównuje te liczby w obu plikach.
* Obraz przy samej granicy (4200 × 2800 px) działał płynnie w pomiarze na spowolnionym komputerze. Wersja PNG otwierała się ok. 1,8 s, a JPG ok. 0,5 s. **Do zdjęć i skanów używać JPG**; PNG do warstw z przezroczystością.
* Obraz 12 mln pikseli zajmuje w pamięci ok. 48 MB. Dlatego obowiązuje też suma pikseli.
* Skrypt nigdy nie zmniejsza obrazów sam. Mówi, który obraz przekroczył jaki limit i jak go zmniejszyć.
* Limity GitHuba (dokumentacja, 2026-12-22): 25 MiB na plik przy wgrywaniu przez stronę, 100 MiB na plik w ogóle; strona GitHub Pages do 1 GB i ok. 100 GB pobrań miesięcznie. Przy mapach poniżej 3 MB to duży zapas.
* Zmiana `wersjaMapy` zmienia wszystkie pliki map kampanii, więc gracze pobierają je od nowa, a historia Git rośnie o wielkość obrazów. Nie wymaga to działań, ale duże obrazy warto podmieniać rzadko.

### 11.5. Macierz zagrożeń

| Zagrożenie | Skutek | Ochrona i weryfikacja |
|---|---|---|
| Zbyt szeroki wyjątek href | Kod/obce żądania w kontekście aplikacji | Wąska lista dozwolonych adresów w skrypcie i w aplikacji, test przechwycenia żądań |
| Sekrety w pikselach, metadanych, poza kadrem | Ujawnienie wiedzy MG | Oczyszczanie w skrypcie, zakaz wystawania poza kadr, obejrzenie obrazu przez człowieka |
| Surowe zdjęcie z GPS w repozytorium | Ujawnienie adresu autora, nieodwracalne | Oczyszczenie przed wrzuceniem (rozdz. 12.1), narzędzie z rozdz. 10.7 |
| Czerwona linia MG oznaczona jako strefa | Kontrola MG ją pomija | Kontrola przed czyszczeniem stref (rozdz. 10.1), test P23 |
| Błąd dekodowania | Puste tło, strefy „w powietrzu” | Wykryć błąd, nie aktywować mapy, umożliwić ponowienie |
| Bardzo duży obraz lub wiele warstw | Brak pamięci, zacinanie na telefonie | Limity bajtów, wymiarów, sumy pikseli, test urządzeń |
| Niezgodne współrzędne/proporcje | Kliknięcia w niewłaściwe obiekty | Jeden viewBox, kontrola proporcji i test geometryczny |
| Zła skala mapy | Mapa startuje zbyt przybliżona, znaczniki za małe | Kontrola 800–2000 jednostek w skrypcie |
| Nowy skan w innym kadrze | Strefy obok budynków | Podgląd `--strefy` po każdej podmianie obrazu |
| Motyw przemaluje strefę albo wektory na obrazku | Kolorowe pola, jasne napisy na jasnym papierze | Mapa z obrazem bez klas motywów; porównanie czterech ustawień koloru (E18) |
| Ukryte miejsce mignie przy wczytaniu | Spoiler podczas sesji | Stan policzony tuż przed wstawieniem, bez `await` pomiędzy; naprawa z dodatku C |
| Ukryte strefy przejmują kliknięcia | Gracz nie może wybrać jawnego miejsca | Kliknięcia tylko w strefy, test z nakładającymi się strefami i przezroczystym PNG |
| Brak oznaczenia na dotyku | Gracz nie znajduje karty | Narożniki i indeks, test telefonu i klawiatury |
| Zmiana identyfikatorów | Osierocone notatki/ustawienia | Zachować id, test zmiany typu mapy bez migracji |
| Zmiana gestów | Regresja tabletów | Nie przepisywać mechanizmu gestów, pełne e2e |
| Niespójne generowanie | Stare lub częściowo zmienione mapy | Walidacja wszystkich przed zapisem, deterministyczny generator, kontrola aktualności |
| Publiczny obraz chroniony prawem autorskim | Nieuprawniona publikacja, kopiowana dalej z kampanią „Wzór” | Ustalenie źródła przed przygotowaniem mapy (rozdz. 11.3), zapis źródła w README kampanii |

## 12. Instrukcja dla MG — tworzenie i aktualizacja mapy

Po wdrożeniu ta instrukcja trafi do `kampanie/README_Aktualizacja_map.md`. Przykłady są wymyślone.

### 12.1. Najpierw: bezpieczny obrazek

**Jaki plik:** JPG (albo PNG), dłuższy bok ok. 2400 pikseli, do 2 MB. Tabela formatów: rozdz. 7.2. Skąd go wziąć: rozdz. 11.3.

1. Skan albo zdjęcie zrób na wprost, w równym świetle. Zrzut ekranu zrób na możliwie dużym ekranie i przytnij do samej mapy.
2. Przytnij i wyprostuj obrazek **przed** zaznaczaniem miejsc; późniejsze przycięcie przesunie wszystkie strefy.
3. Usuń dopiski, których gracze nie mogą widzieć. Wymaż je na kopii obrazka; zakrycie naklejką w programie z warstwami nie wystarczy.
4. Przekaż obrazek:
   * **zrzut ekranu, obrazek z generatora albo z Internetu** możesz wrzucić do repozytorium od razu;
   * **zdjęcia z telefonu nie wrzucaj samodzielnie** — zawiera zwykle miejsce wykonania. Dołącz je w rozmowie z agentem AI, a on je oczyści i doda czysty plik. Możesz też zrobić zrzut ekranu zdjęcia i wrzucić zrzut.
5. Napisz, skąd pochodzi obrazek.

**Gdzie wrzucić obrazek mapy przykładowej:** folder `kampanie/Template/`, nazwa `Obraz_wioska.jpg` (lub `.png`). Jeśli to nie wioska, zmień drugi człon, np. `Obraz_miasto.jpg` — bez spacji i polskich znaków. W przeglądarce:

1. Otwórz [stronę wgrywania do tego folderu](https://github.com/CuteLittleGoat/NotatkiRPG/upload/main/kampanie/Template) (trzeba być zalogowanym na GitHubie).
2. Przeciągnij plik na stronę i naciśnij zielony przycisk „Commit changes”.
3. Napisz agentowi, że obrazek jest, i dołącz w rozmowie kopię z numerami.

Sam obrazek niczego w aplikacji nie zmieni, dopóki agent nie przygotuje mapy. Sprawdzono na kopii, że dodatkowy plik w tym folderze nie psuje testów uruchamianych na GitHubie.

### 12.2. Zaznaczenie miejsc

| Sposób | Co robisz | Zalety | Wady | Nakład wdrożenia |
|---|---|---|---|---|
| **a. Obrysy na kopii + agent AI** (wybrany przez użytkownika) | na kopii obrazka (w telefonie albo w Paincie) obrysowujesz miejsca i wpisujesz numery, a w rozmowie podajesz listę: „1 – Karczma, 2 – Studnia” | żadnych nowych programów, kilka minut pracy | agent może obrysować coś niedokładnie — poprawiasz na podglądzie | tylko podgląd `--strefy` |
| b. Inkscape | rysujesz kształty na obrazku i wpisujesz oznaczenia w edytorze XML | pełna kontrola, bez agenta | trzeba poznać program i oznaczenia | tylko instrukcja |
| c. Agent sam proponuje miejsca | podajesz obrazek i nazwy, agent szuka ich na rysunku | najmniej pracy | najmniej pewne przy odręcznym rysunku; nie sprawdzono dokładności | tylko podgląd `--strefy` |
| d. Prosta strona „Zaznaczanie stref” | klikasz rogi budynków na obrazku i wpisujesz nazwy; strona oddaje gotowy fragment rysunku | wygodna przy wielu mapach, dokładna | osobne narzędzie do zbudowania i utrzymania | ok. 300–400 wierszy kodu, osobne zadanie |

Kolejne kroki przy sposobie **a**:

1. Zrób dwie wersje obrazka: czystą (dla graczy) i kopię z obrysami i numerami (tylko dla agenta — nie trafia do repozytorium).
2. Napisz agentowi listę: numer, nazwa, krótki opis oraz czy miejsce jest od początku widoczne i klikalne.
3. Agent tworzy rysunek ze strefami, uzupełnia manifest według listy, uruchamia skrypt i odsyła podgląd z numerowanymi obrysami.
4. Sprawdzasz podgląd i piszesz poprawki, np. „nr 3 za bardzo w lewo”.
5. Dopiero po Twojej akceptacji mapa trafia na stronę.

### 12.3. Budynek, który ma się dopiero pojawić

Przygotuj dwa obrazki: mapę **bez** budynku i sam budynek na przezroczystym tle (PNG). Agent położy budynek w odpowiednim miejscu jako miejsce do odkrycia. Jeśli masz tylko mapę z budynkiem, trzeba go najpierw zamalować na kopii — samo zasłonięcie w aplikacji go nie ukryje.

### 12.4. Dla osób rysujących w Inkscape

Sprawdzone na wersji 1.2.2; nowsze wersje mogą się różnić.

* Dokument domyślnie jest w milimetrach (viewBox 210 × 297). We właściwościach dokumentu ustaw obszar 1200 × 800 (albo w innych proporcjach obrazka, dłuższy bok 1000–1600).
* Przy imporcie wybierz **osadź** albo zapisz rysunek z samą nazwą pliku obrazu leżącego obok. Połączenie ze ścieżką do folderu na dysku skrypt odrzuci.
* Zablokuj warstwę z obrazkiem, a miejsca rysuj na osobnej warstwie, dowolnym kolorem — byle nie czerwoną linią przerywaną.
* Zgrupuj kształty jednego miejsca. W edytorze XML nadaj grupie `data-element`, a kształtom `data-strefa` = `true`. Nazwa warstwy ani etykieta obiektu tego nie zastępują.
* **`data-strefa` dodawaj na końcu.** „Obiekt w ścieżkę” gubi to oznaczenie na kształcie. Oznaczenie grupy zostaje.
* Przesunięcia warstw zostaw — skrypt i aplikacja je uwzględniają.

### 12.5. Aktualizacja obrazka

* Ten sam kadr i proporcje: podmień plik `Obraz_….jpg`, uruchom skrypt. Stref nie trzeba ruszać.
* Inny kadr albo nowy skan: strefy trzeba przesunąć. Zawsze sprawdź podgląd `--strefy`, bo skrypt nie wykryje, że strefa leży obok budynku.
* Nie zmieniaj identyfikatorów miejsc, mapy ani kampanii — wiążą notatki z miejscami. Tak samo przy zamianie obecnej mapy wektorowej na obrazek.
* Zmień `wersjaMapy` zgodnie z dotychczasową instrukcją. Plików `mapa_*.svg` nie edytuj ręcznie.

## 13. Wzór, dokumentacja i pliki przykładowe do zmiany przy wdrożeniu

Zgodnie z AGENTS.md najpierw rozwija się wzór, a dopiero później kampanie. Mapa przykładowa („Wioska” to nazwa robocza) powstanie w kampanii „Wzór” z obrazka użytkownika. Skład miejsc: rozdz. 18.2, decyzja 10. Rysunek ze strefami tworzy krótki generator `kampanie/Template/generator/wioska.py`, tak jak pozostałe rysunki Wzoru, i kopiuje go razem z obrazem do `Template/Przyklady/`.

**Gdzie zapisać obsługiwane formaty.** Tabelę z rozdz. 7.2 wstawić w jednym miejscu w całości, a w pozostałych krótko, z odnośnikiem — żeby przy przyszłej zmianie poprawiać jedną tabelę:

| Dokument | Co wpisać |
|---|---|
| `Template/Specyfikacja_rysunku_mapy.md`, nowy rozdział „Mapy z obrazkiem” | pełna tabela formatów, limity (rozdz. 11.4), zasady zapisu (rozdz. 7) |
| `kampanie/README_Aktualizacja_map.md` | dla użytkownika: „JPG albo PNG, ok. 2400 pikseli, do 2 MB”, instrukcja z rozdz. 12, odnośnik do tabeli |
| `README.md`, „Co potrafi” i „Gdzie co zmieniać” | jedno zdanie: mapą może być obrazek JPG lub PNG; odnośnik |
| `narzedzia/README.md` | formaty, które narzędzie do obrazków zamienia na JPG |
| komunikat skryptu przy złym formacie | „Obsługiwane są JPG i PNG” oraz nazwa narzędzia |

Test pilnuje, że lista formatów w specyfikacji zgadza się z listą w skrypcie.

| Plik/katalog | Wymagana aktualizacja przy wdrożeniu |
|---|---|
| Template/Specyfikacja_rysunku_mapy.md | Kontrakt z rozdz. 7. Zmienić zakaz `image` w tabeli w rozdz. 10, listę kontrolną w rozdz. 15, wymagania podpisu w rozdz. 5.4 i zdanie, że mapa ma być w pełni wektorowa. Dodać rozdział o mapach hybrydowych z przykładem. |
| Template/README.md | Informacja o mapach hybrydowych, nowe pliki przykładowe, polecenie dla innego agenta. |
| Template/Przyklady/ | Kopie `Rysunek_wioska.svg` i `Obraz_wioska.jpg` tworzone przez generator, nie ręcznie. |
| kampanie/Template/ | Generator, źródło, obrazy, mapa, manifest. README podaje dziś „3 mapy, 45 miejsc” — zmienić liczby i dopisać źródło obrazka. |
| Template/Changelog.md | Wpis: co, dlaczego, wyniki testów. |
| Template/Problemy/ | Zgłoszenia C2–C3 z dodatku C (C1 już jest) oraz: skrypt po cichu przepuszcza `image`, podgląd nie zauważa uszkodzonego obrazu. |
| kampanie/README.md, kampanie/README_Aktualizacja_map.md | Instrukcja z rozdz. 12, liczba map Wzoru. |
| narzedzia/README.md | `przygotuj_obraz.cjs`, `--strefy`, nowe komunikaty skryptu. |
| README.md | „Co potrafi”, struktura plików, „Gdzie co zmieniać”, ograniczenia, liczby map i miejsc Wzoru. |
| testy/README.md | Nowe testy i sposób tworzenia obrazów testowych. |
| Analizy/RozbudowaOMapyHybrydowe.md | Po wdrożeniu nota „Wdrożone RRRR-MM-DD”; analizy nie usuwać. |

AGENTS.md pozostaje bez zmian. Zawiera on zakaz zmieniania pliku przez agenta; jeśli użytkownik zechce dopisać do niego zasady o obrazach, agent przygotuje treść do wklejenia. Istniejących kampanii fabularnych nie zamieniać na hybrydowe z własnej inicjatywy.

## 14. Plan testów automatycznych

Testy używają wymyślonych danych i małych obrazów. PNG tworzy test z biblioteki standardowej (`struct`, `zlib`), a mały JPEG jest dołączony jako plik testowy lub tekst Base64. Bez pobierania z Internetu.

**Testy nie używają obrazka użytkownika.** Mają własną małą kampanię z obrazem testowym, podstawianą w testach e2e (przechwycenie zapytań o `kampanie.json` i jej pliki). Dzięki temu wdrożenie nie czeka na obrazek, a jego późniejsza podmiana niczego nie zepsuje. Po dodaniu „Wioski” dochodzi jeden krótki test: mapa się otwiera, a wskazane miejsca są klikalne.

**Obecne testy, które trzeba dostosować** (bez osłabiania sprawdzeń):

* `test_mapy_graczy_aktualne_wzgledem_rysunkow` kopiuje do folderu tymczasowego tylko rysunek — musi kopiować także obrazy leżące obok;
* test identyczności przykładów porównuje `Rysunek_*.svg` — dodać `Obraz_*`;
* e2e (ok. wierszy 318–330) zakłada dokładnie trzy mapy w kampanii Wzór — zmienić razem z dodaniem „Wioski”.

### 14.1. Python — testy generatora

| ID | Przypadek | Oczekiwany wynik |
|---|---|---|
| P01 | Obraz jako plik obok rysunku i ten sam obraz osadzony | Oba dają identyczną mapę z osadzonym obrazem. |
| P02 | PNG (RGB, paleta, przezroczysty), JPEG (zwykły, progresywny, szary) | Przyjęte, piksele bez zmian. |
| P03 | `href`, `xlink:href`, oba równe, oba różne | Trzy pierwsze przyjęte; różne — błąd. |
| P04 | GIF, SVG, WebP, SVG podający się za PNG | Błąd; komunikat bez danych obrazu. |
| P05 | Adres internetowy, `../`, folder, `file:`, `javascript:`, brak pliku | Błąd z podaniem nazwy pliku. |
| P06 | Base64 z zawijaniem wierszy; Base64 błędne | Pierwsze przyjęte, drugie — błąd. |
| P07 | APNG, JPEG w CMYK, obrót EXIF 6 | Błąd z radą, co zrobić. |
| P08 | Ucięty PNG, ucięty JPEG, zła suma kontrolna, nagłówek 60000 × 40000 | Błąd bez dużego zużycia pamięci. |
| P09 | Każdy limit: na granicy i tuż ponad | Granica przyjęta, przekroczenie — błąd. |
| P10 | EXIF z GPS, komentarze, dane po końcu obrazu | W mapie nie ma po nich śladu. |
| P11 | Obraz w `tylko-mg` i w `data-nalezy-do` | Pierwszego nie ma w mapie ani w raporcie; drugi zostaje. |
| P12 | Strefy rect, circle, ellipse, polygon, path (także niedomknięta) | Kształt bez zmian, `fill="transparent"`, kolor pomocniczy usunięty. |
| P13 | Strefa poza grupą, na `text`, z wartością inną niż „true” | Błąd. |
| P14 | Strefa zerowa, „nan”, ujemna, wielokąt z 2 punktów i wielokąt-kreska, środek poza mapą | Błąd z nazwą miejsca. |
| P15 | Przesunięcie i skala na warstwie, grupie i strefie | Położenie zachowane co do 0,1 jednostki. |
| P16 | Dwie strefy jednego miejsca | Jedno miejsce w raporcie, obie strefy w mapie. |
| P17 | Mapa z obrazem a motywy | Brak klas `ds-…` w całej mapie, oryginalne kolory wektorów i obwódki napisów; mapy bez obrazu — jak dotychczas. |
| P18 | Obraz rozciągnięty o 0,5% i o 5%; obraz wystający poza kadr | Pierwszy przyjęty, pozostałe — błąd. |
| P19 | Mapa z obrazem o boku 2400 jednostek; taka sama bez obrazu | Pierwsza — błąd z radą; druga przyjęta. |
| P20 | Jedna poprawna mapa i jedna błędna | Żaden plik nie zmieniony. |
| P21 | `--sprawdz`; dwukrotne uruchomienie | Brak zapisu; identyczny wynik. |
| P22 | Wszystkie istniejące kampanie | Brak różnic w plikach map. |
| P23 | Czerwona linia przerywana z `data-strefa="true"` | Zatrzymuje kontrola materiału MG. |
| P24 | Obraz w `defs`, `pattern`, `mask` | Błąd. |
| P25 | Obraz o małej liczbie pikseli | Ostrzeżenie, mapa powstaje. |
| P26 | Formaty wymienione w specyfikacji a lista w skrypcie | Zgodne. |

### 14.2. JavaScript — testy jednostkowe

Pełna kontrola obrazów jest w skrypcie, więc po stronie JS zostaje niewiele. `mapa.js` daje się wczytać w Node bez Firebase; wystarczy wyeksportować z niego wzorzec adresu i limity.

| ID | Przypadek | Oczekiwany wynik |
|---|---|---|
| J01 | Wzorzec dozwolonego adresu: PNG, JPEG, SVG, HTML, http, `//host` | Przechodzą tylko dwa pierwsze. |
| J02 | Limity w `mapa.js` a limity w skrypcie | Zgodne. |
| J03 | `Stan`: wszystkie połączenia 👁 / ◈, admin, podgląd gracza | Bez zmian względem dzisiejszego działania. |

### 14.3. E2E — pełna aplikacja na udawanym Firebase

Rozszerzyć `testy/e2e/uruchom.cjs`. Selektory `.plansza svg [data-element="…"]`, bo indeks też ma `data-element`. Klikać prawdziwą myszą i dotykiem w punktach wyliczonych ze współrzędnych mapy, a nie przez `element.click()`, które omija sprawdzenie trafienia.

| ID | Scenariusz | Oczekiwany wynik |
|---|---|---|
| E01 | Gracz otwiera mapę z obrazem | Widoczny obraz we właściwych kolorach. |
| E02 | Klik w karczmę, studnię, kuźnię i bramę wektorową | Właściwe karty. |
| E03 | Klik w tło i w róg prostokąta otaczającego koło | Nic się nie otwiera. |
| E04 | Klik w drugą strefę karczmy | Ta sama karta, jeden wpis indeksu, jedna kropka. |
| E05 | Mały budynek na dużym regionie; potem budynek wyłączony | Najpierw budynek, potem region. |
| E06 | Najechanie, Tab, Enter, Spacja, wybór | Obrys widoczny, etykieta z manifestu, strefy przezroczyste. |
| E07 | Wybór z indeksu, wyszukiwarki i Notatek | Właściwa zakładka, środek na głównej strefie, także przy przesuniętej warstwie. |
| E08 | Edytor dodaje, zmienia i usuwa notatkę | Zmiany i kropka na żywo u Gracza. |
| E09 | Admin wyłącza ◈, zostawia 👁 | Grafika zostaje; brak karty, wpisu i fokusu. |
| E10 | Odkrywanie: ANULUJ, potem ODKRYJ | Najpierw bez zmian, potem na żywo. |
| E11 | Odkrycie i zasłonięcie warstwy PNG | Budynek pojawia się i znika; przezroczysty róg przepuszcza kliknięcie. |
| E12 | Zasłonięta warstwa, wolna sieć, admin zasłania miejsce **w trakcie** odczytu obrazu | Ani jednej klatki z widocznym miejscem. |
| E13 | Odkrycie miejsca będącego samą strefą, z ◈ i bez ◈ | Obrys świeci kilka sekund; bez ◈ potem znika. |
| E14 | Ukrycie zakładki, wylogowanie albo zmiana mapy w trakcie wczytywania | Mapa nie pojawia się po czasie. |
| E15 | Przeciąganie od tła i od strefy, kółko, przyciski, reset | Obraz i strefy poruszają się razem (różnica do 1 px), karta się nie otwiera. |
| E16 | Szczypanie, puszczenie jednego palca, `pointercancel` | Bez skoku widoku i przypadkowej karty. |
| E17 | Obrót ekranu, zmiana okna, powrót na zakładkę | Bez NaN i bez podwójnych oznaczeń. |
| E18 | Cztery kolory mapy z obrazem; potem przejście na mapę wektorową i z powrotem | Obszar mapy identyczny co do piksela, zmienia się tylko interfejs. Mapa wektorowa zmienia kolor jak dotychczas i ma linie ekranu. |
| E19 | Uszkodzony obraz, potem poprawny plik i ponowne wejście na zakładkę | Komunikat, brak stref; za drugim razem mapa się wczytuje. |
| E20 | Podmieniona mapa z obcym adresem obrazu | Błąd i **zero żądań** do obcego adresu (zliczać, nie tylko blokować). |
| E21 | Przejście między mapą wektorową i hybrydową, mapa szczegółowa z karty | Działa w obie strony. |
| E22 | iPhone, Pixel, iPad | Bez przewijania na boki, małe strefy dają się trafić. |
| E23 | Cały dotychczasowy zestaw | Przechodzi bez osłabiania sprawdzeń. |

Dla C1 (dodatek C) testy z opóźnionymi ustawieniami już są — dodane 2026-12-22 razem z poprawką. Muszą przechodzić także po dodaniu map z obrazkiem.

### 14.4. Podglądy i regresja wizualna

Zrzuty „Wioski”: zwykły, `--na-start` i `--strefy`. Zrzut całego ekranu w każdym z czterech kolorów. Zrzuty z e2e: Gracz, Admin, podgląd Gracza, wybrane miejsce, telefon i tablet. Obejrzeć je ręcznie. Porównywać punkty obrazu i położenia, a nie całe zrzuty bajt po bajcie — czcionki i wygładzanie różnią się między systemami.

### 14.5. Reguły bazy i CI

Pola zapisywane w bazie się nie zmieniają, więc reguł nie trzeba zmieniać ani wklejać w konsoli. Test reguł jest wymagany tylko przy ich zmianie. Nowe testy Pythona i jednostkowe uruchamia obecny workflow „Testy”. Testów e2e workflow nie uruchamia — trzeba je wykonać przed wypchnięciem.

## 15. Testy manualne, wydajność i środowiska

### 15.1. Przeglądarki i urządzenia

Chrome albo Edge, Firefox i Safari na komputerze; prawdziwy telefon i tablet, jeśli są dostępne. Emulacja nie zastępuje urządzenia. Każdego niewykonanego testu nie pomijać milczeniem, tylko wymienić.

### 15.2. Próbki i pomiary

Punkt odniesienia to tabela w dodatku A. Po wdrożeniu powtórzyć pomiar dla „Wioski”, obrazu przy granicy limitów i obecnej mapy „Kraina”.

| Co | Cel |
|---|---|
| Otwarcie typowej mapy na telefonie, po pobraniu | do 2–3 s |
| Reakcja na kliknięcie | poniżej 100 ms |
| Przesuwanie na sprawnym urządzeniu | blisko 60 klatek na sekundę |
| Obecne mapy wektorowe | mediana czasu nie gorsza niż o 15% |
| Wielokrotne przełączanie map | pamięć nie rośnie bez końca |

Aplikacja trzyma otwarte wcześniej mapy w pamięci. Przy kilku mapach z dużymi obrazami może to mieć znaczenie na starszym telefonie. Zwalnianie nieużywanych map dodać tylko wtedy, gdy pomiar pokaże problem.

### 15.3. Ręczny scenariusz akceptacyjny

1. Przygotować wymyślony obrazek i trzy obrysy sposobem z rozdz. 12.2 a. Jedno miejsce do odkrycia, jeden osobny obrazek budynku.
2. Uruchomić skrypt i podgląd `--strefy`, poprawić strefy.
3. W trzech przeglądarkach zalogować konta testowe: Admin, Edytor, Gracz (serwer lokalny, udawany Firebase).
4. Gracz przybliża mapę i klika karczmę. Edytor dopisuje notatkę. Admin odkrywa miejsce i budynek, potem je zasłania. Gracz widzi każdą zmianę na żywo.
5. Admin zmienia kolor mapy na zielony i z powrotem — obrazek się nie zmienia, zmienia się ekran wokół.
6. Powtórzyć krok 4 na telefonie i na tablecie użytkownika (model poda po wgraniu mapy): przybliżanie dwoma palcami, przesuwanie przez minutę, trafianie w małe miejsca.
7. Porównać mapę z oryginalnym obrazkiem i sprawdzić, że nie ma na niej nic niepożądanego.

Test na prawdziwej stronie przeprowadza użytkownik na kampanii testowej.

## 16. Kolejność wdrażania i polecenia weryfikacji

Każdy krok kończy się przechodzącymi testami, więc można przerwać po dowolnym z nich.

| Krok | Zakres | Gotowe, gdy |
|---|---|---|
| 0 | Odpowiedzi z rozdz. 18 — **są**; polecenie wdrożenia — **brak** | użytkownik zlecił prace |
| 1 | ✔ **zrobione 2026-12-22:** poprawka C1 (osobne zadanie) ze zgłoszeniem i testem | ukryte miejsce nie miga przy wolnej sieci |
| 2 | Skrypt map: obrazy i strefy, testy P01–P24 | obecne mapy bez różnic, testy przechodzą |
| 3 | Narzędzie do obrazków, podgląd `--strefy` i błąd uszkodzonego obrazu | zdjęcie z GPS wychodzi czyste |
| 4 | Aplikacja: wczytanie, strefy, style, ponowienie po błędzie | działają E01–E07, E15–E17, E19–E20 |
| 5 | Odkrywanie i kolory | działają E08–E14, E18 |
| 6 | Specyfikacja i dokumentacja (rozdz. 13), w tym tabela formatów | żadne miejsce w dokumentacji nie zabrania już obrazów |
| 7 | Mapa „Wioska” w kampanii Wzór — **po wgraniu obrazka i kopii z numerami** | użytkownik zaakceptował podgląd `--strefy`, cały zestaw e2e przechodzi |
| 8 | Test użytkownika na tablecie i telefonie | brak zacinania, miejsca dają się trafić |
| 9 | Nota „Wdrożone” w tej analizie | wymienione także niewykonane testy |

Specyfikację zmienia się w tym samym wypchnięciu co kod map (wymaga tego AGENTS.md), więc kroki 2–6 trafiają na `main` razem. Krok 7 może nastąpić później, gdy pojawi się obrazek.

Polecenia (z katalogu głównego repozytorium, dopiero w zadaniu wdrożeniowym):

~~~bash
node testy/jednostkowe.mjs
python3 -m unittest discover -s testy -p "test_*.py" -v
python3 narzedzia/przygotuj_mape.py kampanie/Template --sprawdz
node testy/e2e/uruchom.cjs
node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg
node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg --na-start
node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg --strefy
~~~

Opcja `--strefy` i mapa „Wioska” powstaną dopiero przy wdrożeniu.

## 17. Kryteria odbioru (Definition of Done)

- [ ] MG może przygotować mapę ze zdjęcia lub skanu bez przerysowywania i bez znajomości kodu (rozdz. 12).
- [ ] Obraz i strefy trzymają się razem przy przybliżaniu, przesuwaniu, szczypaniu i zmianie rozmiaru okna.
- [ ] Mapa otwiera się w takim samym przybliżeniu jak obecne mapy.
- [ ] Strefy są niewidoczne, a dostępne miejsca mają czytelne oznaczenia; kliknięcie poza strefą nic nie otwiera.
- [ ] Działają różne kształty, kilka stref jednego miejsca i nakładające się miejsca.
- [ ] Karta, indeks, notatki, wyszukiwanie, mapa szczegółowa i role działają jak na obecnych mapach.
- [ ] Odkrywanie i zasłanianie stref oraz osobnych obrazków działa na żywo, bez mignięcia.
- [ ] Obrazek i rysunek na nim mają oryginalne kolory przy każdym ustawieniu; kolor zmienia tylko interfejs.
- [ ] Obsługiwane formaty obrazów są opisane w dokumentacji i zgodne ze skryptem.
- [ ] Źródło obrazka mapy przykładowej jest znane, wolno go publikować i jest zapisane w README kampanii.
- [ ] Skrypt odrzuca niedozwolone i uszkodzone obrazy; aplikacja nie wysyła żądań do obcych adresów.
- [ ] W mapach dla graczy nie ma metadanych zdjęć ani materiału MG; człowiek obejrzał każdy obraz.
- [ ] Uszkodzony obraz daje komunikat po polsku, a ponowne wejście na zakładkę próbuje jeszcze raz.
- [ ] Obecne mapy po ponownym wygenerowaniu są identyczne; ich płynność się nie pogorszyła.
- [ ] Baza, reguły i role bez zmian; dotychczasowe notatki i ustawienia działają.
- [ ] Wszystkie stare i nowe testy przechodzą, a niewykonane są wymienione.
- [ ] Specyfikacja, przykłady, README i dziennik zmian są zgodne z kodem; AGENTS.md bez zmian.

## 18. Decyzje użytkownika i co z nich wynika

Użytkownik odpowiedział 2026-12-22. Odpowiedzi są przytoczone dosłownie. Pytania 1–10 są zamknięte. Do rozpoczęcia prac brakuje tylko polecenia wdrożenia, a do pierwszej mapy — obrazka (pytania 8, 11 i 12).

### 18.1. Pytania o działanie

**1. Jak chcesz wskazywać miejsca na obrazku?**
> a) obrysy z numerami na kopii, resztę robi agent AI — proponowane

*Wynika z tego:* instrukcja z rozdz. 12.2 a; potrzebny podgląd `--strefy`. Osobna strona do zaznaczania stref nie powstaje.

**2. Co ma się stać z obrazkiem, gdy admin wybierze kolor mapy zielony, bursztynowy albo czerwony?**
> zmienia się tylko interface.

*Wynika z tego:* obrazek i wszystko, co na nim narysowano, mają zawsze oryginalne kolory. Kolor zmienia ekran wokół mapy: pasek, przyciski, indeks i kartę miejsca. Sprawdzone w próbie — obraz mapy jest identyczny przy każdym z czterech ustawień. To rozwiązanie prostsze i bezpieczniejsze niż wcześniejsza propozycja (przemalowanie filtrem): nie grozi spowolnieniem tabletu. Szczegóły: rozdz. 9.3.

**3. Jak oznaczać miejsca, które można kliknąć?**
> a) małe narożniki stale, a pełny obrys po najechaniu albo wybraniu — proponowane

*Wynika z tego:* rozdz. 9.1, wariant a.

**4. Odkrywasz miejsce, które jest już narysowane na obrazku. Czy od razu ma być klikalne?**
> a) tak, od razu klikalne, a jego obrys przez kilka sekund świeci — proponowane.

*Wynika z tego:* takie miejsca mają w manifeście `"widocznyDomyslnie": false` i `"dostepnyDomyslnie": true` (rozdz. 8.1). Po ponownym zasłonięciu i odkryciu trzeba zaznaczyć także ◈, jak dziś.

**5. Czy dodać przykładową mapę „Wioska” do kampanii „Wzór”?**
> Sam potem dodam obrazek (wrzucę do repo do lokalizacji, którą podasz)

*Wynika z tego:* przykładowa mapa powstanie z obrazka użytkownika. Obrazek trafia do folderu **`kampanie/Template/`** pod nazwą **`Obraz_wioska.jpg`** (albo inną zaczynającą się od `Obraz_`, bez spacji i polskich znaków) — instrukcja w rozdz. 12.1. Wdrożenie nie czeka na obrazek: testy używają własnego, małego obrazu testowego (rozdz. 14). Nazwa zakładki i identyfikator mapy zostaną ustalone, gdy będzie wiadomo, co obrazek przedstawia; „Wioska” to nazwa robocza.

**6. Czy dodać małe narzędzie, które czyści zdjęcia (usuwa położenie GPS, zmniejsza, prostuje obrót)?**
> Tak — proponowane.

*Wynika z tego:* rozdz. 10.7. Narzędzie zamieni na JPG także obrazki WebP, AVIF, GIF i BMP, bo w takich formatach często zapisują się ilustracje z Internetu.

**7. Czy najpierw naprawić znalezioną przy okazji usterkę obecnej aplikacji?**
> Tak, jako osobne, wcześniejsze małe zadanie — proponowane.

*Wynika z tego:* krok 1 w rozdz. 16, opis w dodatku C (C1). Naprawione 2026-12-22.

### 18.2. Pytania o pierwszą mapę

**8. Czy masz już obrazek pierwszej mapy?**
> Jeszcze nie mam. Możliwe, że będzie to np. screen z Google Maps albo jakaś ilustracja ze znanego świata fantasy (np. z Gry o Tron).

*Wynika z tego:* przed wrzuceniem trzeba ustalić, czy wolno ten obrazek publikować. Oba pomysły mają ograniczenia — porównanie i łatwiejsze źródła są w rozdz. 11.3.

**9. W której kampanii ma się znaleźć?**
> we wzorze.

*Wynika z tego:* pierwsza mapa i mapa przykładowa to ta sama mapa — czwarta zakładka kampanii „Wzór”. Kampania Iliac się nie zmienia.

**10. Ile mniej więcej miejsc ma być klikalnych i czy któreś mają być do odkrycia później?**
> Kilka. Tak, żeby zaprezentować możliwości.

*Wynika z tego:* proponowany skład, ok. 7 miejsc:

| Liczba | Rodzaj | Co pokazuje |
|---|---|---|
| 3 | widoczne i klikalne, różne kształty stref | zwykłe działanie |
| 1 | klikalne z dwiema strefami (obiekt i jego podpis) | kilka stref jednego miejsca |
| 1 | widoczne, ale nieklikalne | admin włącza je polem ◈ |
| 1 | do odkrycia, już narysowane na obrazku | obrys świeci po odkryciu (odpowiedź 4) |
| 1 | do odkrycia, z własnym małym rysunkiem dodanym przez agenta | nowy element pojawia się na mapie |

Które obiekty to będą, wskazuje użytkownik obrysami. Agent nie dopisuje miejsc sam.

**11. Czy na obrazku są rzeczy, których gracze nie powinni widzieć, i czy wolno go opublikować?**
> nie będzie żadnych tajnych informacji.

*Wynika z tego:* warstwa `tylko-mg` nie jest potrzebna. **Druga część pytania — prawo do publikacji — pozostaje otwarta** do czasu wyboru obrazka (rozdz. 11.3).

**12. Na jakim telefonie lub tablecie możesz sprawdzić mapę po wdrożeniu?**
> Podam Ci model tabletu jak wgram mapę.

*Wynika z tego:* test na tablecie jest krokiem 8 w rozdz. 16. Do tego czasu działanie na prawdziwym urządzeniu jest oznaczone jako niesprawdzone.

**Dodatkowe pytanie użytkownika:**
> Co do formatu mapy to jaki proponujesz? Trzeba będzie gdzieś w dokumentacji też zapisać jakie są obsługiwane (po wdrożeniu).

*Odpowiedź:* **JPG, dłuższy bok ok. 2400 pikseli, plik do 2 MB.** PNG też jest obsługiwany i dobry dla zrzutów ekranu. Pełna tabela jest w rozdz. 7.2, a miejsca, w których trafi do dokumentacji po wdrożeniu — w rozdz. 13.

### 18.3. Co jeszcze jest potrzebne od użytkownika

| Kiedy | Co |
|---|---|
| teraz | polecenie rozpoczęcia prac nad mapami z obrazkiem (poprawka C1 jest już zrobiona) |
| przed mapą „Wioska” | obrazek w `kampanie/Template/` i informacja, skąd pochodzi |
| razem z obrazkiem | kopia z obrysami i numerami oraz lista nazw (w rozmowie, nie w repozytorium) |
| po wdrożeniu | model tabletu i krótki test (rozdz. 15.3) |

### 18.4. Ustalenia techniczne

Zawierają też decyzje z pierwszej wersji analizy.

| Nr | Sprawa | Ustalenie |
|---|---|---|
| T1 | Gdzie jest obraz | Osobny plik obok rysunku źródłowego; w mapie dla graczy zawsze osadzony. |
| T2 | Formaty | JPG i PNG, nieruchome. Inne zamienia na JPG narzędzie z rozdz. 10.7. |
| T3 | Podpis klikalny razem z budynkiem | Tak, jako druga strefa tego samego miejsca. |
| T4 | Zasłanianie fragmentu wspólnego obrazka | Nie. Bez masek i „mgły wojny”; grafika do odkrycia to osobny obrazek. |
| T5 | Kilka map z jednego wielkiego obrazka | Nie w pierwszej wersji. Jeden rysunek na zakładkę. |
| T6 | Przesunięcia i skalowanie warstw | Obsługiwane (zmiana względem pierwszej wersji analizy). |
| T7 | Limity | Wartości z rozdz. 11.4. |
| T8 | Kontrola obrazów w aplikacji | Prosta: dozwolony adres, limit, udane odczytanie. Pełna kontrola w skrypcie. |
| T9 | Edytor map w aplikacji | Nie. |
| T10 | Baza danych, reguły, logowanie | Bez zmian. |
| T11 | Poufność plików w publicznym repozytorium | Nie jest zapewniana; zasady jak dotychczas. |

## 19. Nakład pracy, niepewności i rekomendacja końcowa

**Nakład.** To średnie rozszerzenie istniejącego mechanizmu, nie przebudowa. Kod próbnej wersji to ok. 340 wierszy i działa. Większą częścią pracy będą testy, specyfikacja, dokumentacja i mapa przykładowa.

| Część | Wielkość | Ryzyko |
|---|---|---|
| Poprawka z dodatku C | mała | małe |
| Skrypt map (obrazy, strefy) | średnia, w większości sprawdzona | małe |
| Aplikacja (wczytanie, strefy, kolory) | mała, w większości sprawdzona | małe |
| Podgląd `--strefy` i narzędzie do obrazków | mała | małe |
| Testy i dokumentacja | największa | małe |
| Mapa przykładowa z obrazka użytkownika | mała | średnie — zależy od prawa do obrazka |

**Pytania z pierwszej wersji, które próby zamknęły:** sposób zapisu obrazów przez Inkscape, sprawdzanie JPEG bez dodatkowych bibliotek, wykrywanie uszkodzonych obrazów w trzech silnikach, narożniki przy przesuniętych warstwach.

**Czego nie sprawdzono:**

| Niepewność | Jak sprawdzić |
|---|---|
| Prawdziwy telefon i tablet (gesty, płynność, pamięć) | Po dodaniu „Wioski” otworzyć ją na tablecie, przybliżać i przesuwać przez minutę. Jeśli się zacina — zmniejszyć obrazek (np. do 1600 px) i powtórzyć. |
| Szczypanie dwoma palcami na mapie z obrazem | Test e2e E16 i ręcznie na urządzeniu. Kod gestów się nie zmienia. |
| Dokładność stref nakładanych przez agenta AI | Pierwsza mapa: porównać podgląd `--strefy` z obrazkiem, policzyć poprawki. |
| Nowsze wersje Inkscape | Zapisać próbny rysunek i uruchomić skrypt z `--sprawdz`. |
| Prawdziwy obrazek użytkownika i prawo do jego publikacji | Po wyborze obrazka: rozdz. 11.3, potem narzędzie z rozdz. 10.7. |
| Prawdziwa baza | Po publikacji: na kampanii testowej odkryć i zasłonić miejsce, patrząc z drugiego urządzenia jako gracz. |

Dokument nie jest audytem bezpieczeństwa całej aplikacji.

**Rekomendacja końcowa:** wdrożyć wariant A w kolejności z rozdz. 16, zaczynając od poprawki z dodatku C. Użytkownik będzie mógł w jednej kampanii mieszać obecne mapy i zeskanowane ilustracje z klikalnymi miejscami, a dla graczy sposób korzystania się nie zmieni.

**Status końcowy:** niewdrożone. Decyzje są podjęte (rozdz. 18). Do rozpoczęcia prac potrzebne jest osobne polecenie wdrożenia, a do mapy przykładowej — obrazek.

## Dodatek A. Wyniki prób (2026-12-22)

Wszystkie próby wykonano na kopii poza repozytorium, na wymyślonych rysunkach i zdjęciach.

| Co sprawdzono | Wynik |
|---|---|
| Obecne testy na obecnym kodzie | jednostkowe 29/29, skrypt map 18/18, e2e 89/89 |
| Te same testy na próbnej wersji | 29/29, 18/18, 89/89 |
| Ponowne wygenerowanie map Wzór i Iliac próbnym skryptem | żadnej różnicy w plikach |
| Mapa z obrazem w **obecnej** aplikacji i skrypcie | skrypt kończy się bez ostrzeżenia, w aplikacji puste tło i kolorowe pola stref |
| Skrypt: obrazy i strefy, 29 przypadków | wszystkie zgodne z oczekiwaniem; dwie luki w strefach znalezione osobno (współrzędna „nan”, wielokąt-kreska) — rozdz. 7.3 |
| Kolejność kontroli MG i czyszczenia stref | przy złej kolejności czerwona linia przerywana przechodziła; po zmianie zatrzymuje skrypt, pozostałe wyniki bez zmian |
| Aplikacja: klikanie, 13 kroków (prostokąt, dwie strefy, koło, róg poza kołem, miejsce zasłonięte, tło, przeciąganie od strefy, uszkodzony obraz, obcy adres) | wszystkie poprawne, bez błędów w konsoli |
| Odkrywanie na żywo z osobnym obrazkiem budynku, 6 kroków | wszystkie poprawne; kliknięcie w przezroczysty róg przechodzi do miejsca pod spodem |
| Próbny `mapa.js` w Firefox 162 i WebKitGTK 2.52 | trafienia, środki, wybór i komunikat o uszkodzonym obrazie takie same jak w Chromium |
| Kolor mapy zmienia tylko interfejs (decyzja 2) | wycinek ekranu z mapą identyczny co do piksela przy czterech ustawieniach; kolor interfejsu się zmienia; po tej zmianie ponownie 29/29, 18/18 i 89/89, a mapy Wzór i Iliac bez różnic |
| Obrazek dodany do `kampanie/Template/` bez mapy | testy jednostkowe i skryptu map przechodzą |
| Zamiana WebP, AVIF, GIF, BMP i PNG na JPG | wszystkie poprawne |
| Filtr przemalowujący obrazek (wariant odrzucony) | działał w Chromium, Firefox i WebKitGTK |
| Uszkodzone obrazy w przeglądarkach | ucięty JPEG i śmieci: błąd; **ucięty PNG: brak błędu** — wykrywa go tylko skrypt (suma kontrolna) |
| Które wypełnienia są klikalne | `transparent`, `fill-opacity:0`, `opacity:0` — tak; `fill="none"` — nie |
| Inkscape 1.2.2 | zapisuje `xlink:href`, dane łamane co 76 znaków, warstwę z `transform`, dokument w mm; „Obiekt w ścieżkę” gubi `data-strefa` |
| Rozmiar | osadzenie: +33% na dysku; po kompresji 92–101% obrazu; GitHub Pages wysyła SVG z kompresją gzip |
| Podgląd uszkodzonej mapy | dzisiejszy `podglad_mapy.cjs` zapisuje pusty obrazek i kończy kodem 0 |
| Narzędzie do zdjęć | 4200 × 2800 px z obrotem i GPS → 1867 × 2800 px, 294 KB, bez GPS i EXIF |

Płynność i pamięć (Chromium bez okna, procesor spowolniony czterokrotnie; mediana czasu klatki, 17 ms = 60 klatek na sekundę):

| Mapa | Przesuwanie / przybliżanie | Otwarcie | Pamięć |
|---|---|---|---|
| obecna wektorowa „Kraina” | 17 / 33 ms | 630 ms | 196 MB |
| skan 2400 × 1600 JPG | 17 / 17 ms | 338 ms | 169 MB |
| skan 2400 × 1600 JPG z filtrem (wariant odrzucony) | 17 / 17–18 ms | 348 ms | 180 MB |
| skan 4200 × 2800 JPG | 17 / 17 ms | 457 ms | 228 MB |
| skan 4200 × 2800 PNG | 17 / 17 ms | 1822 ms | 261 MB |

Skan jest więc lżejszy niż rozbudowana mapa wektorowa. Pomiar nie zastępuje testu na telefonie. WebKitGTK to ten sam silnik co w Safari, ale nie iPhone.

## Dodatek B. Sprawdzone fragmenty kodu

Kod próbnej wersji, do wykorzystania przy wdrożeniu. Działał w próbach z dodatku A. Nie jest częścią aplikacji.

### B.1. `przygotuj_mape.py` — czyszczenie obrazów

Wymaga `import base64, binascii, struct, zlib`. Funkcje zwracają `(dane, szerokość, wysokość)` albo zgłaszają `ValueError` z powodem.

~~~python
LIMITY_OBRAZOW = {"bok": 4096, "piksele": 12_000_000, "bajty": 5 * 2**20, "suma_bajtow": 8 * 2**20, "suma_pikseli": 20_000_000, "liczba": 32}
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
        zostaje = not (0xE0 <= z <= 0xEF or z == 0xFE) or z in (0xE0, 0xEE) or (z == 0xE2 and seg[:12] == b"ICC_PROFILE\0")
        if zostaje:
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
~~~

Wywołanie: funkcję wybierać po początku pliku (`dane[:4] == b"\x89PNG"`), nie po rozszerzeniu ani deklarowanym typie. Łapać także `struct.error`. Dane osadzone odczytywać przez `base64.b64decode("".join(adres.split()), validate=True)` po odcięciu przedrostka.

### B.2. `mapa.js` — obrazy

~~~js
const OBRAZ_OSADZONY = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]/;
const MAX_ADRES_OBRAZU = 7 * 2 ** 20;
const MAX_PIKSELI = 12e6;
const CZAS_OBRAZU = 20000;
const ATRYBUTY_KSZTALTU = ["x", "y", "width", "height", "rx", "ry", "cx", "cy", "r", "points", "d"];

// w oczysc(), przed warunkiem usuwającym href — jedyny wyjątek:
//   else if (nazwa === "href" && n.localName === "image" && n.namespaceURI === NS && OBRAZ_OSADZONY.test(a.value)) continue;
// w wczytaj(), po oczysc(korzen):
//   await sprawdzObrazy(korzen);
// w wczytaj(), tuż przed this.kontener.append(svg):
//   if (stany) this.ustawStany(typeof stany === "function" ? stany() : stany);

/** Obrazy mapy hybrydowej: każdy musi być osadzony i dać się odczytać — inaczej mapa się nie otwiera. */
async function sprawdzObrazy(korzen) {
  await Promise.all(
    [...korzen.querySelectorAll("image")].map(async (n) => {
      const adres = n.getAttribute("href") || "";
      if (!OBRAZ_OSADZONY.test(adres) || adres.length > MAX_ADRES_OBRAZU) throw new Error("mapa zawiera niedozwolony obraz.");
      const obraz = new Image();
      obraz.src = adres;
      let zegar;
      try {
        await Promise.race([obraz.decode(), new Promise((_, nie) => (zegar = setTimeout(nie, CZAS_OBRAZU)))]);
      } catch {
        throw new Error("nie da się odczytać obrazu mapy.");
      } finally {
        clearTimeout(zegar);
      }
      if (obraz.naturalWidth * obraz.naturalHeight > MAX_PIKSELI) throw new Error("obraz mapy jest za duży.");
      n.setAttribute("decoding", "sync");
    })
  );
}

/** Macierz: układ elementu „z” → układ elementu „do” (działa także z transform warstw). */
function wzgledem(cel, z) {
  return cel.getScreenCTM().inverse().multiply(z.getScreenCTM());
}

function prostokatPoPrzeksztalceniu(b, m) {
  const p = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(m));
  const xs = p.map((q) => q.x);
  const ys = p.map((q) => q.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const w = Math.max(...xs) - x;
  const h = Math.max(...ys) - y;
  return [x, y, w, h].every(Number.isFinite) && w > 0 && h > 0 ? { x, y, w, h } : null;
}
~~~

### B.3. `mapa.js` — strefy

Wywołanie w pętli `przygotujDekoracje()`, po usunięciu starych `el-dekor`: jeżeli `g.querySelectorAll("[data-strefa]")` coś znalazło, to `dekorujStrefy(id, g, strefy)` i `continue`.

~~~js
  /** Miejsce z jawnymi strefami (mapa hybrydowa): narożniki i obrys każdej strefy, jedna kropka. */
  dekorujStrefy(id, g, strefy) {
    g.classList.add("el-ze-strefa");
    const pola = document.createElementNS(NS, "g");
    pola.setAttribute("class", "el-dekor el-strefy");
    const ozdoby = document.createElementNS(NS, "g");
    ozdoby.setAttribute("class", "el-dekor el-narozniki");
    let pierwsza = true;
    for (const s of strefy) {
      // Obwiednia strefy w układzie grupy (strefa mogła mieć własne przekształcenia).
      const b = prostokatPoPrzeksztalceniu(s.getBBox(), wzgledem(g, s));
      if (!b) continue;
      if (b.w < MIN_STREFA || b.h < MIN_STREFA) {
        const w = Math.max(MIN_STREFA, b.w);
        const h = Math.max(MIN_STREFA, b.h);
        pola.append(prostokat(b.x + b.w / 2 - w / 2, b.y + b.h / 2 - h / 2, w, h, "el-strefa"));
      }
      const obrys = document.createElementNS(NS, s.localName);
      for (const a of ATRYBUTY_KSZTALTU) if (s.hasAttribute(a)) obrys.setAttribute(a, s.getAttribute(a));
      const m = wzgledem(g, s);
      obrys.setAttribute("transform", `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
      obrys.setAttribute("class", "el-obrys");
      ozdoby.append(obrys);
      const naroznik = document.createElementNS(NS, "path");
      naroznik.setAttribute("d", sciezkaNaroznikow(b.x, b.y, b.w, b.h));
      naroznik.setAttribute("class", "el-naroznik");
      ozdoby.append(naroznik);
      if (pierwsza) {
        pierwsza = false;
        const k = wzgledem(this.svg, g);
        const p = new DOMPoint(b.x + b.w / 2, b.y + b.h / 2).matrixTransform(k);
        this.srodki.set(id, { x: p.x, y: p.y });
        ozdoby.append(kropka(b.x + b.w, b.y, null));
      }
    }
    g.insertBefore(pola, g.firstChild);
    g.append(ozdoby);
  }
~~~

### B.4. `slate.css`

~~~css
/* Mapy hybrydowe: obraz nigdy nie przejmuje kliknięć (przezroczysty PNG łapałby je całym
   prostokątem), a w miejscu ze strefami klikalne są tylko strefy. */
.plansza svg image {
  pointer-events: none;
}
.plansza svg .el-ze-strefa.el-dostepny {
  pointer-events: none;
}
.plansza svg .el-ze-strefa.el-dostepny [data-strefa],
.plansza svg .el-ze-strefa.el-dostepny .el-strefa {
  pointer-events: visibleFill;
}
.plansza svg [data-strefa] {
  fill: transparent;
  stroke: none;
}
.plansza svg .el-obrys {
  fill: none;
  stroke: var(--klik);
  stroke-width: 2.6px;
  vector-effect: non-scaling-stroke;
  opacity: 0;
}
.plansza svg.mapa-slate .el-dostepny:hover .el-obrys,
.plansza svg.mapa-slate .el-dostepny:focus-visible .el-obrys,
.plansza svg.mapa-slate .el-dostepny.wybrany .el-obrys,
.plansza svg .el-odkryte .el-obrys {
  opacity: 1;
}
/* Odkryte miejsce bez własnej grafiki — obrys widać przez chwilę także, gdy nie jest klikalne. */
.plansza svg .el-ze-strefa.el-odkryte .el-dekor {
  display: inline;
}
~~~

### B.5. Kolory: mapa z obrazem zawsze w oryginale

`przygotuj_mape.py` — mapa z obrazem nie dostaje klas `ds-…` ani reguł motywów:

~~~python
# w przygotuj_mape(), zamiast malarz = Przemalowanie():
z_obrazem = any(lokalna(e.tag) == "image" for e in svg.iter())
malarz = Przemalowanie(bez_motywow=z_obrazem)

# Przemalowanie.__init__(self, bez_motywow=False) zapamiętuje self.bez_motywow
# Przemalowanie.klasa(), na początku:
#     if self.bez_motywow: return ""
# dodaj_klase(), na początku:
#     if not nazwa: return
# Przemalowanie.arkusz(), po regule z czcionką:
#     if self.bez_motywow:
#         linie.append(zakres + " .h{paint-order:stroke;stroke:" + obwodka + ";stroke-width:3px;stroke-linejoin:round}")
#         return "\n".join(linie)
~~~

~~~js
// mapa.js, wczytaj(), tuż przed this.kontener.append(svg):
this.kontener.classList.toggle("z-obrazem", Boolean(svg.querySelector("image")));

// kampania.js, przelacz(), po await przygotujMape(mapa) i pokazaniu właściwej planszy:
obszarMap.classList.toggle("z-obrazem", plansze.get(mapa.id).classList.contains("z-obrazem"));
~~~

~~~css
/* rozszerzenie dwóch istniejących reguł */
.motyw-oryginalny .plansza,
.plansza.z-obrazem {
  --klik: #e6007e;
}
.motyw-oryginalny .obszar-map > .skan,
.obszar-map.z-obrazem > .skan {
  display: none;
}
~~~

## Dodatek C. Znalezione przy okazji w obecnej aplikacji

Te sprawy nie zależą od map hybrydowych. C1 naprawiono 2026-12-22 na osobne polecenie, C2 — 2026-12-22 razem z mapami z obrazkiem; C3 zostaje. Zgodnie z zasadami repozytorium przy naprawie trzeba je też zgłosić w `Template/Problemy/`.

**C1. Ukryte miejsce może na chwilę pokazać się graczowi (ważne).**

> **Naprawione 2026-12-22.** Wybrano rozwiązanie opisane niżej; dodatkowo pusta odpowiedź z pamięci przeglądarki (brak połączenia) nie liczy się jako ustawienia. Opis i przyczyna: [`2026-12-22_Ukryte_miejsca_i_zakladki_widoczne_przed_wczytaniem_ustawien.md`](../Template/Problemy/2026-12-22_Ukryte_miejsca_i_zakladki_widoczne_przed_wczytaniem_ustawien.md), kod: „czekanie na ustawienia” w `aplikacja/js/kampania.js`. Poniżej stan sprzed naprawy.

Aplikacja wyświetla mapę, nie czekając na ustawienia admina z bazy. Do ich nadejścia pokazuje stan domyślny z manifestu. Jeśli więc miejsce jest w manifeście widoczne, a admin zasłonił je w aplikacji, gracz z wolnym łączem przez chwilę je widzi. W próbie z ustawieniami opóźnionymi o 1,2 s miejsce było widoczne przez ponad sekundę. Tak samo zachowuje się ukryta zakładka.

* *Kogo nie dotyczy:* miejsc zasłoniętych już w manifeście (`"widocznyDomyslnie": false`), czyli zwykłych miejsc do odkrycia.
* *Rozwiązanie:* u Gracza i Edytora nie pokazywać map ani zakładek, dopóki `stan.wczytano.ustawienia` nie jest prawdą. Do tego czasu napis „Wczytywanie ustawień…”, a po ok. 10 s bez odpowiedzi komunikat o braku połączenia zamiast mapy.
* *Test:* e2e z opóźnionymi ustawieniami; zasłonięte miejsce i ukryta zakładka ani razu nie są widoczne.

**C2. Po nieudanym wczytaniu mapa nie wraca aż do odświeżenia strony.**
Wystarczy chwilowa przerwa w sieci. Poprawka to kilka wierszy w `przygotujMape()` (rozdz. 10.5) i jest w planie map hybrydowych.

**C3. Centrowanie z indeksu przy przesuniętych grupach.**
Z czytania kodu wynika, że środek miejsca wektorowego nie uwzględnia `transform` grupy, więc widok mógłby przesunąć się obok celu. Nie sprawdzono tego osobno. Nowe miejsca ze strefami liczą środek poprawnie. Zostawić, dopóki nie okaże się problemem.
