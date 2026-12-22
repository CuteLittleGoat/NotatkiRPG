# Dodawanie map i miejsc

Jak dodać nową mapę, zaznaczyć na niej miejsca i zdecydować, co jest klikalne, co tylko
widoczne, a co gracze mają dopiero odkryć. Dla osoby bez wiedzy technicznej; części dla
agenta AI są oznaczone. Przykłady pochodzą z mapy **Wioska** w kampanii „Wzór” albo są
wymyślone.

Powiązane: [Jak działa aplikacja](Jak_dziala_aplikacja.md) ·
[Zapis w Firestore](Zapis_w_Firestore.md) ·
[poprawianie istniejącej mapy](../kampanie/README_Aktualizacja_map.md) ·
[pełne zasady rysunku](../Template/Specyfikacja_rysunku_mapy.md)

## Spis treści

1. [Najważniejsze w skrócie](#1-najważniejsze-w-skrócie)
2. [Nowa mapa z obrazka](#2-nowa-mapa-z-obrazka)
3. [Nowa mapa narysowana (SVG)](#3-nowa-mapa-narysowana-svg)
4. [Wpis mapy w manifeście](#4-wpis-mapy-w-manifeście)
5. [Wpis miejsca: klikalne, widoczne, do odkrycia](#5-wpis-miejsca-klikalne-widoczne-do-odkrycia)
6. [Ukrywanie na mapie z obrazkiem](#6-ukrywanie-na-mapie-z-obrazkiem)
7. [Zaznaczanie miejsca na mapie](#7-zaznaczanie-miejsca-na-mapie)
8. [Zmiana widoczności w trakcie gry](#8-zmiana-widoczności-w-trakcie-gry)
9. [Ukrycie całej mapy albo kampanii](#9-ukrycie-całej-mapy-albo-kampanii)
10. [Miejsce, które otwiera inną mapę](#10-miejsce-które-otwiera-inną-mapę)
11. [Późniejsze zmiany](#11-późniejsze-zmiany)
12. [Nowa kampania](#12-nowa-kampania)
13. [Co robi agent AI — pliki i polecenia](#13-co-robi-agent-ai--pliki-i-polecenia)
14. [Gdy coś nie działa](#14-gdy-coś-nie-działa)
15. [Lista kontrolna](#15-lista-kontrolna)

## 1. Najważniejsze w skrócie

Na mapę składają się trzy rzeczy:

| Rzecz | Plik (przykład) | Rola |
|---|---|---|
| **rysunek** | `Rysunek_wioska.svg` (i obrazek `Obraz_wioska.jpg`) | oryginał: mapa z zaznaczonymi miejscami, czasem z notatkami MG |
| **mapa dla graczy** | `mapa_wioska.svg` | oczyszczona kopia rysunku; robi ją skrypt, nigdy nie poprawia się jej ręcznie |
| **manifest** | `kampania.json` | spis: jakie są mapy, jakie miejsca, jak się nazywają i co jest widoczne na start |

Rysunek mówi, **gdzie** miejsce leży. Manifest mówi, **jak się nazywa i kto je widzi**.
Łączy je **identyfikator**, np. `wioska-jezioro` — taki sam w obu plikach.

Trzy decyzje przy każdym miejscu:

| Chcę, żeby miejsce… | `widocznyDomyslnie` | `dostepnyDomyslnie` |
|---|---|---|
| było **klikalne** od początku | (pomiń) | `true` |
| było **widoczne, ale nieklikalne** | (pomiń) | `false` |
| było **ukryte do odkrycia**, a po odkryciu od razu klikalne | `false` | `true` |
| było **ukryte do odkrycia**, a po odkryciu na razie tylko widoczne | `false` | `false` |

To są ustawienia **początkowe**. W trakcie gry admin zmienia je kliknięciem (rozdział 8).

Najwygodniej: Ty dajesz obrazek i listę miejsc, a resztę robi agent AI (rozdział 2).

## 2. Nowa mapa z obrazka

### Krok 1. Przygotuj obrazek

* **Format: JPG albo PNG.** Do zdjęć, skanów i ilustracji lepszy jest JPG. Pełna tabela:
  [specyfikacja, rozdział 18.1](../Template/Specyfikacja_rysunku_mapy.md#181-obsługiwane-formaty-obrazka).
* **Wielkość:** dłuższy bok 1600–3000 pikseli, do 2 MB. Większe działają (do 8192 pikseli i
  16,8 mln pikseli łącznie), ale otwierają się wolniej. Poniżej ok. 1500 pikseli mapa będzie
  nieostra po przybliżeniu.
* **Przytnij i wyprostuj obrazek teraz.** Przycięcie po zaznaczeniu miejsc przesunie je wszystkie.
* **Obejrzyj go w pełnej wielkości.** Nie może być na nim dopisków MG ani tajemnic — skrypt
  nie widzi, co jest narysowane na obrazku.
* **Sprawdź, czy wolno go publikować.** Repozytorium jest publiczne. Bezpieczne są własne
  rysunki i mapy z generatorów, które na to pozwalają (np. generatory Watabou).
* **Zdjęcia z telefonu nie wrzucaj samodzielnie** — zwykle zawiera miejsce wykonania. Dołącz
  je w rozmowie z agentem, który je oczyści, albo zrób zrzut ekranu zdjęcia i wrzuć zrzut.

Aplikacja i skrypt **nie zmieniają obrazka** i niczego na nim nie dorysowują.

### Krok 2. Wgraj obrazek

1. Na GitHubie otwórz folder kampanii, np. `kampanie/Template`.
2. **Add file → Upload files**, przeciągnij plik, **Commit changes**.
3. Nazwa: `Obraz_nazwa.jpg` — bez spacji i polskich znaków, np. `Obraz_wioska.jpg`.

W aplikacji nic się jeszcze nie zmieni.

### Krok 3. Zaznacz miejsca

Wybierz jeden ze sposobów:

* **Kopia z numerami (najdokładniej).** Na kopii obrazka (np. w Paincie) obrysuj miejsca i
  wpisz numery. Kopię dołącz tylko w rozmowie, nie do repozytorium.
* **Opis słowami.** „Klikalne mają być: jezioro, każda chata osobno, pole po obu stronach drogi”.
  Tak powstała Wioska.

### Krok 4. Wklej polecenie agentowi AI

Przed wysłaniem uzupełnij miejsca w nawiasach kwadratowych.

```text
Dodaj do kampanii [nazwa kampanii] nową mapę „[nazwa zakładki]” z obrazka [ścieżka do pliku, np. kampanie/Template/Obraz_wioska.jpg]. Pracuj według dokumentacja/Dodawanie_map_i_miejsc.md i Template/Specyfikacja_rysunku_mapy.md, rozdział 18. Nie poprawiaj obrazka i niczego na nim nie dorysowuj.

Klikalne od początku: [lista nazw albo numerów]
Widoczne, ale nieklikalne: [lista albo „brak”]
Ukryte do odkrycia: [lista albo „brak”; dopisz, czy po odkryciu mają być od razu klikalne]
Zakładka widoczna dla graczy od początku: [tak / nie]
Skąd pochodzi obrazek: [źródło]

Pokaż mi podgląd z zaznaczonymi strefami, zanim opublikujesz mapę. Uruchom testy.
```

### Krok 5. Sprawdź podgląd

Agent pokaże obrazek z ponumerowanymi, kolorowymi obrysami. Napisz, co poprawić, np. „nr 3
za bardzo w lewo”. Po Twojej zgodzie mapa trafi na stronę.

## 3. Nowa mapa narysowana (SVG)

Mapa złożona z kształtów (jak Kraina czy Pałac) jest lżejsza, idealnie ostra w każdym
przybliżeniu i potrafi zmieniać kolory. Trzeba ją jednak narysować według ścisłych zasad.

1. Zleć rysunek agentowi AI (także w innej rozmowie) — gotowe polecenie i pliki do
   przekazania: [`Template/README.md`](../Template/README.md).
2. Wgraj gotowy plik do folderu kampanii, np. `Rysunek_port.svg`.
3. Poproś agenta w tym repozytorium o dodanie mapy:

```text
Dodaj do kampanii [nazwa kampanii] nową mapę „[nazwa zakładki]” z rysunku [ścieżka do pliku .svg]. Pracuj według dokumentacja/Dodawanie_map_i_miejsc.md. Nowe miejsca dopisz do manifestu według mojej listy.

Klikalne od początku: [lista]
Widoczne, ale nieklikalne: [lista albo „brak”]
Ukryte do odkrycia: [lista albo „brak”]
Zakładka widoczna dla graczy od początku: [tak / nie]

Pokaż mi podgląd mapy, zanim ją opublikujesz. Uruchom testy.
```

## 4. Wpis mapy w manifeście

Manifest to plik `kampania.json` w folderze kampanii. Każda mapa ma wpis na liście `mapy`:

```json
{
  "id": "wioska",
  "nazwa": "Wioska",
  "plik": "mapa_wioska.svg",
  "kolor": "oryginalny",
  "widocznaDomyslnie": true,
  "start": { "x": 790, "y": 320 },
  "zrodlo": { "plik": "Rysunek_wioska.svg", "obszar": "0 0 1600 698.5" }
}
```

| Pole | Znaczenie |
|---|---|
| `id` | stały identyfikator: małe litery bez polskich znaków, cyfry, myślniki. Nie zmieniać — wiążą się z nim ustawienia admina i odnośniki |
| `nazwa` | napis na zakładce; można zmieniać (potem trzeba uruchomić skrypt map) |
| `plik` | mapa dla graczy, którą zrobi skrypt |
| `kolor` | kolor na start; przy mapie z obrazkiem najlepiej `oryginalny` |
| `widocznaDomyslnie` | `true` = gracze widzą zakładkę od początku; bez tego pola jest ukryta |
| `start` | punkt, na którym mapa otwiera się na telefonie |
| `zrodlo.plik`, `zrodlo.obszar` | z którego rysunku i z jakiego jego fragmentu powstaje mapa; przy jednym rysunku na mapę obszar = cały `viewBox` |

**Kolejność zakładek = kolejność wpisów** na liście `mapy`. Mapa z obrazkiem nie potrzebuje
żadnego dodatkowego oznaczenia; aplikacja rozpozna ją sama.

## 5. Wpis miejsca: klikalne, widoczne, do odkrycia

Każde miejsce ma wpis na liście `elementy`. Cztery gotowe wzory do skopiowania:

**A. Klikalne od początku** — narożniki, karta, notatki:

```json
{
  "id": "wioska-jezioro",
  "nazwa": "Jezioro",
  "aliasy": [],
  "kategoria": "teren",
  "opis": "Duże jezioro na wschód od wioski.",
  "mapa": "wioska",
  "dostepnyDomyslnie": true
}
```

**B. Widoczne, ale nieklikalne** — wygląda jak zwykły fragment mapy. Gracze nie wiedzą, że
jest ważne; admin włączy klikanie, gdy przyjdzie pora:

```json
{
  "id": "wioska-chata-za-jeziorem",
  "nazwa": "Chata za jeziorem",
  "aliasy": [],
  "kategoria": "budowla",
  "opis": "Chata na wschodnim brzegu jeziora, na małej polanie.",
  "mapa": "wioska",
  "dostepnyDomyslnie": false
}
```

**C. Ukryte do odkrycia, po odkryciu od razu klikalne** — zalecane na mapach z obrazkiem:

```json
{
  "id": "wioska-legowisko-wilkow",
  "nazwa": "Legowisko wilków",
  "aliasy": [],
  "kategoria": "teren",
  "opis": "Legowisko w gęstwinie wschodniego lasu, za jeziorem.",
  "mapa": "wioska",
  "widocznyDomyslnie": false,
  "dostepnyDomyslnie": true
}
```

**D. Ukryte do odkrycia, po odkryciu tylko widoczne** — jak C, ale z
`"dostepnyDomyslnie": false`. Admin odkrywa je polem 👁, a klikanie włącza osobno polem ◈.

| Pole | Znaczenie |
|---|---|
| `id` | taki sam jak na rysunku; stały na zawsze — do niego przypięte są notatki |
| `nazwa` | nazwa na ekranie; można zmieniać |
| `aliasy` | dawne albo inne nazwy, np. `["Stary młyn"]` — znajdzie je wyszukiwarka |
| `kategoria` | grupa w indeksie; jej nazwę podaje lista `kategorie` w tym samym pliku |
| `opis` | krótki opis w karcie |
| `mapa` | `id` mapy, na której leży miejsce |
| `widocznyDomyslnie` | `false` = zasłonięte na start; bez pola = widoczne |
| `dostepnyDomyslnie` | `true` = klikalne na start; bez pola = nieklikalne |
| `mapaSzczegolowa` | nieobowiązkowe — rozdział 10 |

> **Manifest jest publiczny.** Nazwę i opis miejsca do odkrycia da się przeczytać w pliku.
> Wpisuj tylko to, czego przypadkowe przeczytanie nie zepsuje gry.

**Co jest na rysunku, a czego nie ma w manifeście**, widać na mapie jako zwykłe tło. Nie da
się tego kliknąć ani ukryć w aplikacji. Skrypt wypisze takie miejsca jako „NOWE ELEMENTY”.

**Dobre nazwy na start:** neutralne, jak w Wiosce („Chata pod lasem”, a nie „Chata
zielarki”). Czyja to chata, gracze ustalą w grze, a edytor zapisze w notatce.

## 6. Ukrywanie na mapie z obrazkiem

Obrazek jest jedną całością. Zasłonięcie miejsca usuwa narożniki, obrys, kartę i wpis w
indeksie, ale **nie usuwa tego, co jest narysowane**.

| Sytuacja | Co zrobić |
|---|---|
| rzecz jest na obrazku, a gracze mają **nie wiedzieć, że jest ważna** (skrzynia wśród innych skrzyń, zwykły zagajnik z legowiskiem) | strefa i wpis C. Tak działa Legowisko wilków |
| rzecz ma się **pojawić dopiero po odkryciu** (wieża, której wcześniej nie widać) | dwa obrazki: mapa **bez** wieży oraz sama wieża na przezroczystym tle (PNG). Agent położy ją jako miejsce do odkrycia |
| masz tylko obrazek **z** wieżą | trzeba ją najpierw zamalować na kopii obrazka w programie graficznym |

Na mapie narysowanej (SVG) tego problemu nie ma: zasłonięte miejsce znika z rysunkiem.

## 7. Zaznaczanie miejsca na mapie

*Dla agenta AI i osób, które same edytują rysunek.* Pełne zasady:
[specyfikacja](../Template/Specyfikacja_rysunku_mapy.md), rozdziały 5 i 18.

**Na mapie z obrazkiem** — niewidoczna strefa w grupie miejsca:

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 698.5" width="1600" height="698.5">
  <image x="0" y="0" width="1600" height="698.5" href="Obraz_wioska.jpg"/>
  <g data-element="wioska-chata-pod-lasem">
    <title>Chata pod lasem</title>
    <polygon data-strefa="true" points="690,241.7 713.5,238.3 717.9,259.9 694.2,264.6" fill="#00c8ff" fill-opacity="0.35"/>
  </g>
</svg>
```

* Współrzędne w jednostkach mapy. Przelicznik: piksele obrazka × szerokość mapy ÷ szerokość
  obrazka (Wioska: × 1600 ÷ 6198).
* Kolor strefy pomaga przy rysowaniu; w aplikacji strefa jest przezroczysta.
* Kilka kształtów w jednej grupie = jedno miejsce (Pole przy trakcie ma dwa — po obu stronach drogi).
* Duże obszary zapisuj przed małymi, bo późniejsze leżą na wierzchu.
* Strefy mniejsze niż 30 × 30 jednostek aplikacja poszerza do 30, żeby dało się w nie trafić
  palcem. Małe budynki stojące bliżej siebie będą na siebie nachodzić.

**Na mapie narysowanej** — grupa z kształtami i podpisem:

```xml
<g data-element="port-latarnia">
  <title>Latarnia</title>
  <rect x="610" y="180" width="24" height="60" fill="#a08050"/>
  <text x="622" y="262" font-size="15" text-anchor="middle">Latarnia</text>
</g>
```

**Znaczniki — ściąga:**

| Znacznik | Znaczenie |
|---|---|
| `data-element="id"` na `<g>` | miejsce |
| `data-strefa="true"` na kształcie | pole kliknięcia na mapie z obrazkiem |
| `data-nalezy-do="id"` na `<g>` | część miejsca leżąca w innej warstwie; znika i pojawia się razem z nim |
| `class="tylko-mg"` na `<g>` | tylko dla MG — skrypt usuwa to z mapy dla graczy |

**Różnica między `tylko-mg` a miejscem do odkrycia:** `tylko-mg` nigdy nie trafia do pliku
graczy i nie da się tego odkryć w aplikacji. Miejsce do odkrycia jest w pliku, tylko
zasłonięte na ekranie. Najważniejsze tajemnice zostawiaj w `tylko-mg`.

## 8. Zmiana widoczności w trakcie gry

Bez ruszania plików, na koncie admina. Pola 👁 i ◈ są w indeksie, w karcie miejsca i w
zakładce ADMIN.

| Chcę… | Klikam | Efekt u graczy (od razu) |
|---|---|---|
| odkryć miejsce | zaznaczam 👁 → **ODKRYJ** | pojawia się na mapie, z napisem „Nowe odkrycie…” |
| pozwolić je kliknąć | zaznaczam ◈ | narożniki, karta, wpis w indeksie |
| wyłączyć klikanie | odznaczam ◈ | zostaje na mapie jako tło |
| zasłonić | odznaczam 👁 | znika; ◈ odznacza się samo |
| włączyć klikanie wszystkich widocznych | ADMIN → ZAZNACZ WSZYSTKIE | jak wyżej, na tej mapie |
| wrócić do ustawień z manifestu | ADMIN → PRZYWRÓĆ DOMYŚLNE przy mapie | cała mapa jak na początku; miejsca do odkrycia znów zasłonięte |

**Co ma pierwszeństwo:** kliknięcie admina wygrywa z manifestem, także po aktualizacji mapy.
Jeśli zmienisz w pliku `dostepnyDomyslnie`, a admin wcześniej ruszał ◈ przy tym miejscu,
zmiana w pliku nie będzie widoczna, dopóki nie użyjesz PRZYWRÓĆ DOMYŚLNE. Szczegóły:
[Zapis w Firestore](Zapis_w_Firestore.md), rozdział 5.

Przed sesją zaznacz **PODGLĄD GRACZA** i obejrzyj mapę oczami graczy.

## 9. Ukrycie całej mapy albo kampanii

| Co ukryć | Na start (plik) | W trakcie gry (admin) |
|---|---|---|
| zakładkę z mapą | `"widocznaDomyslnie": false` przy mapie w `kampania.json` | pole przy nazwie zakładki |
| zakładkę Notatki | — | pole przy nazwie zakładki |
| kampanię | pominięte `widocznaDomyslnie` w `kampanie.json` | pole „widoczna dla graczy” na liście kampanii |

Ukryta zakładka ukrywa wszystkie swoje miejsca, niezależnie od ich 👁 i ◈. Po odsłonięciu
wracają dokładnie takie, jakie były.

## 10. Miejsce, które otwiera inną mapę

Miejsce może mieć własny plan, np. pałac na mapie krainy. We wpisie miejsca dodaj `id` tej mapy:

```json
"mapaSzczegolowa": "palac"
```

W karcie pojawi się przycisk „OTWÓRZ MAPĘ: PAŁAC”. Gracze zobaczą go tylko wtedy, gdy
zakładka tej mapy jest dla nich widoczna.

## 11. Późniejsze zmiany

| Zmiana | Co zrobić | Czego nie ruszać |
|---|---|---|
| nazwa miejsca | nowa `nazwa`, stara do `aliasy` | `id` |
| opis, kategoria | poprawić w manifeście | — |
| nowe miejsce | zaznaczyć na rysunku + wpis w manifeście | — |
| usunięcie miejsca | usunąć z rysunku i z manifestu | notatki zostaną w grupie „bez miejsca na mapie” |
| obrazek poprawiony, **ten sam kadr i proporcje** | podmienić plik pod tą samą nazwą | strefy zostają |
| obrazek w **innym kadrze** | podmienić plik i przesunąć wszystkie strefy | `id` miejsc |
| mapa narysowana zamieniona na obrazek (albo odwrotnie) | nowy rysunek, ten sam `id` mapy i miejsc | notatki i ustawienia zostaną |

Po każdej zmianie rysunku, obrazka albo listy miejsc trzeba uruchomić skrypt map i zmienić
datę `wersjaMapy` (rozdział 13). Sama zmiana nazwy albo opisu **miejsca** skryptu nie
wymaga; zmiana nazwy **zakładki** — tak, bo skrypt wpisuje ją do pliku mapy. Dokładna
instrukcja: [`README_Aktualizacja_map.md`](../kampanie/README_Aktualizacja_map.md).

## 12. Nowa kampania

1. Folder `kampanie/NazwaKampanii/` z manifestem (szablon:
   `narzedzia/szablon_kampanii/kampania.json`) i rysunkami.
2. Wpis w pliku `kampanie.json` w katalogu głównym — miejsce na liście = kolejność w aplikacji:

   ```json
   { "id": "port", "nazwa": "Port we mgle", "folder": "kampanie/Port" }
   ```

   Bez `"widocznaDomyslnie": true` kampania jest ukryta, dopóki admin jej nie udostępni.
3. `id` to najwyżej 40 znaków: małe litery bez polskich znaków, cyfry, myślniki. **Nie
   zmieniać po rozpoczęciu gry** — pod nim leżą dane w bazie. Taki sam `id` wpisz w manifeście.
4. Mapy i miejsca jak w poprzednich rozdziałach.

W bazie niczego się nie zakłada; pierwszy zapis zrobi to sam. Więcej:
[`kampanie/README.md`](../kampanie/README.md), „Nowa kampania”.

## 13. Co robi agent AI — pliki i polecenia

Polecenia uruchamia się z katalogu głównego repozytorium; przykład dla mapy Wioska.

1. **Obejrzeć obrazek** i odczytać jego wymiary w pikselach. Zdjęcie z telefonu, zły format
   albo za duży plik — najpierw (za zgodą użytkownika, bo zmienia plik):

   ```bash
   node narzedzia/przygotuj_obraz.cjs zdjecie.jpg kampanie/Template/Obraz_wioska.jpg
   ```

2. **Rysunek** `Rysunek_nazwa.svg`: `viewBox` o dłuższym boku 1000–1600 i proporcjach
   obrazka, `<image>`, strefy. W kampanii „Wzór” robi go generator
   (`kampanie/Template/generator/wioska.py`), który zapisuje też kopię w `Template/Przyklady/`.
   W innych kampaniach wystarczy sam plik SVG.
3. **Manifest:** wpis mapy, wpisy miejsc według listy użytkownika (nie dodawać własnych),
   ewentualnie nowa `kategoria`, nowa data `wersjaMapy` — **przed** zapisem map.
4. **Sprawdzenie, potem zapis** (znaczenie komunikatów:
   [`Template/README.md`](../Template/README.md)):

   ```bash
   python3 narzedzia/przygotuj_mape.py kampanie/Template --sprawdz
   ```

   ```bash
   python3 narzedzia/przygotuj_mape.py kampanie/Template
   ```

5. **Podgląd** — strefy, widok na start i zwykły (obrazki w `testy/e2e/wyniki/podglad/`):

   ```bash
   node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg --strefy
   ```

   ```bash
   node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg --na-start
   ```

   **Skrypt nie wykryje, że strefa leży obok budynku** — trzeba to zobaczyć. Podgląd stref
   pokazać użytkownikowi.
6. **Dokumentacja kampanii:** tabela map i miejsc w `README.md` kampanii, źródło obrazka.
7. **Testy** z `AGENTS.md`, rozdział 10. Zmiana liczby map albo miejsc wymaga poprawienia
   oczekiwanych liczb w `testy/e2e/uruchom.cjs`.
8. **Publikacja** na `main` po zgodzie użytkownika.

Reguł bazy nie trzeba zmieniać — nowe mapy i miejsca używają istniejących pól.

## 14. Gdy coś nie działa

| Objaw | Najczęstsza przyczyna | Co zrobić |
|---|---|---|
| wgrałem obrazek, a mapy nie ma | sam obrazek niczego nie zmienia | rozdział 2, kroki 3–5 |
| nie ma nowej zakładki u graczy | `widocznaDomyslnie` pominięte albo admin ją ukrył | pole przy zakładce |
| miejsce widać, ale nie da się kliknąć | ◈ odznaczone | zaznacz ◈ |
| pole ◈ jest szare | 👁 odznaczone | najpierw odkryj miejsce |
| miejsca nie ma w indeksie u gracza | nieklikalne albo zasłonięte | jak wyżej |
| miejsca nie ma u **admina** | brak wpisu w manifeście albo inna `mapa` | dopisz wpis |
| kliknięcie działa obok budynku | strefa źle przeliczona albo podmieniony kadr obrazka | podgląd `--strefy`, popraw współrzędne |
| po odkryciu nic nie widać na obrazku | miejsce ma ◈ odznaczone, a sam obrazek się nie zmienia | zaznacz ◈ albo użyj wzoru C |
| zasłonięty budynek dalej widać | jest częścią obrazka | rozdział 6 |
| zmieniłem plik, a w aplikacji po staremu | admin przestawił to wcześniej w aplikacji albo strona się jeszcze nie opublikowała | PRZYWRÓĆ DOMYŚLNE; odśwież po 2 minutach |
| „Nie udało się wczytać mapy…” | przerwa w sieci albo uszkodzony plik | wejdź na zakładkę ponownie; gdy się powtarza — uruchom skrypt map |
| skrypt: „obsługiwane są JPG i PNG…” | zły format albo adres internetowy | zapisz jako JPG |
| skrypt: „rozciągnięty…” | proporcje `viewBox` inne niż obrazka | policz wysokość z proporcji |
| skrypt: „dłuższy bok mapy z obrazkiem…” | w `viewBox` wpisano piksele | 1000–1600 jednostek |
| skrypt: „BŁĄD … podejrzane elementy” | ślad materiału MG poza `tylko-mg` | przenieś do grupy `tylko-mg` |

## 15. Lista kontrolna

- [ ] obrazek JPG albo PNG, obejrzany w pełnej wielkości, bez tajemnic i danych o miejscu zdjęcia
- [ ] źródło obrazka znane i zapisane w `README.md` kampanii
- [ ] każde miejsce z listy ma strefę albo grupę na rysunku i wpis w manifeście z tym samym `id`
- [ ] przy każdym miejscu świadomie wybrany wzór A, B, C albo D
- [ ] nazwy i opisy jawne — nic, czego gracze nie mogą przeczytać
- [ ] `widocznaDomyslnie` mapy ustawione zgodnie z zamiarem
- [ ] `wersjaMapy` = data zmiany, mapy zapisane skryptem po ostatniej zmianie
- [ ] podgląd `--strefy` i `--na-start` obejrzany
- [ ] testy przechodzą
- [ ] po publikacji: nowa data „MAPA v…” na dole ekranu, sprawdzenie w PODGLĄDZIE GRACZA
