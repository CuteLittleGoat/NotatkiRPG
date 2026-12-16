# Rozbudowa NotatkiRPG o mapy hybrydowe (rastrowo-wektorowe)

**Data analizy:** 2026-12-16  
**Status:** propozycja — niewdrożone. Dokument nie stanowi polecenia automatycznego wdrożenia.  
**Stan odniesienia:** main, commit [0ad19ae](https://github.com/CuteLittleGoat/NotatkiRPG/commit/0ad19ae7cda9bcfbdf3ff345d283f538271ee972).  
**Zakres bieżącej zgody:** utworzenie wyłącznie niniejszego pliku na main. Zmiany kodu, map, manifestów, testów, reguł bazy i innych dokumentów wymagają odrębnego polecenia.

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

## 2. W skrócie

**Rekomendacja: rozszerzyć istniejący format SVG o bezpiecznie osadzone obrazy rastrowe i jawnie oznaczone przezroczyste strefy interaktywne.** Nie tworzyć drugiej przeglądarki map, osobnego systemu notatek ani nowej bazy.

MG skanuje mapę wioski, importuje ją do Inkscape, nakłada na karczmę, kuźnię, studnię i inne wybrane obiekty przezroczyste prostokąty, okręgi lub wielokąty i zapisuje SVG. Skrypt tworzy z niego mapę dla graczy. Gracz widzi oryginalną ilustrację, ale wybrane przez MG miejsca otwierają zwykłe karty miejsc w NotatkiRPG. Obsługują istniejące notatki, indeks, wyszukiwanie i ustawienia admina.

Nie trzeba przerysowywać budynków, dróg, napisów ani innych części mapy na wektory. Współrzędne obrazu i stref będą współdzielone, więc strefy nie przesuną się względem mapy podczas przybliżania i przesuwania.

Najważniejsze ograniczenia:

* Ukrycie strefy nie usuwa budynku narysowanego na wspólnym obrazie. Trzeba odróżnić odkrycie interakcji od ujawnienia grafiki. Aby ujawnić grafikę, należy przygotować jawne tło i osobną warstwę ujawnianą razem z miejscem.
* Repozytorium i pliki GitHub Pages są publiczne. Elementy ukryte tylko przez aplikację nie są prawdziwymi sekretami. Tak jak dotychczas, do mapy graczy nie wolno przenosić materiału wyłącznie dla MG.
* Obecna kontrola bezpieczeństwa potrafi analizować tekst i cechy elementów SVG, ale nie rozumie treści pikseli obrazu. MG musi ręcznie zatwierdzić obraz przeznaczony dla graczy.
* Obrazy nie powinny być automatycznie przemalowywane na zielono, czerwono ani bursztynowo. Motywy mogą zmieniać wektory i interfejs, a ilustracja pozostaje w oryginalnych kolorach.
* Rozszerzenie dopuszczające obrazy musi być wąskie i kontrolowane; nie należy odblokowywać wszystkich odnośników w SVG.
* Nie są potrzebne nowe dokumenty ani pola Firestore w rekomendowanym zakresie. Nie ma migracji notatek ani ustawień kont.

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

Przed implementacją należy sprawdzić, czy kod nie zmienił się od stanu odniesienia. Analiza statyczna nie zastępuje testu działającej aplikacji. Nie uruchomiono testów, nie połączono się z prawdziwą bazą i nie zweryfikowano działania nowego formatu w rzeczywistych przeglądarkach.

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

Autor tworzy rysunek poza aplikacją, np. w Inkscape. Admin korzysta ze znanych pól 👁 (widoczność) i ◈ (klikalność), podglądu gracza, wyboru motywu oraz mechanizmu odkrywania. Nie jest potrzebny nowy panel zarządzania współrzędnymi, upload obrazów do Firebase ani edytor map w przeglądarce.

Pierwsza wersja powinna zapewnić:

1. dowolne połączenie jawnego tła i zwykłych kształtów wektorowych;
2. strefy prostokątne, okrągłe, eliptyczne i wielokątne; opcjonalnie ścieżki o zamkniętym obrysie;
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

Specyfikacja (tabela elementów SVG, ok. wiersza 595 w analizowanym stanie) wprost zabrania `<image>`. W przeglądarce funkcja `oczysc(korzen)` w `mapa.js` (ok. 658–669) usuwa atrybuty `href`/`xlink:href`, jeżeli nie zaczynają się od `#`. Dotyczy to zarówno URL obrazów zewnętrznych, jak i obrazów w formie data URI. W konsekwencji sam import skanu do SVG i uruchomienie skryptu nie wystarczy: obraz straci odwołanie podczas wczytywania do aplikacji.

Python już zna `image` w `ZNACZNIKI_GRAFIKI` oraz potrafi uwzględnić prostokąt obrazu w obliczeniach geometrii (podobnie jak `rect`). Nie jest to jednak kompletna ani bezpieczna obsługa rastra. Brakuje kontraktu formatu i walidacji zawartości obrazu.

### 5.2. Interakcja

`PrzegladarkaMapy.wczytaj(adres, stany)` parsuje XML, oczyszcza SVG, importuje do dokumentu, odczytuje `viewBox`, rejestruje wszystkie `data-element` i `data-nalezy-do`, nadaje stan przed dołączeniem do DOM, a następnie podłącza gesty.

`przygotujDekoracje()` (ok. 112–184) tworzy przezroczyste strefy wzdłuż linii i pod napisami, wylicza prostokąty obrysów przez `getBBox()`, zapewnia minimalną strefę dla małych obiektów, rysuje narożniki wokół największych podpisów i kropkę notatek. Bez tekstowego podpisu miejsce może działać, ale obecnie nie otrzyma narożników wokół obszaru; kropka trafia w róg obwiedni grupy. Dlatego nie wystarczy użyć przypadkowego przezroczystego prostokąta. Potrzeba jawnej konwencji określającej, który kształt jest strefą i jak wyświetlać jego dekoracje.

CSS stosuje `pointer-events: none` na warstwie rysunku, a `pointer-events: auto` i kursor dłoni dla dostępnego miejsca. Strefy generowane przez aplikację mają przezroczyste wypełnienie. Klasy `el-niewidoczny`, `el-zasloniety`, `el-dostepny`, `el-nieklikalny`, `el-ma-notatki` oraz `wybrany` sterują prezentacją.

### 5.3. Dane

`Stan` oblicza dostępność na podstawie manifestu, mapy, roli i dokumentu `kampanie/{id}/ustawienia/mapy`. Odkrywanie i zasłanianie nie zależy od sposobu narysowania obiektu. Istniejące pola `elementyWidoczne.{id}` oraz `elementy.{id}` wystarczą. Zmiana id zerwałaby powiązania notatek, dlatego identyfikatory należy zachowywać również podczas zamiany mapy wektorowej na hybrydową.

**Wniosek:** mechanika potrzebna do kliknięć, synchronizacji i kart miejsc już istnieje. Rozbudować należy format rysunku i renderowanie, nie logikę biznesową.

## 6. Warianty techniczne i wybór

| Wariant | Zalety | Wady | Ocena |
|---|---|---|---|
| A. SVG z osadzonym obrazem w data URI i strefami SVG | Jeden układ współrzędnych, jeden plik mapy dla graczy, obecny pipeline i podgląd, brak zależności od adresów względnych i dodatkowych zapytań | Base64 zwiększa rozmiar danych o ok. 1/3 przed kompresją; większy XML; obrazy binarne utrudniają przegląd diffów | **Rekomendowany** |
| B. SVG wskazuje osobny lokalny PNG/JPG | Mniejszy SVG, osobny cache i prostsze podmienianie dużych obrazów | Rozwiązywanie ścieżek względem pliku mapy, GitHub Pages pod ścieżką repozytorium, walidacja URL, serwowanie podglądu, synchronizacja wersji, ryzyko pozostawienia materiału MG w osobnym pliku | Sensowna przyszła optymalizacja |
| C. HTML img + absolutnie pozycjonowany SVG lub canvas | Prosty obraz jako osobny zasób | Dwie warstwy wymagające synchronizacji zoomu, gestów, przesunięcia, proporcji i przycinania; osobny renderer i więcej regresji | Odradzany |
| D. Koordynaty w osobnym JSON, generator SVG | Łatwy import prostych punktów i prostokątów | Nowy format do utrzymania, trudniejsze złożone obrysy i edycja w Inkscape; nadal potrzeba renderowania | Opcjonalne przyszłe narzędzie wejściowe |
| E. Wektoryzacja całego skanu | Może działać w obecnym formacie | Niszczy wygląd odręcznego rysunku, tworzy tysiące ścieżek, niepotrzebna praca i obciążenie | Odradzany |

Wariant A zachowuje jeden plik SVG jako kontrakt pomiędzy narzędziem i aplikacją. Źródłowy obraz zostaje osadzony w SVG przez autora. Wygenerowany plik zachowuje osadzone, dozwolone obrazy. Dopuszczanie osobnych plików lokalnych lub zdalnych adresów URL należy odłożyć do osobnej decyzji; nie używać równolegle dwóch rozwiązań w pierwszym wdrożeniu.

Proponowane wdrożenie etapami: (1) jawne obrazy i strefy, (2) osobne warstwy ujawniane z użyciem tego samego mechanizmu, (3) ewentualne narzędzia usprawniające tworzenie rysunku. Etap 2 nie jest dowolnym fog of war. Oba pierwsze etapy można wdrożyć w jednym zadaniu pod warunkiem osobnej weryfikacji.

## 7. Proponowany kontrakt formatu SVG (do zatwierdzenia)

### 7.1. Współrzędne i wymiary

Przykładowy skan wioski ma 2400 × 1600 px. Ustawienie `viewBox="0 0 2400 1600"` powoduje, że jednostki SVG odpowiadają pikselom obrazu. Obraz zajmuje x=0, y=0, szerokość 2400 i wysokość 1600. Strefa karczmy o położeniu x=420, y=580 i rozmiarze 190 × 120 jest przypisana dokładnie do fragmentu tego obrazu.

Nie obliczać pozycji w pikselach ekranu ani procentach kontenera HTML. Całe przybliżanie i przesuwanie odbywa się w istniejącym `viewBox`.

Rekomendacja na pierwszą wersję: jeden samodzielny rysunek hybrydowy na zakładkę; `zrodlo.obszar` odpowiada pełnemu `viewBox` rysunku, a jawne tło pasuje do kadru. Wszystkie wymiary i współrzędne skończone, szerokości/wysokości dodatnie; bez rozbieżności proporcji obrazu i jego prostokąta. Drobne odchylenia wynikające z zaokrąglenia w edytorze należy jasno tolerować (np. 0,1% proporcji, ustalić po testach). Nie wymuszać położenia 0,0 na starych mapach wektorowych.

Nie dopuszczać bez ostrzeżenia do rozciągnięcia obrazu albo nieoczekiwanych marginesów wskutek `preserveAspectRatio`. Dla bazowego obrazu preferować zachowanie proporcji, jednoznaczne położenie i brak obrotu. Dla wersji pierwszej uprościć kontrakt: strefy w układzie głównym SVG, bez zagnieżdżonych transformacji, albo jawnie normalizować transformacje przy eksporcie; nie przyjmować pliku, którego położenia nie potrafimy prawidłowo zachować. Zwykłe wektory nadal obsługują dotychczasowe transformacje.

### 7.2. Obraz jako element SVG

Dopuścić element `image` wyłącznie w przestrzeni nazw SVG i wyłącznie z osadzonym, statycznym obrazem jednego z zatwierdzonych formatów. Proponowany zestaw pierwszej wersji: PNG i JPEG. WebP można dołączyć, jeżeli obie warstwy walidacji i testy przeglądarek potwierdzą jego poprawną obsługę i wykluczą animację; w przeciwnym razie komunikat polecający PNG/JPEG. Nie dopuszczać SVG jako obrazu wewnętrznego, HTML, GIF, APNG, animowanego WebP, innych formatów, URL HTTP(S), adresów lokalnych, `file:`, `blob:` ani `javascript:` w pliku źródłowym.

Format znormalizowany:

* `href="data:image/png;base64,..."` albo `href="data:image/jpeg;base64,..."`;
* przyjmować historyczne `xlink:href` używane przez edytory, normalizować do `href`; w razie dwóch sprzecznych wartości przerywać przygotowanie;
* nie wstawiać danych w CSS, `pattern`, `use`, `defs`, obce przestrzenie nazw ani inne elementy zamiast `image`;
* jawne tło ma znajdować się pod grafiką i strefami, nie przejmować kliknięć; opcjonalnie jawnie oznaczone `class="tlo-rastrowe"`;
* warstwy ujawniane zawierają obrazy w zwykłych grupach miejsca lub `data-nalezy-do`; nie w tle wspólnym;
* rekomendowane jest źródłowe oznaczenie każdego jawnego obrazu jako przeznaczonego dla graczy przez MG, z procedurą zatwierdzenia opisaną w sekcji 11. Sam atrybut nie stanowi gwarancji braku spoilerów.

### 7.3. Strefy klikalne

Proponowany nowy znacznik `data-strefa="true"` na kształcie należącym do `<g data-element="...">`. Nazwa i wartość do zatwierdzenia jako część specyfikacji, nie istnieją obecnie w kodzie.

* Jedna lub więcej stref na grupę; wszystkie otwierają to samo miejsce.
* Dozwolone kształty: rect, circle, ellipse, polygon; zamknięty path tylko jeśli walidacja geometrii i testy to potwierdzą.
* Geometria nie może być pusta, zerowa, nieskończona ani wykraczać poza kadr w sposób niezamierzony. Dla wielokąta min. trzy różne punkty i niezerowe pole; ostrzegać o samoprzecięciach. Nie dopuszczać otwartych ścieżek jako wypełnionych stref.
* Strefa ma być przezroczysta również w motywach fosforowych i w samym pliku SVG; autor nie musi polegać na usuniętym arkuszu CSS.
* Przezroczyste wypełnienie i wyłączony kontur to bezpieczniejsza podstawa niż `fill="none"`, ponieważ SVG domyślnie odróżnia obszar wypełniony od samej linii. Aplikacja jawnie ustawia zasady hit-testu. Nie stosować `visibility:hidden` ani `display:none` dla dostępnej strefy.
* Strefa nie wymaga widocznego tekstu `<text>`. Nazwa z manifestu pozostaje autorytatywna dla karty, indeksu i dostępności. `<title>` służy wyłącznie raportowi autora i jest usuwany z mapy dla graczy.
* Jeżeli grupa ma jawne wektorowe elementy graficzne, nie przemalowywać stref, ale zachować normalną mechanikę pozostałej grafiki. Dla grupy z jawnymi strefami rekomendowane jest ograniczenie kliknięć do stref, żeby przypadkowe elementy dekoracyjne nie zwiększały obszaru interakcji. Grupy bez znacznika zachowują dotychczasowy hit-test.
* Główna strefa: pierwsza oznaczona strefa w kolejności dokumentu; używana do centrowania z indeksu i umiejscowienia jednej kropki notatek. Kolejne strefy nie tworzą kolejnych wpisów w indeksie. Nie centrować pomiędzy oddalonymi strefami.
* Kolejność SVG pozostaje rozstrzygająca: duże regiony wcześniej, małe obiekty później. Niedostępny górny obszar nie może przechwycić kliknięcia dostępnego miejsca pod nim. Nie rozwiązywać automatycznie złożonych przecięć; autor otrzymuje ostrzeżenie w raporcie i poprawia kolejność.
* Minimalny cel dotykowy: zachować dotychczasowe rozszerzenie małych miejsc (w aktualnym kodzie MIN_STREFA) dla map wektorowych. Dla jawnych stref proponowane jest zachowanie dokładnej geometrii i ostrożne poszerzanie tylko małych punktów, po testach kolizji. Nie tworzyć jednego wielkiego prostokąta obejmującego rozłączne strefy. Na małym ekranie dostęp alternatywny przez indeks jest obowiązkowy.

### 7.4. Przykład źródłowy (fikcyjna wioska)

Poniższy kod ilustruje przyszły standard, nie jest gotowym plikiem do importu. Wielokropek w data URI musi zostać zastąpiony rzeczywistymi danymi obrazu. Współrzędne dobrano wyłącznie jako przykład.

~~~xml
<svg xmlns="http://www.w3.org/2000/svg"
     viewBox="0 0 2400 1600" width="2400" height="1600">
  <image class="tlo-rastrowe" x="0" y="0" width="2400" height="1600"
         href="data:image/jpeg;base64,..." />

  <g data-element="wioska-karczma">
    <title>Karczma</title>
    <rect data-strefa="true" x="420" y="580" width="190" height="120"
          fill="transparent" stroke="none"/>
  </g>

  <g data-element="wioska-studnia">
    <title>Studnia</title>
    <circle data-strefa="true" cx="1130" cy="790" r="52"
            fill="transparent" stroke="none"/>
  </g>

  <g data-element="wioska-kuznia">
    <title>Kuźnia</title>
    <polygon data-strefa="true" points="1560,640 1730,600 1790,740 1600,780"
             fill="transparent" stroke="none"/>
  </g>

  <!-- Jawna grafika wektorowa oraz klikalność w zwykłym formacie. -->
  <g data-element="wioska-brama">
    <title>Brama</title>
    <rect x="200" y="1200" width="70" height="30" fill="#806850"/>
    <text x="235" y="1250" font-size="26" text-anchor="middle">Brama</text>
  </g>
</svg>
~~~

Przykładowy fragment manifestu (bez kompletnej konfiguracji kampanii):

~~~json
{
  "mapy": [
    {
      "id": "wioska",
      "nazwa": "Wioska",
      "plik": "mapa_wioska.svg",
      "kolor": "oryginalny",
      "widocznaDomyslnie": true,
      "zrodlo": {
        "plik": "Rysunek_wioska.svg",
        "obszar": "0 0 2400 1600"
      }
    }
  ],
  "kategorie": {"budynki": "Budynki"},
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
    }
  ]
}
~~~

Pozostałe miejsca dopisuje MG analogicznie. Nie tworzyć nowego schematu manifestu, jeśli wystarczą istniejące pola. Można rozważyć opcjonalny znacznik mapy hybrydowej w manifeście jedynie wtedy, gdy jest niezbędny do egzekwowania odrębnych reguł walidacji; nie zapisywać go w Firestore. Preferowany jest automatyczny wybór zachowania na podstawie zwalidowanej zawartości SVG. Brak znacznika stref oznacza dotychczasowe działanie.

### 7.5. Kolejność warstw

Od spodu do góry:

1. jawne tło rastrowe;
2. jawne wektory dekoracyjne i ewentualne jawne regiony;
3. warstwy grafiki do odkrycia w odpowiednich miejscach;
4. interaktywne strefy (duże przed małymi);
5. automatyczne dekoracje aplikacji (narożniki, kontury, kropki).

Jeśli element ma grafikę i strefy w jednej grupie, należy zachować odpowiednią kolejność w grupie. Grafikę wymagającą innej kolejności umieścić w `data-nalezy-do`. Warstwa dekoracji nigdy nie powinna samodzielnie blokować kliknięć. Nie dodawać osobnego HTML overlay ani niezależnego skalowania.

## 8. Widoczność, klikalność i odkrywanie

### 8.1. Tabela stanów dla gracza

| 👁 widoczne | ◈ klikalne | Grafika miejsca należąca do grupy | Strefa, karta i indeks |
|---|---|---|---|
| Nie | Nie | Niewidoczna | Niewidoczne, brak fokusu i interakcji |
| Nie | Tak (niespójne dane) | Niewidoczna | Nadal niedostępne — widoczność ma pierwszeństwo |
| Tak | Nie | Widoczna | Brak wskazówek i kliknięć, karta niedostępna z indeksu |
| Tak | Tak | Widoczna | Aktywna strefa, oznaczenie i karta |

W każdym z tych stanów wspólne jawne tło pozostaje niezmienione. Admin widzi wszystkie miejsca dostępne do zarządzania (także nieklikalne i zasłonięte), z odróżnialnymi dekoracjami zgodnymi z dotychczasową konwencją. Podgląd gracza ma rzeczywiście odtwarzać stan gracza, nie tylko zmieniać kolory.

### 8.2. Trzy różne przypadki

**A. Budynek jawny od początku, karta ujawniana później.** Budynek jest częścią tła. MG może zaznaczyć strefę, ale ustawić 👁 i/lub ◈ na nie. Gracz zobaczy budynek, lecz nie otrzyma wskazówki, że istnieje przypisana karta. Po odkryciu pojawi się oznaczenie strefy i ewentualnie dostęp do karty. Nie obiecywać, że budynek zniknie.

**B. Budynek pojawia się na mapie dopiero po odkryciu.** Przygotować tło bez budynku, a w osobnym obrazie (np. przezroczysty PNG) umieścić wyłącznie grafikę budynku. Położyć ją dokładnie w miejscu docelowym, wewnątrz grupy miejsca lub w `data-nalezy-do`. Skrypt zachowuje tę warstwę, aplikacja ukrywa ją przed odkryciem. Po zasłonięciu znów widoczne jest naturalne tło. Ta sama technika pozwala na stopniowe odsłanianie fragmentów herbu, planu budynku lub mapy terenu. Nie jest to mechanizm ochrony tajemnic przed osobą czytającą pliki.

**C. Prawdziwy sekret MG.** Nigdy nie umieszczać go w jawnych pikselach ani warstwach przeznaczonych do odkrycia, jeśli gracz nie powinien móc pobrać go z publicznych plików. Oznaczenie osobnego elementu jako `tylko-mg` pozwala usunąć go z wygenerowanego SVG; źródłowy rysunek i jego historia nadal mogą być dostępne w repozytorium. Zgodnie z obecną polityką repozytorium nie zmieniać zasad publikacji w ramach tego zadania. Materiał wymagający rzeczywistej poufności przechowywać poza publicznym repozytorium.

### 8.3. Dlaczego nie domyślna maska na wspólnym obrazie?

Zasłonięcie prostokątem nie usuwa pikseli z pliku i może pozostawić widoczne brzegi, napisy, drogi lub sam kształt maski, zdradzając lokalizację tajemnicy. Ukrycie odkrywanego elementu i pokazanie maski wymaga odwróconej logiki stanu, której `data-nalezy-do` dziś nie zapewnia. Nie wprowadzać odwróconych masek w pierwszej wersji. Jeżeli użytkownik zechce dodatkowo maskować istniejące fragmenty bez edycji obrazu, zaprojektować osobny wariant z wyraźnie opisanym ograniczeniem: maska to kosmetyka, nie zabezpieczenie.

### 8.4. Synchronizacja

Zachować istniejące potwierdzenie odkrycia, anulowanie, pojedynczy zapis przy zasłanianiu, przyciski zbiorcze nieodkrywające nowych miejsc, przywracanie domyślnych i reakcję innych otwartych kart na zmianę. Przy odkryciu powinien migać lub podświetlać się znacznik strefy także wtedy, gdy jej wypełnienie jest całkowicie przezroczyste. Nie migać całym tłem. Jeżeli wybrany element przestanie być dostępny, zamknąć/odświeżyć jego kartę zgodnie z obecnym zachowaniem i wyłączyć fokus. Nie odsłaniać miejsc w oczekiwaniu na ustawienia z Firestore; zweryfikować stan początkowy i ponowne nadanie stanu po asynchronicznym ładowaniu obrazu.

## 9. Wygląd i ergonomia

### 9.1. Strefa w normalnym widoku

Proponowany standard: wypełnienie niewidoczne, dyskretne narożniki wokół obwiedni strefy dostępnej, bez automatycznego dopisywania nazwy do odręcznej mapy. Zaznaczenie: cienki kontrastowy obrys rzeczywistego kształtu albo narożniki z delikatnym podświetleniem wnętrza; nie zasłaniać ilustracji. Przy najechaniu, fokusie i wyborze wzmocnić obrys. Kolor nie powinien być jedyną wskazówką; stan admina odróżnić także przerywaną linią lub innym kształtem. Na urządzeniach dotykowych użytkownik widzi oznaczenie przed dotknięciem, nie musi zgadywać na podstawie hover.

Alternatywa: całkowicie niewidoczne strefy aż do najechania. Pozostawia obraz idealnie niezmieniony, ale na telefonie utrudnia odkrycie klikalnych obiektów. Odradzana jako jedyne zachowanie. Opcjonalny przełącznik „Pokaż strefy” mógłby później służyć autorowi; w pierwszej wersji wystarczą istniejące wskazówki admina i ewentualnie podgląd diagnostyczny narzędzia.

### 9.2. Wskaźniki notatek i dostępność

Jedna kropka na miejsce przy głównej strefie, o stałej względnej lokalizacji przy jej obwiedni. Dla małych stref uważać na nakładanie się kropki i obrysu. Kropka nie jest niezależnym celem kliknięcia; kliknięcie prowadzi do tej samej karty lub przepuszcza zdarzenie do strefy. Dla stref bez tekstu generować narożniki z obwiedni, nie z niewidocznego tekstu. Zapewnić `role="button"`, `tabindex="0"`, aria-label z manifestu i aktywację Enter/Spacja zgodnie z istniejącymi zdarzeniami. Element ukryty lub niedostępny nie może znaleźć się w kolejności tabulacji. Fokus musi być czytelny na jasnym i ciemnym obrazie. Indeks jest alternatywą dla osób, które nie mogą korzystać z bezpośredniego wskazywania.

### 9.3. Motywy

Rastry zachowują swoje kolory niezależnie od wybranego motywu. Zmieniają się kolory interfejsu i normalnych wektorów według istniejących reguł. Nie stosować globalnego filtra CSS, inwersji, przeliczenia kolorów pikseli ani przebarwiania transparentnych stref. W motywie oryginalnym grafika wektorowa i obraz wyglądają zgodnie ze źródłem poza dotychczasowymi dekoracjami aplikacji. W pozostałych motywach wektory na obrazie mogą potrzebować kontrastowego obrysu. Udokumentować różnicę w ustawieniach mapy i instrukcji MG.

## 10. Szczegółowy plan zmian w kodzie

Nazwy nowych funkcji i klas w tej sekcji są propozycją, nie istniejącymi API. Wdrożenie powinno utrzymać polskie nazwy identyfikatorów bez znaków diakrytycznych, czysty JS i standardową bibliotekę Pythona, bez kroku budowania i bez nowych bibliotek runtime.

### 10.1. narzedzia/przygotuj_mape.py

Najważniejsze prace:

1. Uzupełnić docstring i specyfikację wejścia. Rozpoznać `image` i `data-strefa`, zachować dotychczasowe zachowanie plików bez tych elementów.
2. Po odczycie źródła usunąć `tylko-mg` jak dotychczas. Wykonać walidację pozostałych obrazów przed kopiowaniem i publikowaniem; w razie błędu zatrzymać całe generowanie przed zapisem któregokolwiek pliku. Złośliwy/nieprawidłowy materiał usuwany z grup MG nie powinien być dekodowany ani raportowany treściowo. Kontrola całkowitego rozmiaru wejścia musi jednak działać jeszcze przed parsowaniem.
3. Dodać funkcję walidacji osadzonego obrazu (np. `sprawdz_obraz_rastrowy`) z zamkniętą listą MIME, ścisłym dekodowaniem Base64, limitami, sprawdzeniem sygnatury i nagłówka wymiarów, wykrywaniem animacji oraz niedozwolonych odnośników. Normalizować href. Zabezpieczyć się przed zbyt dużymi deklarowanymi wymiarami, a także rozmiarem całego pliku. Patrz sekcja 11.
4. Nie traktować kontroli nagłówka jako pełnego dekodera obrazu. PNG: odczytać sygnaturę, IHDR, kontrolować granice chunków i obecność IEND, odrzucić acTL (animacja); ograniczyć metadane; zweryfikować kompletność i integralność w zakresie możliwym bez zewnętrznego dekodera. JPEG: odczytać znaczniki SOF i wymiary, sprawdzić granice segmentów, odrzucać nieobsługiwane warianty i nieprawidłowe struktury. Nie dekompresować nieograniczenie danych pikseli w Pythonie. Pełny test wyświetlenia pozostaje konieczny w przeglądarce/podglądzie. Jeśli walidacja statycznych JPEG jest niewystarczająca w założonej technologii, ograniczyć pierwszy etap do PNG i bezpiecznego eksportu JPEG do PNG.
5. Uzupełnić kontrolę geometrii `prostokat_otaczajacy` i `wytnij_obszar` o testy obrazów oraz stref. Obraz już jest traktowany podobnie do prostokąta; trzeba sprawdzić transformacje, przycięcie i poprawność proporcji. Nie zakładać, że przycięcie SVG usuwa piksele poza kadrem. Dla hybrydy preferować pełny kadr; nie publikować obrazów z tajnymi fragmentami ukrytymi poza kadrem.
6. Rozszerzyć `odczytaj_elementy` i/lub osobną funkcję walidacji stref. Sprawdzić typ kształtu, poprawną grupę nadrzędną, atrybuty, geometrię, kolejność i spójność z manifestem. Grupy z `data-strefa` poza `data-element` odrzucać. Nie dopisywać nowych miejsc automatycznie. Raportować liczbę obrazów, sumaryczny rozmiar, wymiary i liczbę stref (bez danych obrazów i bez tekstów MG).
7. W `Przemalowanie.przemaluj` wprowadzić jawne wyłączenie obrazów i stref z klas ds-f*, ds-s* itd. Przezroczystość stref powinna być znormalizowana w zwykłych atrybutach. Nie polegać na style usuwanym przez generator; nie przepisywać niebezpiecznego CSS z rysunku. Zachować przemalowanie pozostałych wektorów i wszystkie dotychczasowe motywy.
8. W `przygotuj_mape` zachować usuwanie tytułów, metadanych SVG, stylów źródłowych i nieużywanych definicji, prefiksowanie id i zakres motywów. Zweryfikować, że dane Base64 nie są analizowane przez wyrażenia dotyczące tekstu MG, kolorów lub odwołań url(#...). Przeszukiwać właściwe atrybuty, a nie payload; w żadnym komunikacie nie wypisywać payloadu.
9. `sprawdz_czesci` i `data-nalezy-do`: potwierdzić poprawną obsługę grup zawierających obraz. Nie dopuścić do pozostawienia w wyjściu danych obrazu MG przez zduplikowane definicje, odwołania lub metadane. W pierwszej wersji nie dopuszczać obrazów wewnątrz defs/use/pattern, co upraszcza kontrolę.
10. `main`: zachować tryb `--sprawdz` i przygotowywanie wszystkich map przed zapisem. Rozważyć zapis plików tymczasowych i atomową podmianę, jeśli objętość zwiększa ryzyko częściowego zapisu przy awarii dysku; nie obiecywać pełnej transakcyjności wielu plików. Testy mają wykazać, że błąd walidacji nie zmienia żadnego istniejącego pliku. Utrzymać deterministyczne wyniki generowania i kontrolę aktualności.

### 10.2. aplikacja/js/mapa.js — wczytanie i oczyszczanie

Zmienić funkcję `oczysc(korzen)` w sposób zawężony. Obecne odrzucanie skryptów, foreignObject, iframe, object, embed i zdarzeń on* zachować. Ograniczony wyjątek dla href/xlink:href może dotyczyć wyłącznie zwalidowanego SVG image z dozwolonym data URI. Żaden inny element nie uzyskuje prawa do adresów zewnętrznych lub data URI. Dla obrazów brak prawidłowego adresu, obcy typ, konflikt dwóch href lub przekroczony limit powinien spowodować kontrolowany błąd ładowania, a nie ciche pozostawienie pustej mapy.

Walidacja przeglądarkowa jest drugą linią kontroli, niezależną od generatora. Nie ufać deklarowanemu MIME bez sprawdzenia danych; sprawdzić limity przed dekodowaniem. Uwzględnić różne przestrzenie nazw i zakodowane/obfuskowane atrybuty. W szczególności nie używać ogólnego warunku startsWith("data:image/"). Kontrola istniejących innych wektorowych elementów i źródłowego CSS nie jest pełnym sanitizatorem dowolnego SVG. Nie deklarować, że dowolny plik z Internetu stał się bezpieczny. Przeanalizować potrzebę odrzucania aktywnych elementów, obcych namespace, xml:base, zewnętrznych url(...) w atrybutach/stylach i reguł CSS powodujących pobrania. Jeśli wykryto lukę niezwiązaną z rozszerzeniem, opisać ją osobno; blokada nowych wektorów ataku jest częścią tego zadania, szeroka przebudowa zabezpieczeń nie.

W `wczytaj`: zwalidować XML i obrazy przed dołączeniem do DOM; stosować ograniczenie rozmiaru odpowiedzi (Content-Length jedynie jako wstępna wskazówka; rzeczywisty limit bajtów przy pobieraniu), sprawdzić poprawność kadru i ustawić stan widoczności. Ustalić niezawodny sposób wykrywania błędów dekodowania obrazu, np. wcześniejsze kontrolowane dekodowanie przy pomocy Image/decode i obsługi odrzuconych obietnic lub zdarzeń load/error, z limitem czasu. Nie rozpakowywać obrazów wielokrotnie. Zweryfikować kolejność w Chromium, Firefox i WebKit — SVG image może zachowywać się inaczej niż HTML img. Nie wyświetlać niekompletnej mapy z aktywnymi strefami nad pustym tłem; pozostawić czytelny komunikat i możliwość ponownego wczytania/zmiany zakładki.

Przy zmianie zakładki w trakcie ładowania, wylogowaniu lub zmianie widoczności anulować lub ignorować spóźnione zakończenia ładowania. Nie przywracać starego stanu widoczności. W `kampania.js` przejrzeć obecne ponowne wywołanie `ustawStany(stanyElementow(mapa))` po wczytaniu; zachować jego funkcję i testować wyścig zdarzeń przy wolnym dekodowaniu rastra. Nie modyfikować procesu logowania.

### 10.3. aplikacja/js/mapa.js — strefy i dekoracje

W `przygotujDekoracje()` rozpoznać strefy po znaczniku. Dla takich grup:

* nie traktować całej ilustracji/warstwy graficznej jako strefy;
* uzyskać obwiednię każdej strefy i przeliczyć ją na właściwy układ współrzędnych, jeśli dopuszczono transformacje; uwzględnić transformację samego kształtu i przodków; nie mylić `getBBox()` z pikselowym `getBoundingClientRect()`;
* wygenerować dekorację w obrębie grupy, bez aktywnego pointer-events na dekoracji; dla obrysu używać kopii tylko bezpiecznych atrybutów geometrii, bez kopiowania dowolnego style, href, id, on* itd.;
* zachować jeden środek i jedną kropkę dla pierwszej strefy; pozostałe strefy mogą mieć własne oznaczenie, ale nie osobne kropki;
* przy braku możliwości zmierzenia elementu zaczekać na pokazanie mapy, jak obecnie, i nie generować NaN ani zerowej obwiedni; błędna geometria powinna zostać wykryta także wcześniej;
* zachować idempotencję ponownej dekoracji: usuwać poprzednie `el-dekor`, czyścić nieaktualne środki, nie duplikować eventów ani znaczników;
* pozostawić dotychczasową ścieżkę dla grup bez `data-strefa`, łącznie z narożnikami wokół tekstu i poszerzeniem linii.

W `ustawStany` zachować wszystkie dotychczasowe klasy, dostępność z manifestu, aria-label, tabindex i wyłączanie wybranych miejsc. Odkrywanie i ukrywanie obrazów należących do miejsca ma korzystać z tych samych stanów, bez osobnego rejestru odsłoniętych pikseli.

W zdarzeniach wyboru sprawdzić, czy target jest właściwą strefą i czy grupa nadal jest dostępna; nie ufać tylko temu, że zdarzenie pochodzi z SVG. Dla zwykłych map nie zmieniać dotychczasowej obsługi. Zachować przeciąganie od początku ruchu na obrazie lub strefie, próg ruchu przed pointer capture, klawiaturę, pinch i zachowanie przy puszczeniu drugiego palca. Nie wprowadzać niezależnych event listenerów do każdego obrazu.

### 10.4. aplikacja/css/slate.css

Dodać reguły o wąskim zakresie dla obrazu i jawnych stref, np. `.plansza svg [data-strefa]` i klasy generowanych dekoracji. Zapewnić:

* obrazy i dekoracje nie przechwytują interakcji, chyba że jest to świadomie przewidziana strefa;
* strefy domyślnie `pointer-events:none`, z włączaniem np. `pointer-events:visibleFill` wyłącznie przy dostępnej grupie; kontrolować dziedziczenie i specyficzność reguł;
* wypełnienie zawsze transparentne w stanie spoczynku, nawet pod motywami; oddzielna dekoracja może zmieniać wygląd na hover/focus/wybór;
* ukryte grupy i dzieci pozostają niewidoczne i nieklikalne nawet jeśli źródło ma własne style; używać dotychczasowego visibility zamiast display:none, aby geometria była mierzalna;
* obrys kontrastowy na jasnych i ciemnych tłach, stała grubość przy zoomie (vector-effect: non-scaling-stroke tam, gdzie potrzeba); nie używać filtrów na wielkich rastrowych warstwach;
* odrębny wygląd admina, zasłoniętych i nieklikalnych miejsc, podgląd gracza;
* animacja odkrycia jest widoczna na dekoracji, również gdy nie ma tekstu. Rozważyć poszanowanie prefers-reduced-motion, nie przerywać jednak istniejącego sygnału tekstowego;
* istniejące reguły dla wektorów pozostają niezmienione. Sprawdzić, czy żadna klasa motywu nie zmienia opacity obrazu.

### 10.5. Pozostałe moduły aplikacji

| Moduł | Zalecenie |
|---|---|
| kampania.js | Zweryfikować adresy plików, cykl wczytywania, wyścigi ustawień, błędy dekodowania, wybór z indeksu i przejście na mapę szczegółową. Zmieniać tylko jeśli potrzebne. |
| stan.js | Nie zmieniać semantyki 👁 i ◈. Nie dodawać pola „odkryte piksele”. Testować również stan niespójny. |
| odkrycia.js | Zachować potwierdzenia i istniejące zapisy. Bez zmian schematu. |
| indeks.js, panel.js, notatki.js, karty.js, formularze.js | Nie tworzyć osobnych kart/indeksu dla rastra. Testować identyczne zachowanie, powiązanie id i role. |
| admin.js | Zachować dotychczasowe ustawienia; ewentualnie wyjaśnić znaczenie widoczności strefy na jawnym tle, bez nowej właściwości w bazie. |
| dane.js, firebase.js, kopia.js, kopia-format.js, firestore.rules | Bez zmian w rekomendowanym zakresie. Nie zapisywać obrazów do kopii CSV ani bazy; są zasobami repozytorium. |
| sesja.js, logowanie.js, start.js | Bez zmian. |

Uwaga: `Stan.rodzajNotatki` klasyfikuje notatkę o niedostępnym miejscu jako „bez-miejsca”. Nie zakładać, że zasłonięcie miejsca zapewnia poufność treści wcześniej zapisanej notatki. To istniejące zachowanie, którego nie należy zmieniać po cichu. Test regresyjny powinien potwierdzić brak ujawnienia nazwy/aliasu, wskaźnika i interakcji nowej strefy; ewentualne zmiany widoczności treści notatek wymagają osobnej decyzji.

### 10.6. narzedzia/podglad_mapy.cjs

Podgląd używa `page.setContent`, osadza SVG i obecnie czeka 150 ms. To może nie wystarczyć dla dużego obrazu. Dodać deterministyczne oczekiwanie na gotowość obrazów lub kontrolowaną walidację dekodowania, timeout i błąd z kodem wyjścia różnym od zera. Nie uznawać pustego obrazu za udany podgląd. Nie używać zewnętrznych URL. Utrzymać cztery motywy, `--wycinek` i `--na-start`; ostatni ukrywa grupy data-element i data-nalezy-do, więc powinien ukrywać też należące do nich rastry. Podgląd samego SVG nie jest pełnym testem dekoracji aplikacji. Opcjonalnie dodać przełącznik diagnostycznego rysowania stref dla autora (bez zmiany pliku SVG); pokazać geometrię, główną strefę i kolejność, nie wyświetlać materiału MG w trybie dla graczy. Testy pełnego UI pozostają konieczne.

## 11. Bezpieczeństwo, prywatność i limity

### 11.1. Zasada minimalnego wyjątku

Plik SVG jest częścią strony po document.importNode, a nie tylko biernym obrazkiem. Wprowadzenie obsługi dowolnych href, data URI, aktywnych formatów lub stylów mogłoby pozwolić na wykonywanie kodu, wysyłanie żądań lub psucie interfejsu. Dozwolony wyjątek dotyczy tylko danych statycznego PNG/JPEG w atrybucie obrazu. Walidacja generatora i przeglądarki ma być niezależna. Nie używać innerHTML dla treści notatek lub opisu.

Odrzucać adresy zdalne, względne, //host, file, blob w źródle, javascript, data:text/html, data:image/svg+xml, nietypowe kodowanie zamiast Base64, niewłaściwy MIME i sygnaturę, zduplikowane sprzeczne href, atrybuty on*, elementy aktywne, nieprawidłowe przestrzenie nazw i nowe sposoby pobierania danych. Zachować legalne lokalne odwołania #id potrzebne wektorom. Dla danych nie stosować odkodowania URL, które pozwoli ominąć kontrakt. Testować zarówno źródła złośliwe, jak i ręcznie podmienione wyjście generatora. Zakaz zewnętrznych żądań dotyczy zasobów mapy, nie istniejącego Firebase i innych jawnie wykorzystywanych usług aplikacji.

### 11.2. Obrazy jako nośnik spoilerów

Kontrola `kontrola_bezpieczenstwa` nie jest OCR i nie rozpozna napisów, ukrytej strzałki, czerwonej przerywanej linii, sekretu w pikselach ani informacji w metadanych PNG/JPEG. Tego nie naprawi odczyt samego XML. Wycięcie fragmentu przez viewBox/clipPath nie usuwa reszty danych obrazu. Przezroczystość w edytorze nie gwarantuje fizycznego usunięcia pikseli; kadrowanie warstwy lub maska nie wystarcza.

Procedura przed publikacją:

1. Pracować na kopii obrazu dla graczy, nie na oryginale z dopiskami MG.
2. Fizycznie usunąć tajne treści w edytorze rastrowym i wyeksportować nowy, spłaszczony obraz o docelowym kadrze. Jeśli obraz ma obszary alfa, zweryfikować również ukryte dane kolorów w przezroczystych pikselach.
3. Usunąć EXIF (w tym GPS), komentarze, miniatury, dane autora i zbędne metadane; zachować jedynie potrzebne profile koloru, jeśli bezpieczny eksport to zapewnia. Sprawdzić orientację JPEG i zapisać ją fizycznie w pikselach, nie polegać na EXIF. Nie obiecywać, że prosty odczyt nagłówków automatycznie usuwa metadane.
4. Obejrzeć pełny obraz w 100% skali i wszystkie ujawniane warstwy osobno, również poza planowanym kadrem.
5. Obejrzeć wygenerowaną mapę w trybie normalnym i `--na-start`, sprawdzić zawartość osadzonych obrazów, następnie zatwierdzić publikację. W razie sekretu popełnionego wcześniej sam nowy commit nie usuwa go z historii Git ani z kopii/cache.
6. Używać własnych lub licencjonowanych ilustracji. Nie publikować cudzych map bez odpowiedniego prawa do dystrybucji; skan zakupionego podręcznika nie oznacza automatycznie zgody na publiczny GitHub.

Jeśli potrzeba w pełni tajnych plików, wymaga to odrębnego hostingu i autoryzacji. Aktualne logowanie/Firestore nie zapewniają kontroli dostępu do plików GitHub Pages.

### 11.3. Proponowane limity początkowe

Limity są propozycją do zatwierdzenia i pomiarów, nie zmierzonymi możliwościami obecnej aplikacji.

| Parametr | Zalecenie autorskie | Proponowana twarda granica |
|---|---|---|
| Dłuższy bok obrazu | 1600–3000 px | 4096 px |
| Liczba pikseli w pojedynczym obrazie | ok. 4–8 mln | 12 mln |
| Dane skompresowanego obrazu po dekodowaniu Base64 | zwykle 0,3–2 MiB | 5 MiB |
| Suma danych osadzonych obrazów na mapę | poniżej 3 MiB | 8 MiB |
| Suma pikseli wszystkich obrazów na mapę | możliwie mała | 20 mln |
| Liczba obrazów na mapę | 1 tło + potrzebne warstwy | 32 |
| Rozmiar całego pliku SVG hybrydowego | poniżej 5 MiB | 16 MiB |

Każdy limit ma być identyczny w generatorze i aplikacji dla map hybrydowych (wspólna specyfikacja i test zgodności). Nie wprowadzać nowych limitów starych map bez sprawdzenia ich rozmiarów i decyzji. Ograniczenie pobierania z nieznanym Content-Length wymaga osobnego bezpiecznego maksymalnego rozmiaru odpowiedzi, ustalonego po pomiarze istniejących map; po rozpoznaniu hybrydy zastosować jej limity. Sprawdzać rozmiary przed alokacją, nie używać rozbudowanych wyrażeń regularnych nad megabajtami danych w pętli. Rozmiar zakodowany Base64 to 4 × ceil(n/3) znaków, przed ewentualną kompresją HTTP. Obraz 4000 × 3000 po dekodowaniu do RGBA to ok. 48 MB (45,8 MiB), bez dodatkowych kopii przeglądarki i pamięci GPU. Mały JPG może rozpakować się do bardzo dużego bufora.

Dla ilustracji nieprzezroczystej preferować rozsądnie skompresowany JPEG, a dla rysunku kreskowego i warstw alfa PNG. Nie zmniejszać obrazów automatycznie bez wiedzy MG (może to zmienić geometrię, szczegóły i kolory). Komunikat przekroczenia limitu ma podać mapę, indeks obrazu, rodzaj i wartość limitu oraz instrukcję zmniejszenia obrazu; nie wypisywać danych Base64 ani tajnych nazw. Duże obrazy zwiększają też historię Git — zmiana jednego piksela może znacząco zmienić plik binarny i jego kodowanie. Nie stosować Git LFS bez osobnej decyzji i sprawdzenia obsługi przez Pages.

### 11.4. Macierz zagrożeń

| Zagrożenie | Skutek | Ochrona i weryfikacja |
|---|---|---|
| Zbyt szeroki wyjątek href | Kod/obce żądania w kontekście aplikacji | Allowlista image/MIME, niezależna walidacja, test przechwycenia żądań |
| Sekrety w pikselach, metadanych, poza kadrem | Ujawnienie wiedzy MG | Eksport czystego obrazu, kontrola ręczna pełnych danych i podglądu |
| Błąd dekodowania | Puste tło, strefy „w powietrzu” | Wykryć błąd, nie aktywować mapy, umożliwić ponowienie |
| Bardzo duży obraz lub wiele warstw | Brak pamięci, zacinanie na telefonie | Limity bajtów, wymiarów, sumy pikseli, test urządzeń |
| Niezgodne współrzędne/proporcje | Kliknięcia w niewłaściwe obiekty | Jeden viewBox, walidacja kadru i test geometryczny |
| Motyw przemaluje strefę | Niechciane kolorowe pola | Wyłączenie w generatorze i CSS, porównanie motywów |
| Ukryte miejsce mignie przy wczytaniu | Spoiler podczas sesji | Stan przed DOM, obserwacja pierwszych klatek i opóźnionych danych |
| Ukryte strefy przejmują kliknięcia | Gracz nie może wybrać jawnego miejsca | Jawny pointer-events, test z nakładającymi się strefami |
| Brak oznaczenia na dotyku | Gracz nie znajduje karty | Narożniki i indeks, test telefonu i klawiatury |
| Zmiana identyfikatorów | Osierocone notatki/ustawienia | Zachować id, test zmiany typu mapy bez migracji |
| Zmiana gestów | Regresja tabletów | Nie przepisywać mechanizmu gestów, pełne e2e |
| Niespójne generowanie | Stare lub częściowo zmienione mapy | Walidacja wszystkich przed zapisem, deterministyczny generator, kontrola aktualności |
| Publiczny obraz chroniony prawem autorskim | Nieuprawniona publikacja | Ustalenie licencji i akceptacja MG przed commitem |

## 12. Instrukcja dla MG — tworzenie i aktualizacja mapy

Po wdrożeniu dokumentacja powinna zawierać instrukcję krok po kroku, także dla osoby bez znajomości kodu:

1. Zeskanuj mapę lub przygotuj zdjęcie. Wyprostuj perspektywę, obróć, przytnij i usuń dopiski MG w edytorze obrazu. Eksportuj czysty PNG/JPEG w docelowej rozdzielczości.
2. Otwórz Inkscape, zaimportuj obraz z opcją **osadź**, nie „połącz” (link). Dopasuj stronę do obrazu. Ustaw jednostki i viewBox; zachowaj proporcje.
3. Zablokuj warstwę z tłem. Na osobnej warstwie obrysuj wybrane budynki, napisy, regiony, studnie itp. Nie trzeba obrysowywać wszystkiego. Można na czas edycji użyć widocznego koloru pomocniczego.
4. Zgrupuj obszary należące do jednego miejsca. Nadaj grupie `data-element`, a właściwym kształtom `data-strefa="true"` (np. edytorem XML Inkscape albo późniejszym prostym narzędziem autorskim). Zwykła nazwa warstwy lub id Inkscape nie zastępuje data-element. Uporządkuj duże regiony poniżej małych. Jeśli Inkscape eksportuje zagnieżdżone grupy warstw lub transformacje, znormalizuj je do uzgodnionego kontraktu; instrukcja ma pokazać dokładne czynności zweryfikowane na konkretnej wersji Inkscape, a nie zgadywać nazwy menu.
5. Nadaj jawny tytuł grupy. Usuń kolor pomocniczy stref, ustaw wypełnienie przezroczyste. Zapisz jako SVG zgodny ze specyfikacją, z osadzonymi obrazami. Nie ufaj automatycznie eksportowi edytora; sprawdź raport generatora.
6. Jeśli miejsce ma być ujawniane graficznie, przygotuj jawne tło bez tego elementu i dodaj osobny fragment obrazu z przezroczystością we właściwej grupie. Materiał MG trzymaj oddzielnie. Nie używaj maski zasłaniającej sekret w jednym obrazie.
7. Dodaj plik rysunku do folderu kampanii, uzupełnij manifest według dotychczasowej konwencji i zdecyduj, które miejsca są widoczne i klikalne. Wygeneruj mapę graczy skryptem. Nie edytuj ręcznie `mapa_*.svg`.
8. Uruchom podgląd wszystkich motywów i podgląd na start. Sprawdź każdy obszar i położenie na telefonie/komputerze. Zatwierdź jawność wszystkich obrazów. Dopiero potem opublikuj zgodnie z zasadami repozytorium.

Przy aktualizacji obrazu: zachować kadr i proporcje albo świadomie przeliczyć geometrię wszystkich stref; sprawdzić, czy przesunięcia wynikające z nowego skanu nie rozjechały obrysów. Zachować id miejsc, mapy i kampanii. Zmienić wersjaMapy zgodnie z aktualną procedurą, ponownie uruchomić generator i podglądy. Nie zakładać, że sama podmiana obrazu w innym rozmiarze będzie poprawna. Notatki i ustawienia pozostają w bazie, o ile identyfikatory się nie zmieniły. Gdy usuwa się miejsce, istniejące notatki są obsługiwane zgodnie z dotychczasową polityką, nie kasować ich automatycznie.

## 13. Wzór, dokumentacja i pliki przykładowe do zmiany przy wdrożeniu

Zgodnie z AGENTS.md najpierw rozwijać wzór, a dopiero później konkretne kampanie. Proponowany przykład: fikcyjna mapa wioski z oryginalnie przygotowaną, lekką grafiką rastrową bez materiału prawdziwej kampanii. Jeden obraz tła, karczma (rect), studnia (circle), kuźnia (polygon), duży region nakładający się na mały budynek, miejsce bez tekstowego podpisu, miejsce z dwiema strefami, zwykłe miejsce wektorowe i jeden fragment grafiki ujawniany po odkryciu. Powinien istnieć także jawny budynek z wyłączoną interakcją.

| Plik/katalog | Wymagana aktualizacja przy wdrożeniu |
|---|---|
| Template/Specyfikacja_rysunku_mapy.md | Definicje, dozwolone image, data-strefa, wymiary, warstwy, motywy, bezpieczeństwo, przykłady, lista kontrolna; zaktualizować wszystkie zakazy image i wymagania podpisu, nie tylko jedną tabelę. |
| Template/README.md | Instrukcja dla autorów i agentów, przykład, informacja o mapie hybrydowej i eksporcie. |
| Template/Przyklady/ | Kopia nowego źródłowego rysunku fikcyjnego, zgodna z przykładem kampanii Wzór; nie edytować ręcznie kopii wbrew konwencji. |
| kampanie/Template/ | Źródło, generowany SVG, manifest, ewentualny generator przykładu i README; decyzja o dodatkowej zakładce Wzoru. |
| Template/Changelog.md | Data, zakres rozszerzenia, uzasadnienie i wyniki testów. |
| Template/Problemy/ | Jeśli w trakcie wdrożenia ujawni się rzeczywisty błąd mechanizmu map, dokumentować zgodnie z AGENTS.md i bez spoilerów. Brak obsługi image to obecnie znane ograniczenie projektowe, nie automatycznie usterka. |
| kampanie/README.md, kampanie/README_Aktualizacja_map.md | Format, procedura eksportu, weryfikacja obrazu, odkrywanie, aktualizacja bez zmiany id. |
| narzedzia/README.md | Opcje generatora/podglądu, ograniczenia i komunikaty. |
| README.md | Funkcjonalności, ograniczenia, bezpieczeństwo, „Gdzie co zmieniać”, testy. |
| testy/README.md | Polecenia i scenariusze nowych testów, sposób tworzenia fixtures. |
| Analizy/RozbudowaOMapyHybrydowe.md | Po rzeczywistym wdrożeniu dodać datowaną notę „Wdrożone”, wskazując wybrany zakres, decyzje i wyniki; nie usuwać analizy. |

AGENTS.md pozostaje wyłączony ze zmian. Nie dodawać nowego globalnego pliku instrukcji agentów. Nie zmieniać istniejącej kampanii fabularnej na hybrydową z własnej inicjatywy. W razie potrzeby ponownie wygenerować istniejące mapy skryptem i sprawdzić różnice zgodnie z zasadami repozytorium.

## 14. Plan testów automatycznych

Wszystkie nowe testy mają używać fikcyjnych danych i małych, legalnych obrazów testowych. Przykładowy PNG można wytworzyć deterministycznie z biblioteki standardowej Pythona (np. struct, zlib, binascii), JPEG z wcześniej zatwierdzonej małej fixture, bez zależności runtime i bez pobierania plików z Internetu. Fixture z wyraźnymi kolorowymi obszarami i punktami odniesienia ułatwi test pozycji. Testy negatywne nie mogą wykonywać rzeczywistego złośliwego kodu ani łączyć się z obcymi serwerami; użyć bezpiecznego znacznika, atrap i przechwycenia żądań.

### 14.1. Python — testy generatora

Rozszerzyć `testy/test_przygotuj_mape.py` albo dodać odrębny moduł zgodny z discovery. Oczekiwanie to konkretna asercja, a nie jedynie kod wyjścia.

| ID | Przypadek | Oczekiwany wynik |
|---|---|---|
| P01 | Poprawny osadzony PNG jako tło i rect jako strefa | Wyjście zawiera jeden prawidłowy image, identyczne dane i współrzędne, poprawny data-element/data-strefa. |
| P02 | Poprawny JPEG, ewentualnie WebP jeśli przyjęty | Prawidłowy format przechodzi i jest identycznie zachowany. |
| P03 | xlink:href, href, oba równe, oba sprzeczne | Normalizacja legalnych przypadków; konflikt odrzucony. |
| P04 | Niedozwolone MIME, błędna sygnatura, SVG podszywające się pod PNG | Odrzucone; komunikat bez payloadu. |
| P05 | Zewnętrzny URL, względna ścieżka, file, blob, javascript, data URI w innym elemencie | Odrzucone w nowym formacie; nie pobiera się zasobów. |
| P06 | Błędne Base64, brak paddingu według kontraktu, zły alfabet, ucięte dane | Kontrolowany błąd, bez zapisu. Legalne zawijanie Base64 z Inkscape normalizowane, jeśli dopuszczone. |
| P07 | PNG/APNG lub inny obraz animowany | Animacja odrzucona. |
| P08 | Uszkodzone nagłówki, zerowe wymiary, ekstremalne wymiary, ucięte segmenty | Odrzucone bez dużej alokacji. |
| P09 | Limity: poniżej, dokładnie na granicy i powyżej; suma pikseli/bajtów i liczba obrazów | Jednoznaczne zachowanie, ten sam kontrakt co JS. |
| P10 | Obraz w tylko-mg, obraz jawny, raster w data-nalezy-do | MG usunięty z wyjścia wraz z danymi; jawny i ujawniany zachowane poprawnie. |
| P11 | Dane MG poza kadrem/ukryte w pikselach | Test dokumentuje, że kontrola XML nie wykrywa treści pikseli; ręczna akceptacja pozostaje wymagana. Nie używać prawdziwych spoilerów. |
| P12 | Rect/circle/ellipse/polygon, dozwolony path (jeśli przyjęty) | Wymiary i kształty zachowane, poprawne dane geometryczne. |
| P13 | Brak grupy, zagnieżdżenie data-element, nieprawidłowa wartość data-strefa, niedozwolony tag | Odrzucone. |
| P14 | Geometria zerowa, NaN, Infinity, ujemne wymiary, puste polygon, otwarta ścieżka | Odrzucone lub jednoznaczny komunikat wg kontraktu. |
| P15 | Rozbieżne proporcje, kadr, transformacje | Nieobsługiwane przypadki odrzucone; wspierane zachowują dokładne położenie. |
| P16 | Dwie strefy jednego miejsca | Jeden wpis raportu i manifestu, obie geometrie pozostają. |
| P17 | Przezroczystość i wszystkie motywy | Strefa i obraz nie dostają klas ds-f/ds-s; wektory nadal dostają prawidłowe klasy. |
| P18 | Style w dowolnej głębokości, title, metadata, aktywne elementy | Usunięcie/odrzucenie zgodnie z kontraktem; legalne wektory nienaruszone. |
| P19 | Brak wpisu w manifeście, duplikaty id, błędne powiązanie data-nalezy-do | Raport bez autoedycji manifestu; błędy zgodnie z istniejącymi i nowymi regułami. |
| P20 | Jedna poprawna mapa i druga błędna w tym samym przebiegu | Żaden wygenerowany plik nie zostaje zmieniony przy błędzie walidacji. |
| P21 | --sprawdz, powtórne generowanie | Brak zapisu w trybie sprawdzania; deterministyczny wynik w normalnym trybie. |
| P22 | Wszystkie istniejące kampanie, kontrola aktualności i identyczności przykładów | Brak niezamierzonych zmian; istniejące testy przechodzą. |

Dodatkowo: sprawdzić, że raport nie zawiera danych obrazu, tajnych etykiet, surowych wyjątków dekodera z payloadem. W testach granic można wstrzykiwać mniejsze limity do czystej funkcji zamiast generować pliki wielkości gigabajtów.

### 14.2. JavaScript — testy jednostkowe

Wydzielić czyste funkcje walidacji href, nagłówków, limitów, geometrii i wyboru głównej strefy do modułu możliwego do importu bez DOM i bez Firebase. Nie duplikować tej samej logiki w wielu funkcjach. Rozszerzyć `testy/jednostkowe.mjs` lub dodać jawnie uruchamiany plik testowy. Użyć tych samych fixtures/co najmniej tych samych przypadków granicznych co Python, kontrolować zgodność limitów i listy MIME.

| ID | Przypadek | Oczekiwany wynik |
|---|---|---|
| J01 | Poprawne PNG/JPEG | Walidator zwraca zaakceptowany typ, bajty i wymiary. |
| J02 | Niedozwolone URI, MIME, sygnatury i payloady, atrybuty z konfliktami | Odrzucone bez wykonania lub żądań sieciowych. |
| J03 | Limity rozmiarów i wymiarów, suma | Identyczna akceptacja/odmowa jak Python. |
| J04 | Przezroczystość, typy stref i geometria | Tylko wspierane typy i skończone dane. |
| J05 | Wybór środka i kropki przy wielu strefach | Pierwsza strefa jako punkt główny; brak NaN; brak zmiany zwykłych map. |
| J06 | Widoczność/klikalność, admin, podgląd gracza, stan niespójny | Semantyka Stan zgodna z dotychczasową. |
| J07 | Powiązanie notatek po zmianie typu mapy z zachowaniem id | Notatki i ustawienia pozostają przypisane. |
| J08 | Wygaśnięcie/opóźnienie ładowania i anulowanie (jeśli wydzielono funkcję) | Wynik spóźniony nie nadpisuje nowszego, błędy czytelne. |

### 14.3. E2E — pełna aplikacja na udawanym Firebase

Rozszerzyć `testy/e2e/uruchom.cjs`, korzystać z istniejącego fikcyjnego Firebase, kont testowych i scenariuszy urządzeń. Nie podłączać prawdziwej bazy. Używać selektorów `.plansza svg [data-element="..."]`, ponieważ indeks także zawiera data-element. Nie testować wyłącznie przez `element.click()` w JS: to omija realny hit-test. Używać Playwright mouse.click i touchscreen.tap w punktach obliczonych z SVG CTM, w tym w środku i poza nieregularnym obrysem.

| ID | Scenariusz | Oczekiwany wynik |
|---|---|---|
| E01 | Otwórz hybrydę jako Gracz | Widoczny skan w poprawnych kolorach; brak pustego tła. |
| E02 | Kliknij punkt w karczmie, studni, wielokącie i wektorowym miejscu | Otwiera dokładnie odpowiadające karty. |
| E03 | Kliknij pusty obraz, obwiednię poza wielokątem | Nie otwiera niewłaściwej karty. |
| E04 | Kliknij dwie strefy tego samego miejsca | Ta sama karta, jeden wpis indeksu, jedna kropka. |
| E05 | Duży region i mały obiekt na nim; wyłącz górną strefę | Aktywny górny wygrywa; nieaktywny przepuszcza kliknięcie do dostępnego dolnego. |
| E06 | Hover, fokus Tab, Enter/Spacja, wybór, odznaczenie | Widoczne dekoracje, poprawny aria-label, brak widocznych wypełnień w spoczynku. |
| E07 | Kliknięcie z indeksu i wyszukiwarki na mapie oraz z Notatek | Właściwa zakładka i centrum głównej strefy; brak zmian w istniejących filtrach. |
| E08 | Edytor dodaje, zmienia i usuwa notatkę; Gracz/Admin obserwują | Synchronizacja, właściwa kropka, role bez regresji. |
| E09 | Admin wyłącza ◈, pozostawia 👁 | Zostaje jawna grafika, gracz nie ma karty/indeksu/fokusu. |
| E10 | Admin odkrywa miejsce (ANULUJ, potem potwierdź) | Brak zmiany przy anulowaniu; po potwierdzeniu stan i sygnał odkrycia aktualizują się na żywo. |
| E11 | Odkrycie warstwy rastra, potem zasłonięcie | Fragment pojawia się i znika; tło poprawne, kliknięcia zgodne ze stanem. |
| E12 | Początkowo zasłonięta warstwa, powolna sieć/dekodowanie/ustawienia | Brak mignięcia w DOM i na zrzutach pierwszych klatek, brak fokusu oraz aktywności. |
| E13 | Podgląd gracza, powrót do admina, przywróć domyślne, przyciski zbiorcze | Dokładne odwzorowanie stanów, brak przypadkowego odkrycia. |
| E14 | Ukrycie zakładki/kampanii w czasie ładowania lub otwarcia karty | Brak późnego wyświetlenia nieudostępnionego widoku; zachowanie jak dotychczas. |
| E15 | Przesuwanie od tła i strefy, zoom kółkiem, przyciski, reset | Obraz i strefy poruszają się razem, drag nie jest kliknięciem. |
| E16 | Pinch na telefonie/tablecie, puszczenie jednego palca, pointercancel | Brak skoku widoku, przypadkowej karty, utraty gestu. |
| E17 | Zmiana orientacji/rozmiaru okna, ukrycie i ponowne otwarcie zakładki | Brak NaN, poprawne położenie stref, brak duplikacji dekoracji. |
| E18 | Wszystkie motywy na jasnym i ciemnym obrazie | Oryginalny raster, czytelne strefy, wektory i interfejs zgodne z motywem. |
| E19 | Brak/uszkodzony obraz, błędny href, zbyt duże dane | Komunikat błędu, brak interakcji na pustej mapie, możliwość ponowienia. |
| E20 | Ręcznie podmieniony SVG z niedozwolonymi zasobami | Brak żądania do testowego hosta i brak działania testowego znacznika aktywnego kodu; błąd wg kontraktu. |
| E21 | Wylogowanie lub zmiana mapy podczas powolnego ładowania | Brak powrotu mapy po czasie; nieaktywny stary renderer. |
| E22 | Mapa szczegółowa z karty, przejście wektorowa ↔ hybrydowa | Działa w obu kierunkach, brak pomieszania stanów i notatek. |
| E23 | Kopia CSV i przywracanie na udawanej bazie | Dane notatek i ustawień bez zmian formatu; brak obrazów w bazie. |
| E24 | Wąski ekran, dostępność klawiaturą, duże powiększenie | Brak poziomego przewijania strony; karta, indeks i przyciski dostępne. |
| E25 | Dotychczasowy pełny zestaw e2e | Wszystkie stare testy przechodzą bez osłabiania asercji. |

Dla E12 wykorzystać istniejącą technikę MutationObserver i rozszerzyć ją o obserwację widoczności rastrowego dziecka, stan rodzica przed dołączeniem, rzeczywistą widoczność w pierwszych klatkach. Sam brak elementu w indeksie nie dowodzi braku mignięcia obrazu. Testować zarówno stan domyślny ukryty, jak i stan zapisany w bazie różny od manifestu.

Dla E15–E17 mierzyć pozycję tego samego charakterystycznego punktu grafiki i strefy po kilku cyklach zoom/pan (np. maksymalnie 1 CSS px błędu w wybranych punktach po uwzględnieniu zaokrągleń). W testach wielokątów kliknąć również narożniki prostokątnej obwiedni leżące poza faktyczną strefą. Dla E20 Playwright ma rejestrować próby requestów, nie tylko blokować je bez asercji. W przypadku ręcznie podmienionego pliku nie polegać na Pythonie.

### 14.4. Podglądy i regresja wizualna

Wygenerować zrzuty 4 motywów dla przykładowej hybrydy w normalnym trybie i `--na-start`, pełny kadr i powiększenie fragmentu. W podglądzie diagnostycznym (jeśli powstanie) zweryfikować rzeczywiste obrysy. W pełnym e2e zapisać zrzuty widoku Gracza, Admina, podglądu Gracza, fokusu i wyboru na desktopie, telefonie i tablecie.

Dla syntetycznego PNG testować próbki pikseli wewnątrz jawnego tła z dala od dekoracji (tolerancja na zarządzanie kolorem i skalowanie). Obraz nie powinien zmieniać barwy pomiędzy motywami. Porównanie całych screenshotów w różnych przeglądarkach może być kruche ze względu na czcionki i antyaliasing; stosować tolerancję, testy geometrii i punktowe asercje zamiast wyłącznie porównywania bajtów PNG. Ręcznie obejrzeć zrzuty istniejących map po regeneracji, zwłaszcza w oryginalnym motywie.

### 14.5. Reguły bazy i CI

Jeżeli nie zmieniono pól/zapisów, nie jest potrzebna zmiana firestore.rules ani ich publikacja w konsoli. Mimo to zalecane jest uruchomienie lokalnego testu reguł jako regresji; wymagane zgodnie z AGENTS.md w razie jakiejkolwiek zmiany zapisów lub reguł. Nowe testy generatora i jednostkowe muszą być objęte dotychczasowym workflow lub jawnie dodanym krokiem, aby nie zostały przypadkowo pominięte. E2e uruchomić lokalnie na udawanym Firebase; nie deklarować, że jest wykonywane przez CI, jeżeli konfiguracja workflow tego nie robi.

## 15. Testy manualne, wydajność i środowiska

### 15.1. Przeglądarki i urządzenia

Minimalna macierz: aktualne Chromium/Chrome lub Edge na komputerze, Firefox, Safari/WebKit; fizyczny telefon z Androidem, iPhone i tablet, jeśli dostępne. Emulacja Playwright pomaga, ale nie zastępuje testu rzeczywistego urządzenia, dekodera i pamięci. Sprawdzić pion/poziom, gesty jedno- i wielodotykowe, gęstość pikseli, małe strefy, różne kontrasty, przeskok między zakładkami, powrót z indeksu i wielokrotne odkrywanie. W razie braku urządzenia zaznaczyć dokładnie, którego testu nie wykonano.

### 15.2. Próbki i pomiary

Utworzyć trzy rozmiary fikcyjnych obrazów: mały (ok. 1200 px, 10–20 stref), typowy (2400 × 1600, ok. 50 stref), graniczny zgodny z limitami (do 12 mln pikseli i kilka warstw do sumarycznego limitu). Dodatkowo przygotować próbkę z większą liczbą stref (np. 150) oraz kampanię z kilkoma zakładkami. Nie wprowadzać na tym etapie nowych limitów liczby stref bez pomiarów.

Rejestrować: rozmiar SVG i transfer, czas od wyboru zakładki do widocznego poprawnego obrazu i aktywnych stref, czas parsowania/walidacji/dekodowania, opóźnienie kliknięcia, płynność pinch/pan (liczba długich klatek), pamięć procesu i zachowanie po wielokrotnym przełączaniu map. Mierzyć zimne i ciepłe ładowanie; zapisać urządzenie, przeglądarkę, warunki sieci i rozmiar. Przed zmianami zmierzyć porównywalną zwykłą mapę wektorową; po zmianach sprawdzić regresję.

Proponowane cele orientacyjne do potwierdzenia pomiarami: typowa mapa na przeciętnym telefonie w sieci lokalnej gotowa do interakcji w ciągu ok. 2–3 s po pobraniu; odpowiedź kliknięcia bez zauważalnej zwłoki (cel poniżej 100 ms dla samej reakcji UI, bez czekania na sieć); płynne przesuwanie, docelowo w pobliżu 60 kl./s na sprawnych urządzeniach; brak trwałego wzrostu pamięci po wielokrotnym zamykaniu i otwieraniu mapy. Proponowana kontrola regresji zwykłych map: powtarzalny wzrost mediany czasu renderowania o ponad 15% w tych samych warunkach wymaga wyjaśnienia. To nie są gwarancje na każdym urządzeniu ani wyniki wykonanych testów. Jeśli limity nie zapewniają płynności, obniżyć je lub rozważyć wariant B w osobnym zadaniu.

Sprawdzić, czy mapa.js/kampania.js przechowują wiele nieaktywnych SVG w pamięci. Jeśli tak i pomiary pokażą problem, rozważyć zwalnianie nieużywanych ciężkich map z zachowaniem oczekiwanej pozycji i stanu. Nie implementować cache/LRU bez potrzeby. Zachować renderowanie najwyżej raz na klatkę i nie przeliczać stref w każdej klatce ruchu.

### 15.3. Ręczny scenariusz akceptacyjny

MG przygotowuje fikcyjny skan w Inkscape, co najmniej trzy strefy różnych kształtów, jedną ukrytą i jedną dodatkową grafikę do odkrycia. Uruchamia generator i podgląd. Na dwóch kartach testowych włącza Gracza i Admina, na trzeciej Edytora. Gracz klika karczmę po przybliżeniu; Edytor dopisuje notatkę; Admin odkrywa strefę i fragment grafiki; Gracz widzi zmianę na żywo. Admin ponownie zasłania miejsce. Testują indeks, telefon, powrót do zwykłej mapy i odświeżenie. Na końcu porównują tło z oryginalnym obrazem oraz sprawdzają, że nie ma niepożądanych wskazówek ani plików MG.

Najpierw używać lokalnego serwera i testowego Firebase. Ewentualny końcowy test na prawdziwej stronie użytkownik przeprowadza świadomie na kampanii testowej po zatwierdzeniu publikacji; nie zmieniać realnych danych na potrzeby testu bez wyraźnej zgody.

## 16. Kolejność wdrażania i polecenia weryfikacji

1. **Decyzje:** zatwierdzić wariant A, kontrakt stref, formaty, limity, widoczność i zakres odkrywania.
2. **Test bazowy:** uruchomić obecne testy, odnotować stan przed zmianami, przygotować fikcyjne fixtures i wzorcowe obrazy.
3. **Generator:** walidacja obrazów i stref, wyłączenie przemalowania, raporty i testy negatywne. Doprowadzić do poprawnego deterministycznego SVG, bez zmiany bazy.
4. **Renderer:** wąski wyjątek bezpieczeństwa, poprawne ładowanie i obsługa błędu, przezroczyste strefy, dekoracje i dostępność. Testy pojedynczych kliknięć i geometrii.
5. **Integracja:** widoczność, odkrywanie, indeks, notatki, stan podczas asynchronicznego wczytania, motywy i urządzenia.
6. **Przykład Wzoru i narzędzia:** przygotować przykładową mapę, podgląd i testy. Rozszerzyć dokumentację w tej samej zmianie co kod.
7. **Regresja wszystkich kampanii:** uruchomić generator dla każdej kampanii z rejestru zgodnie z AGENTS.md; przejrzeć różnice, nie modyfikować niepotrzebnie źródeł i nie zmieniać identyfikatorów. Obejrzeć zrzuty.
8. **Akceptacja:** test manualny, pomiary, kontrola bezpieczeństwa i aktualności dokumentacji. Wypchnąć zmiany dopiero zgodnie z poleceniem użytkownika. Nie publikować reguł bazy samodzielnie.
9. **Po wdrożeniu:** oznaczyć niniejszą analizę notą „Wdrożone”, wskazać commit, zakres i niewykonane testy. Jeżeli część decyzji odłożono, wymienić je jawnie.

Przykładowe polecenia (z katalogu głównego repozytorium, do wykonania dopiero w zadaniu wdrożeniowym):

~~~bash
node testy/jednostkowe.mjs
python3 -m unittest discover -s testy -p "test_*.py" -v
python3 narzedzia/przygotuj_mape.py kampanie/Template --sprawdz
node testy/e2e/uruchom.cjs
~~~

Podgląd nowej przykładowej mapy po jej utworzeniu (nazwa pliku jest proponowana):

~~~bash
node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg
node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg --na-start
~~~

Jeśli zmieniono zapis do bazy/reguły, obowiązkowo lokalny emulator:

~~~bash
cd testy/reguly
npm install
npm test
~~~

Zależności testowe według aktualnego testy/README.md, nie dodawać ich do kodu runtime. Jeżeli nowy plik testowy nie jest uruchamiany przez istniejące polecenia, jawnie zmienić workflow/instrukcję testów. W razie testu niewykonanego podać przyczynę, sposób testu ręcznego i jego ryzyko.

## 17. Kryteria odbioru (Definition of Done)

Wdrożenie nie jest zakończone tylko dlatego, że udało się wyświetlić obraz w SVG. Wszystkie obowiązkowe warunki:

- [ ] MG może przygotować i opublikować mapę ze skanu oraz stref bez przerysowania ilustracji.
- [ ] Obraz i strefy są w jednym układzie współrzędnych; działają przy zoomie, przesuwaniu, pinch, zmianie rozmiaru.
- [ ] Strefy są przezroczyste, mają czytelne oznaczenia dostępności i kontrastowy fokus; obszar poza strefą nie otwiera karty.
- [ ] Różne kształty i kilka stref jednego miejsca działają, a kolejność nakładania jest przewidywalna.
- [ ] Działa zwykła karta, indeks, notatki, wyszukiwanie, mapa szczegółowa i role.
- [ ] Admin może odkrywać i zasłaniać strefy oraz należącą do nich grafikę; Gracz i podgląd Gracza nie widzą nieudostępnionych wskazówek.
- [ ] Jawne tło nie znika przy ukryciu strefy; ograniczenie jest opisane. Brak mignięcia warstw ujawnianych.
- [ ] Obrazy pozostają w oryginalnych kolorach, dotychczasowe motywy wektorowe działają.
- [ ] Nie odblokowano dowolnych adresów, aktywnych formatów ani niebezpiecznych zasobów; oba walidatory i testy negatywne przechodzą.
- [ ] Usunięto materiał MG z wygenerowanego SVG; przeprowadzono ręczną kontrolę pikseli i metadanych przed publikacją.
- [ ] Rozmiary i wydajność zostały zmierzone na reprezentatywnych próbkach; brak nieakceptowalnej regresji.
- [ ] Błędne obrazy nie prowadzą do aktywnych stref na pustej mapie; komunikaty po polsku, bez danych obrazu i spoilerów.
- [ ] Nie zmieniono schematu bazy ani ról; istniejące notatki i ustawienia nadal działają.
- [ ] Wszystkie dotychczasowe testy i nowe obowiązkowe testy przechodzą, a niewykonane testy są jawnie wymienione.
- [ ] Nowy przykład Wzoru, jego kopie, dokumentacja i changelog są spójne z kodem; AGENTS.md pozostaje niezmieniony.

## 18. Decyzje do podjęcia (z proponowaną odpowiedzią)

Poniższe pytania nie blokują sporządzenia analizy, ale wymagają akceptacji przed implementacją. Nie należy traktować domyślnych rekomendacji jako już udzielonej zgody.

| Nr | Pytanie | Proponowana odpowiedź |
|---|---|---|
| 1 | Osadzenie czy osobne pliki obrazów? | Osadzenie w SVG (Base64); później rozważyć osobne pliki, jeśli pomiary wykażą potrzebę. |
| 2 | Jakie formaty? | PNG i JPEG statyczne; WebP dopiero po weryfikacji walidacji i zgodności. |
| 3 | Jak tworzyć strefy? | Inkscape i data-strefa na kształtach w data-element. Nie budować edytora w aplikacji. |
| 4 | Czy strefy mają być całkowicie niewidoczne? | Wypełnienie niewidoczne, dyskretne narożniki miejsc dostępnych; mocniejszy obrys po wyborze. |
| 5 | Czy można kliknąć także podpis? | Tak, można dodać kolejną strefę tego samego miejsca, bez nowego id. |
| 6 | Czy odkrywanie ma fizycznie zasłaniać fragment skanu? | Wspólne tło pozostaje jawne. Faktycznie ujawniana grafika jest osobnym fragmentem. Nie wdrażać odwróconych masek/fog of war. |
| 7 | Czy zmieniać kolory obrazu na Data-Slate? | Nie, obraz zawsze zachowuje oryginalne kolory; motyw dotyczy wektorów i interfejsu. |
| 8 | Czy wspierać wiele paneli jednego ogromnego rastra i dowolne kadrowanie? | Nie w pierwszej wersji; samodzielny rysunek na mapę, pełny kadr. Dotychczasowe mapy wektorowe bez zmian. |
| 9 | Czy dopuszczać transformacje stref? | Początkowo normalizować do układu mapy lub odrzucać nieobsługiwane, zamiast generować błędną geometrię. |
| 10 | Jakie limity? | Przyjąć wartości z sekcji 11.3 jako punkt wyjścia, potwierdzić pomiarami i dopiero wtedy utrwalić w specyfikacji. |
| 11 | Gdzie pokazać wzorcową mapę? | Nowa fikcyjna zakładka Wioska w kampanii Wzór, bez zmiany istniejącej kampanii fabularnej. |
| 12 | Czy tworzyć narzędzie do łatwego oznaczania stref? | Instrukcja Inkscape i ewentualnie diagnostyczny podgląd wystarczą. Osobny edytor lub konwerter jako przyszła decyzja. |
| 13 | Czy zmieniać Firestore lub logowanie? | Nie. |
| 14 | Czy mapy mają gwarantować poufność sekretów w publicznym repo? | Nie; obowiązuje obecne rozróżnienie między materiałem MG a odkrywaniem w aplikacji. Prawdziwa poufność wymaga odrębnego rozwiązania. |

## 19. Nakład pracy, niepewności i rekomendacja końcowa

Jest to umiarkowane rozszerzenie istniejącego pipeline map, nie przebudowa całego projektu. Największy nakład to poprawne i bezpieczne dopuszczenie obrazów, testy przeglądarek oraz regresja interakcji; sam mechanizm przypisania obszaru do miejsca już istnieje. Wariant B wymaga dodatkowego zarządzania ścieżkami i wersjonowaniem zasobów; wariant C ma największe ryzyko regresji gestów. Nie podawać dokładnego terminu realizacji bez pomiaru i oceny kodu po rozpoczęciu implementacji.

Niepewności do zamknięcia prototypem: rzeczywisty sposób eksportu osadzonych PNG/JPEG przez używaną wersję Inkscape (w tym xlink i zawijanie Base64), zakres bezpiecznej walidacji nagłówków bez dodatkowych bibliotek, niezawodność wykrywania błędów dekodera SVG image w trzech silnikach przeglądarek, koszt pamięci na fizycznych telefonach i dokładna geometria narożników po transformacjach. Nie uznawać za potwierdzone, dopóki testy nie przejdą. Aktualna analiza nie jest audytem całego bezpieczeństwa aplikacji.

**Rekomendowany efekt końcowy:** użytkownik może w jednej kampanii mieszać dotychczasowe mapy wektorowe i zeskanowane ilustracje z klikalnymi obszarami. Nie zmienia sposobu używania NotatkiRPG przez graczy. Nie potrzebuje nowej bazy, osobnego systemu notatek ani automatycznego rozpoznawania obrazu. Jednocześnie nowy format ma jednoznaczne reguły, ograniczenia, przykłady, testy i zachowane mechanizmy bezpieczeństwa.

**Status końcowy niniejszej analizy:** niewdrożone. Zgoda dotyczyła tylko zapisu tego dokumentu na main. Żadna rekomendacja z powyższych sekcji nie upoważnia do dalszych zmian w repozytorium.
