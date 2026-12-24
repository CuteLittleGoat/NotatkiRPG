# Jak działa aplikacja — krok po kroku

Opis dla osoby bez wiedzy technicznej: co się dzieje od otwarcia strony do zapisania
notatki i skąd aplikacja bierze to, co pokazuje. Przy każdym rozdziale jest dopisek
„Dla programisty” z nazwami plików — można go pominąć. Przykłady są z kampanii „Wzór”
albo wymyślone.

Powiązane dokumenty:

* [Zapis w Firestore](Zapis_w_Firestore.md) — co dokładnie trafia do bazy i w jakiej postaci;
* [Dodawanie map i miejsc](Dodawanie_map_i_miejsc.md) — nowe mapy, miejsca klikalne, ukryte i do odkrycia;
* [README](../README.md) — uruchomienie, role, bezpieczeństwo, spis plików.

## Spis treści

1. [Z czego składa się aplikacja](#1-z-czego-składa-się-aplikacja)
2. [Skąd się bierze to, co widać na ekranie](#2-skąd-się-bierze-to-co-widać-na-ekranie)
3. [Logowanie](#3-logowanie)
4. [Zapamiętanie i wylogowanie](#4-zapamiętanie-i-wylogowanie)
5. [Trzy profile: Gracz, Edytor, Admin](#5-trzy-profile-gracz-edytor-admin)
6. [Lista kampanii](#6-lista-kampanii)
7. [Otwarcie kampanii](#7-otwarcie-kampanii)
8. [Zakładki](#8-zakładki)
9. [Mapa](#9-mapa)
10. [Miejsca: widoczne, klikalne, do odkrycia](#10-miejsca-widoczne-klikalne-do-odkrycia)
11. [Karta miejsca](#11-karta-miejsca)
12. [Indeks](#12-indeks)
13. [Notatki](#13-notatki)
14. [Zakładka Admin](#14-zakładka-admin)
15. [Kolory](#15-kolory)
16. [Zmiany na żywo](#16-zmiany-na-żywo)
17. [Gdy internet jest wolny albo go nie ma](#17-gdy-internet-jest-wolny-albo-go-nie-ma)
18. [Komunikaty na ekranie](#18-komunikaty-na-ekranie)
19. [Jak zmiany w repozytorium trafiają na stronę](#19-jak-zmiany-w-repozytorium-trafiają-na-stronę)
20. [Czego aplikacja nie robi](#20-czego-aplikacja-nie-robi)
21. [Instalacja na telefonie](#21-instalacja-na-telefonie)

## 1. Z czego składa się aplikacja

Aplikacja ma dwie oddzielne części:

| Część | Gdzie jest | Co zawiera | Kto to zmienia |
|---|---|---|---|
| **Strona** | repozytorium na GitHubie, publikowana przez GitHub Pages | program, mapy, obrazki, nazwy i opisy miejsc, ustawienia początkowe | Ty albo agent AI — zmianą plików |
| **Baza danych** | Firebase (usługa „Firestore”) | notatki, konta oraz to, co admin ukrył, odkrył i przestawił | użytkownicy — klikając w aplikacji (konta: tylko Ty w konsoli Firebase) |

Porównanie: strona to **wydrukowana plansza do gry**, a baza to **kartki przyklejane do
niej w trakcie gry**. Wymiana planszy (nowa wersja mapy) nie rusza kartek. Każda kartka
jest przypięta do miejsca po jego stałym identyfikatorze, nie po nazwie.

Całość działa w przeglądarce. Nie ma osobnego serwera ani programu ze sklepu. Na
telefonie stronę można zainstalować jako aplikację (rozdział 21).

> **Dla programisty:** statyczny HTML/CSS i moduły ES bez kroku budowania; `index.html` →
> `aplikacja/js/start.js`, `kampania.html` → `uruchom-kampanie.js` → `kampania.js`.
> Firebase 13.2.0 z CDN ładuje wyłącznie `firebase.js`.

## 2. Skąd się bierze to, co widać na ekranie

| Na ekranie | Źródło |
|---|---|
| lista kampanii i jej kolejność | plik `kampanie.json` |
| czy kampania jest widoczna dla graczy | baza; dopóki admin nic nie zmienił — `kampanie.json` |
| zakładki, nazwy, opisy i kategorie miejsc | plik `kampania.json` w folderze kampanii („manifest”) |
| rysunek mapy | plik `mapa_….svg` w folderze kampanii |
| co jest ukryte, widoczne, klikalne; kolory | baza; dopóki admin nic nie zmienił — manifest |
| notatki | baza |
| login i nazwa konta | baza (kolekcja kont), po zalogowaniu pamięć przeglądarki |

**Zasada pierwszeństwa:** ustawienie zapisane przez admina w aplikacji zawsze wygrywa z
ustawieniem z pliku. Ustawienie z pliku obowiązuje tylko dotąd, aż admin zmieni daną
rzecz w aplikacji (i znowu po „PRZYWRÓĆ DOMYŚLNE”).

## 3. Logowanie

1. Otwierasz stronę. Bez zalogowania widać tylko formularz — ani map, ani nazw kampanii.
2. Wpisujesz login i hasło i naciskasz **ZALOGUJ**.
3. Aplikacja szuka w bazie konta o takim loginie i porównuje hasło.
4. Gdy się zgadza, odczytuje rolę konta (rozdział 5) i pokazuje listę kampanii.
5. Gdy się nie zgadza, pojawia się „Nieprawidłowy login lub hasło.” — bez podpowiedzi, co
   było źle.

Jeśli ktoś otworzy bezpośredni odnośnik do kampanii bez zalogowania, najpierw zobaczy
logowanie, a po nim wróci do tej kampanii, zakładki i miejsca.

W Chrome i Edge przeglądarka może zalogować się sama hasłem, które wcześniej zapisała
(nie robi tego zaraz po kliknięciu WYLOGUJ).

> **Dla programisty:** `logowanie.js` — `sprawdzLogowanie()`: zapytanie do `secrets` po
> polu `PlayerName`, porównanie w przeglądarce, potem `admins/{id}`. Wielkość liter w
> polu `rola` nie ma znaczenia. Zanim pójdzie jakiekolwiek zapytanie, `firebase.js`
> uruchamia App Check.

## 4. Zapamiętanie i wylogowanie

| „Zapamiętaj mnie na tym urządzeniu” | Jak długo | Które karty |
|---|---|---|
| zaznaczone (domyślnie) | 30 dni od zalogowania, także po zamknięciu przeglądarki | wszystkie karty tej przeglądarki |
| odznaczone | do zamknięcia karty | tylko ta karta |

* W pamięci przeglądarki zapisują się: numer konta, login, nazwa konta, profil i data
  ważności. **Hasło nigdy.**
* Przy każdym otwarciu strony aplikacja sprawdza konto w bazie. Zmieniona rola działa od
  razu; usunięte konto albo zmieniony login = wylogowanie. Sama zmiana hasła nie
  wylogowuje zapamiętanych urządzeń.
* **WYLOGUJ** wylogowuje wszystkie karty tej przeglądarki i czyści log admina. Inne
  urządzenia zostają zalogowane.
* Bez internetu nikt nie jest wylogowywany.

**Co aplikacja trzyma w pamięci przeglądarki** (na Twoim urządzeniu, nie w bazie):

| Wpis | Do czego |
|---|---|
| `notatkirpg.sesja` | zalogowanie (bez hasła) |
| `notatkirpg.podpis` | ostatnio użyty podpis pod notatką — podpowiada się przy następnej |
| `notatkirpg.indeks` | czy indeks na szerokim ekranie jest otwarty |
| `notatkirpg.log` | log admina, najwyżej 300 wpisów, do zamknięcia karty albo wylogowania |
| `notatkirpg.wylogowano` | znacznik „przed chwilą wylogowano” — wstrzymuje automatyczne logowanie |

> **Dla programisty:** `sesja.js` (kształt sesji ma numer wersji `WERSJA_SESJI`), klucze i
> liczba dni w `konfiguracja.js`.

## 5. Trzy profile: Gracz, Edytor, Admin

O profilu decyduje **wyłącznie** pole `rola` przy koncie w kolekcji `admins`. Nazwa konta
i login nie mają znaczenia.

| | Gracz | Edytor | Admin |
|---|---|---|---|
| pole `rola` | brak wpisu albo inna wartość | `edytor` | `admin` |
| widzi udostępnione kampanie, zakładki, miejsca, notatki | ✔ | ✔ | ✔ |
| widzi rzeczy ukryte | — | — | ✔ (przygaszone, ze znakiem ⊘) |
| dodaje, edytuje i usuwa notatki | — | ✔ (także cudze) | — |
| ukrywa, odkrywa, zmienia kolory | — | — | ✔ |
| robi i przywraca kopię bazy | — | — | ✔ |

Admin może zaznaczyć **PODGLĄD GRACZA** w nagłówku — ekran pokazuje wtedy zakładki, mapy i
indeks tak, jak widzą je gracze. To tylko podgląd, niczego nie zapisuje.

Na jedno konto może być zalogowanych wiele osób naraz.

## 6. Lista kampanii

* **Admin** widzi wszystkie kampanie i przy każdej pole „widoczna dla graczy”.
* **Gracz i Edytor** widzą tylko udostępnione. Nieudostępnionej kampanii nie ma na ich
  stronie w ogóle (także „pod spodem”, w kodzie strony).
* Kolejność na liście = kolejność wpisów w pliku `kampanie.json`.
* Zmiana widoczności działa od razu u wszystkich. Kto właśnie ogląda ukrywaną kampanię,
  zobaczy „KAMPANIA NIEDOSTĘPNA”; po ponownym udostępnieniu strona wróci sama.

> **Dla programisty:** `start.js`; zasada w `sesja.js` — `kampaniaDlaUzytkownika()`.

## 7. Otwarcie kampanii

Po kliknięciu kampanii aplikacja kolejno:

1. sprawdza, czy ktoś jest zalogowany (jeśli nie — logowanie);
2. pyta bazę, czy kampania jest udostępniona;
3. wczytuje manifest `kampania.json` — listę map i miejsc;
4. zaczyna nasłuchiwać ustawień admina i notatek;
5. u Gracza i Edytora **czeka na ustawienia admina** — do tego czasu jest napis
   „WCZYTYWANIE USTAWIEŃ…”. Dzięki temu nic ukrytego nie mignie na ekranie. Admin nie
   czeka, bo i tak widzi wszystko;
6. otwiera zakładkę z adresu strony, a gdy adres jej nie podaje — pierwszą dostępną
   (zwykle Notatki).

**Adres strony** zapamiętuje, gdzie jesteś, więc można go wysłać innym albo dodać do zakładek:

| Końcówka adresu | Co otwiera |
|---|---|
| `kampania.html?k=wzor` | kampanię Wzór, pierwszą dostępną zakładkę |
| `kampania.html?k=wzor#wioska` | mapę Wioska |
| `kampania.html?k=wzor#wioska/wioska-jezioro` | mapę Wioska z kartą miejsca „Jezioro” |
| `kampania.html?k=wzor#notatki` | Notatki |

Odnośnik do czegoś ukrytego nie zdradza tajemnicy: gracz trafi na pierwszą dostępną
zakładkę, a karta zasłoniętego miejsca się nie otworzy.

> **Dla programisty:** `kampania.js` — `start()`; fragment „czekanie na ustawienia”
> (`czekaNaUstawienia`, `gotowe`).

## 8. Zakładki

Kolejność: **Notatki**, potem mapy (jak w manifeście), na końcu **Admin** (tylko u admina).

* Admin ma przy każdej zakładce pole wyboru: zaznaczone = widoczna dla graczy.
* Ukryta zakładka u admina ma przerywaną ramkę i znak ⊘, a u graczy nie ma jej wcale — ani
  jej mapy, ani jej miejsc w indeksie. Plik ukrytej mapy nawet się nie wczytuje.
* Jeśli gracz ogląda zakładkę, którą admin właśnie ukrywa, aplikacja sama przejdzie do
  pierwszej dostępnej.

## 9. Mapa

Mapa wczytuje się przy pierwszym wejściu na zakładkę („ODCZYT MAPY…”) i zostaje w pamięci
do zamknięcia strony. Gdy wczytanie się nie uda (np. zerwany internet), pojawi się
komunikat, a **ponowne wejście na zakładkę próbuje jeszcze raz**.

**Dwa rodzaje map** — w obsłudze takie same:

| | Mapa narysowana (Kraina, Pałac, Pole bitwy) | Mapa z obrazkiem (Wioska) |
|---|---|---|
| co widać | kształty i podpisy | zwykły obrazek JPG albo PNG |
| w co się klika | w narysowany obiekt i jego podpis | w niewidoczną strefę obrysowaną na obrazku |
| oznaczenie klikalnych miejsc | narożniki przy podpisie | narożniki wokół strefy, a po najechaniu lub wybraniu pełny obrys |
| „Kolor map” | zmienia kolory całej mapy | zmienia tylko ekran wokół — obrazek ma zawsze swoje kolory |

**Sterowanie:**

| Czynność | Mysz | Palce | Klawiatura |
|---|---|---|---|
| przesuwanie | przeciągnięcie | przeciągnięcie jednym palcem | strzałki |
| przybliżanie | kółko, przyciski `+` `−` | szczypanie dwoma palcami | `+` `-` |
| widok początkowy | `⌂` albo podwójne kliknięcie w tło | `⌂` | Home |
| wybór miejsca | kliknięcie | stuknięcie | Tab (następne miejsce), Enter (otwórz) |
| zamknięcie karty | × albo kliknięcie w tło | × albo stuknięcie w tło | Esc |

Na dużym ekranie mapa startuje w całości. Na telefonie byłaby wtedy nieczytelna, więc
startuje przybliżona na punkt `start` z manifestu.

> **Dla programisty:** `mapa.js`. `wczytaj()` pobiera plik, czyści go z niedozwolonych
> elementów, sprawdza obrazki, nadaje stan miejsc i dopiero wtedy wstawia mapę na stronę.
> Listy rozwiązań, których nie wolno zepsuć, są w `AGENTS.md`, rozdział 8.

## 10. Miejsca: widoczne, klikalne, do odkrycia

Każde miejsce ma dwa niezależne pola admina:

* **👁 widoczne** — czy gracze widzą miejsce na mapie;
* **◈ klikalne** — czy mogą je kliknąć, otworzyć kartę i mieć przy nim notatki.

**Klikalne może być tylko miejsce widoczne.** Dodatkowo cała zakładka musi być widoczna.

| Zakładka | 👁 | ◈ | Co widzi Gracz i Edytor | Co widzi Admin |
|---|---|---|---|---|
| widoczna | ✔ | ✔ | miejsce z narożnikami, otwiera kartę, jest w indeksie | to samo |
| widoczna | ✔ | — | zwykły fragment mapy: bez narożników, bez reakcji, nie ma go w indeksie | klikalne, przerywane narożniki |
| widoczna | — | (zawsze —) | **nic** — miejsca nie ma na mapie ani w indeksie | przygaszone, kursywą, ⊘ |
| ukryta | dowolnie | dowolnie | nic — nie ma całej zakładki | zakładka z ⊘ |

**Co się dzieje przy odkrywaniu:**

1. Admin zaznacza 👁. Aplikacja pyta „Odkryć graczom…?” — przypadkowe kliknięcie w
   trakcie sesji zdradziłoby tajemnicę.
2. Po **ODKRYJ** zapis trafia do bazy i miejsce pojawia się u graczy od razu, bez
   odświeżania strony.
3. U graczy wyskakuje „Nowe odkrycie na mapie …”, a miejsce mruga przez kilka sekund. Kto
   jest na innej zakładce, zobaczy mruganie po wejściu na mapę.
4. Aby gracze mogli kliknąć miejsce, zaznacz też ◈ (chyba że manifest ustawia je od razu
   jako klikalne po odkryciu).

**Zasłonięcie** (odznaczenie 👁) działa od razu, bez pytania, i odznacza też ◈.

Wyjątek na mapach z obrazkiem: zasłonięcie strefy nie usuwa tego, co jest na niej
**narysowane na obrazku** — znika tylko oznaczenie, karta i wpis w indeksie. Jak zrobić
budynek, który naprawdę się pojawia: [Dodawanie map i miejsc](Dodawanie_map_i_miejsc.md), rozdział 6.

Gdzie są pola 👁 i ◈: w indeksie, w karcie miejsca i w zakładce ADMIN. Zmiana w jednym
miejscu jest od razu widoczna w pozostałych.

> **Dla programisty:** zasady w `stan.js` (`elementWidoczny`, `elementZaznaczony`,
> `elementDostepnyDlaGraczy`), pola w `odkrycia.js`, rysowanie w `mapa.js`
> (`ustawStany`), napis u graczy w `kampania.js` (`sprawdzOdkrycia`).

## 11. Karta miejsca

Otwiera się po kliknięciu miejsca (na mapie albo w indeksie). Zawiera:

* nazwę, kategorię i opis z manifestu; dawne nazwy („dawniej / inaczej: …”);
* przycisk **„OTWÓRZ MAPĘ: …”**, jeśli miejsce ma własny plan (np. Pałac Kruków na mapie
  Kraina otwiera mapę Pałac);
* notatki o tym miejscu, najnowsze na górze;
* u Edytora przycisk **„+ DODAJ NOTATKĘ”**;
* u admina pola 👁 i ◈.

**Czerwona kropka** przy miejscu na mapie oznacza „są tu notatki”. Pojawia się tylko przy
miejscach widocznych i klikalnych dla graczy, więc nie zdradza ukrytych.

## 12. Indeks

Lista miejsc z wyszukiwarką. Na komputerze o szerokości co najmniej 1280 px stoi z boku,
na mniejszych ekranach otwiera go przycisk **INDEKS**.

* Na zakładce mapy — miejsca tej mapy. Na zakładce Notatki — miejsca wszystkich map.
* Miejsca są pogrupowane według kategorii z manifestu.
* Gracze widzą w indeksie tylko miejsca **klikalne**. Admin widzi wszystkie, z polami 👁 i ◈.
* Kliknięcie miejsca otwiera jego mapę, ustawia ją na nim i pokazuje kartę.
* Wyszukiwarka przeszukuje nazwy, dawne nazwy, opisy i notatki. Wielkość liter i polskie
  znaki nie mają znaczenia („zrodlo” znajdzie „Źródło”).

## 13. Notatki

Notatka może być **ogólna** albo **przypięta do miejsca**. Pisze je Edytor.

1. **„+ NOWA NOTATKA”** na zakładce Notatki albo **„+ DODAJ NOTATKĘ”** w karcie miejsca.
2. W oknie są: tytuł (nieobowiązkowy, do 200 znaków), miejsce na mapie, treść (do 20 000
   znaków) i podpis (do 80 znaków, np. imię postaci).
3. **ZAPISZ** wysyła notatkę do bazy. Bez tytułu aplikacja bierze początek treści (pierwszy
   wiersz, do 60 znaków). Całkiem pustej notatki nie zapisze.
4. Notatka od razu pojawia się u wszystkich, którzy mają otwartą tę kampanię.

**Edycja i usuwanie:** każdy Edytor może zmienić albo usunąć każdą notatkę. Tytuł utworzony
automatycznie nie zmienia się sam po poprawieniu treści — popraw go w polu tytułu albo
wyczyść to pole, a aplikacja weźmie nowy początek treści. Usunięcie wymaga
potwierdzenia i **nie da się go cofnąć** (chyba że masz kopię bazy). Gdy dwie osoby edytują
tę samą notatkę równocześnie, zostaje wersja zapisana **później**.

**Trzy grupy na zakładce Notatki:**

| Grupa | Co w niej jest |
|---|---|
| Notatki ogólne | bez miejsca |
| Notatki przy miejscach | przypięte do miejsca, które dana osoba może kliknąć |
| Notatki bez miejsca na mapie | przypięte do miejsca, które usunięto z manifestu albo które jest **dla tej osoby niedostępne** (zasłonięte, nieklikalne, na ukrytej zakładce) |

> **Uwaga na tajemnice:** zasłonięcie miejsca **nie ukrywa notatek**, które ktoś przy nim
> zapisał. Gracze nadal zobaczą ich treść w grupie „Notatki bez miejsca na mapie”, tylko
> bez nazwy miejsca („miejsce niedostępne na mapie”). Nie zapisuj w notatkach niczego,
> czego gracze nie mogą przeczytać.

Treść notatek pokazuje się zawsze jako zwykły tekst. Wklejony kod strony nie zadziała —
wyświetli się jako znaki.

> **Dla programisty:** `notatki.js`, `karty.js`, `formularze.js`; podział na grupy —
> `rodzajNotatki()` w `stan.js`.

## 14. Zakładka Admin

| Sekcja | Co robi |
|---|---|
| **Kampania** | czy gracze widzą tę kampanię na liście |
| **Zakładki** | które zakładki widzą gracze |
| **Mapy i miejsca** | kolor interfejsu, kolor każdej mapy, pola 👁 i ◈ przy każdym miejscu |
| — ZAZNACZ / ODZNACZ WSZYSTKIE | zmienia tylko ◈ miejsc **widocznych** na tej mapie; nigdy niczego nie odkrywa |
| — PRZYWRÓĆ DOMYŚLNE | dla **tej jednej mapy** wraca do ustawień z manifestu: widoczność zakładki, kolor, 👁 i ◈ wszystkich jej miejsc. Miejsca do odkrycia zasłoni z powrotem. Pyta o potwierdzenie. Notatek nie rusza |
| **Kopia zapasowa** | pobiera plik CSV z danymi wszystkich kampanii |
| **Przywracanie z kopii** | wczytuje taki plik z powrotem (tryb SCAL albo ZASTĄP) |
| **Zabezpieczenia** | pokazuje, czy działa App Check |
| **LOG** | lista potwierdzeń zmian z tej sesji |

Admin przegląda notatki, ale ich nie pisze. Kopię i przywracanie opisuje
[Zapis w Firestore](Zapis_w_Firestore.md), rozdział 8.

## 15. Kolory

Są dwa ustawienia:

* **Kolor interface** — ekran poza mapami (Notatki, Admin): zielony, bursztynowy, czerwony.
* **Kolor map** — osobno dla każdej mapy: kolory oryginału, zielony, bursztynowy, czerwony.
  Na zakładce mapy zmienia też ekran wokół niej. Przy „kolorach oryginału” ekran jest zielony.

Na **mapie z obrazkiem** kolor zmienia wyłącznie ekran wokół mapy. Obrazek, narożniki i
kropki na nim wyglądają zawsze tak samo.

## 16. Zmiany na żywo

Aplikacja nie odpytuje bazy co jakiś czas. Trzyma otwarte połączenie, a baza sama wysyła
każdą zmianę. Dlatego bez odświeżania strony pojawiają się u wszystkich:

* nowe, zmienione i usunięte notatki oraz kropki przy miejscach;
* odkryte i zasłonięte miejsca, ukryte zakładki, kolory;
* udostępnione i ukryte kampanie.

**Odświeżenia strony wymagają** tylko zmiany w plikach: nowa wersja mapy, nowe miejsce w
manifeście, nowa kampania, nowa wersja aplikacji.

Na dole ekranu jest stan połączenia:

| Napis | Znaczenie |
|---|---|
| ŁĄCZENIE Z BAZĄ… | trwa łączenie |
| BAZA: NA ŻYWO | wszystko działa, dane są aktualne |
| BAZA: DANE Z PAMIĘCI (BRAK POŁĄCZENIA?) | zerwane połączenie — widać ostatni znany stan |
| BAZA: BRAK DOSTĘPU | baza odmówiła (reguły bazy albo App Check) |

Obok jest „MAPA v…” — data wersji map z manifestu.

## 17. Gdy internet jest wolny albo go nie ma

| Sytuacja | Co się dzieje |
|---|---|
| ustawienia jeszcze nie przyszły | Gracz i Edytor widzą „WCZYTYWANIE USTAWIEŃ…” |
| brak odpowiedzi przez 10 s albo brak sieci | „BRAK POŁĄCZENIA Z BAZĄ”; gdy sieć wróci, strona pokaże się sama |
| baza odmówiła odczytu ustawień | „NIE UDAŁO SIĘ WCZYTAĆ USTAWIEŃ” — mapy zostają schowane |
| sieć zerwana podczas oglądania | mapa i notatki zostają na ekranie; po powrocie sieci same się odświeżą |
| sieć zerwana podczas zapisywania notatki | przycisk pokazuje „ZAPISUJĘ…”; zapis pójdzie, gdy sieć wróci. **Nie zamykaj wtedy karty** — niewysłana notatka by zginęła |
| mapa się nie wczytała | komunikat na zakładce; wejdź na nią ponownie |

## 18. Komunikaty na ekranie

* Na dole ekranu pojawiają się krótkie napisy, najwyżej dwa naraz, znikają same po kilku
  sekundach.
* U admina potwierdzenia nie wyskakują — trafiają do pola LOG w zakładce Admin. Na ekranie
  widać tylko błędy.
* „Baza danych odmówiła dostępu…” — najczęściej nieopublikowane reguły bazy albo App
  Check: [`firebase/README.md`](../firebase/README.md).
* „Przekroczono dzienny limit bezpłatnego planu Firebase” — trzeba poczekać do następnego dnia.

## 19. Jak zmiany w repozytorium trafiają na stronę

1. Zmiana zapisuje się na gałęzi `main`.
2. GitHub sam publikuje stronę (1–2 minuty) — w zakładce **Actions** jest to „pages build and
   deployment”. Obok uruchamia się sprawdzenie „Testy”.
3. Gracze zobaczą zmianę po odświeżeniu strony.

Zmiany na innych gałęziach nie są widoczne na stronie. Gdy publikacja się nie uda, gracze
zostają przy poprzedniej, działającej wersji. Przed jedną z takich wpadek (dokument z
niefortunnym zestawem znaków) chroni test publikacji — [`testy/README.md`](../testy/README.md).

## 20. Czego aplikacja nie robi

* **Nie pokazuje i nie wczytuje rysunków MG** — tylko oczyszczone mapy `mapa_….svg`.
* **Nie chroni plików.** Mapy, manifesty i obrazki są publiczne; kto celowo zajrzy do
  repozytorium, przeczyta nazwy ukrytych miejsc. Ukrywanie działa na ekranie aplikacji.
* **Nie zmienia kont.** Loginy, hasła i role zmieniasz ręcznie w konsoli Firebase.
* **Nie zapisuje map ani nazw miejsc w bazie** — są w plikach.
* **Nie robi kopii sama** (poza kopią tuż przed przywracaniem). Rób ją po każdej sesji.
* **Nie działa bez internetu** od początku; już otwarta mapa zostaje na ekranie.

## 21. Instalacja na telefonie

W Chrome na Androidzie: menu **⋮** → **Dodaj do ekranu głównego**. Do wyboru są:

| | Zainstaluj | Utwórz skrót |
|---|---|---|
| ikona „Notatki RPG” na ekranie | ✔ | ✔ |
| otwiera się | we własnym oknie, bez paska adresu | w Chrome |
| jest na liście aplikacji telefonu | ✔ | — |
| wymaga internetu | ✔ | ✔ |

* To nadal **ta sama strona** — ta sama baza, konta i mapy. Zapamiętane logowanie z Chrome
  działa też w zainstalowanej aplikacji.
* Nowej wersji nie trzeba instalować: aplikacja za każdym razem pobiera aktualną stronę.
  Tylko zmiana nazwy albo ikony może dotrzeć na telefon z opóźnieniem.
* Zainstalowana aplikacja zawsze otwiera się na stronie startowej (lista kampanii).
* Bez internetu aplikacja się nie otworzy — Chrome pokaże informację o braku połączenia.
* Odinstalowanie — jak każdej aplikacji. Notatki zostają w bazie.

> **Dla programisty:** `manifest.webmanifest` (odnośnik w `index.html` i `kampania.html`),
> ikony PNG robi `narzedzia/przygotuj_ikony.cjs`. Service workera celowo nie ma: Chrome nie
> wymaga go do instalacji, a aplikacja działa tylko online. Nie działałby też trwale — strona
> główna WrathAndGlory leży pod tym samym adresem `cutelittlegoat.github.io` i przy każdym
> otwarciu wyrejestrowuje wszystkie service workery z tego adresu.
