# Zapis w Firestore — co, gdzie i kiedy trafia do bazy

Firestore to baza danych w usłudze Firebase. Aplikacja trzyma w niej notatki, ustawienia
admina i konta. Ten dokument opisuje **każdy** zapis, jaki aplikacja potrafi wykonać.
Przykłady danych są wymyślone, identyfikatory miejsc pochodzą z kampanii „Wzór”.

Krótkie zestawienie pól: [README, „Dane w Firestore”](../README.md#dane-w-firestore).
Całość działania aplikacji: [Jak działa aplikacja](Jak_dziala_aplikacja.md).

## Spis treści

1. [Jak zbudowana jest baza](#1-jak-zbudowana-jest-baza)
2. [Czego w bazie nie ma](#2-czego-w-bazie-nie-ma)
3. [Każda czynność i jej zapis](#3-każda-czynność-i-jej-zapis)
4. [Notatka — pola](#4-notatka--pola)
5. [Ustawienia admina — pola](#5-ustawienia-admina--pola)
6. [Kampania i konta — pola](#6-kampania-i-konta--pola)
7. [Zapis, odczyt i konflikty](#7-zapis-odczyt-i-konflikty)
8. [Kopia i przywracanie](#8-kopia-i-przywracanie)
9. [Co przepuszczają reguły bazy](#9-co-przepuszczają-reguły-bazy)
10. [Jak obejrzeć dane w konsoli Firebase](#10-jak-obejrzeć-dane-w-konsoli-firebase)
11. [Typowe pytania](#11-typowe-pytania)
12. [Dodanie nowego pola — dla programisty](#12-dodanie-nowego-pola--dla-programisty)

## 1. Jak zbudowana jest baza

Baza przypomina szafkę: **kolekcja** to szuflada, **dokument** to kartka w szufladzie, a
**pola** to rubryki na kartce. Kartka może mieć własne szufladki (podkolekcje).

```text
kampanie                         szuflada z kampaniami
└── wzor                         kartka kampanii: nazwa, czy widoczna dla graczy
    ├── notatki                  szufladka z notatkami tej kampanii
    │   ├── Ab3kD…               jedna notatka (nazwę kartki losuje baza)
    │   └── Zx9pQ…               druga notatka
    └── ustawienia
        └── mapy                 jedna kartka ze wszystkimi ustawieniami admina
admins                           role kont      (aplikacja tylko czyta)
secrets                          konta i hasła  (aplikacja tylko czyta)
```

„Ścieżka” to adres kartki, np. `kampanie/wzor/ustawienia/mapy`. Każda kampania ma swoje
dane osobno, pod identyfikatorem z pliku `kampanie.json` — dlatego **identyfikatora
kampanii nie wolno zmieniać**: aplikacja szukałaby danych w pustej szufladzie.

## 2. Czego w bazie nie ma

* map i obrazków,
* nazw, opisów, kategorii i listy miejsc (są w pliku `kampania.json`),
* ustawień początkowych (też w manifeście),
* informacji o zalogowanych osobach i logu admina (są w przeglądarce),
* historii zmian: po edycji albo usunięciu notatki poprzedniej treści nie da się
  odzyskać inaczej niż z kopii zapasowej.

W bazie zapisują się więc tylko **notatki** i **odstępstwa od ustawień początkowych**.
Jeśli admin nigdy niczego nie przestawił, kartki `ustawienia/mapy` nie ma wcale — i to jest poprawne.

## 3. Każda czynność i jej zapis

Miejsce zapisu podane jest dla kampanii `wzor`.

| Co robisz | Kto | Gdzie trafia | Co się zapisuje |
|---|---|---|---|
| nowa notatka | Edytor | `kampanie/wzor/notatki/(losowa nazwa)` | nowa kartka z polami z rozdziału 4 |
| edycja notatki | Edytor | ta sama kartka | nowy tytuł, treść, miejsce i podpis; kto i kiedy zmienił |
| usunięcie notatki | Edytor | ta sama kartka | kartka znika na stałe |
| **odkrycie miejsca** (👁 zaznaczone, potwierdzone) | Admin | `kampanie/wzor/ustawienia/mapy` | `elementyWidoczne` → `wioska-legowisko-wilkow` = `true` |
| **zasłonięcie miejsca** (👁 odznaczone) | Admin | jw. | `elementyWidoczne` → (miejsce) = `false` **oraz** `elementy` → (miejsce) = `false`, jednym zapisem |
| **klikalność miejsca** (◈) | Admin | jw. | `elementy` → (miejsce) = `true` albo `false` |
| ZAZNACZ / ODZNACZ WSZYSTKIE | Admin | jw. | `elementy` dla wszystkich **widocznych** miejsc jednej mapy, jednym zapisem |
| widoczność mapy (zakładki) | Admin | jw. | `mapy` → `wioska` → `widoczna` = `true` albo `false` |
| widoczność zakładki Notatki | Admin | jw. | `zakladki` → `notatki` = `true` albo `false` |
| kolor mapy | Admin | jw. | `mapy` → `wioska` → `kolor` = np. `"zielony"` |
| kolor interfejsu | Admin | jw. | `kolor` = np. `"bursztynowy"` |
| PRZYWRÓĆ DOMYŚLNE przy mapie | Admin | jw. | **kasuje** wpisy tej mapy w `mapy`, `elementy` i `elementyWidoczne` — znowu działa manifest |
| widoczność kampanii dla graczy | Admin | `kampanie/wzor` | `widoczna` = `true` albo `false`, nazwa kampanii, kto i kiedy zmienił |
| przywracanie z kopii | Admin | kartki z pliku | rozdział 8 |
| logowanie, oglądanie, szukanie, PODGLĄD GRACZA, pobranie kopii | każdy | — | **nic** — to same odczyty |

**Pierwszy zapis w kampanii.** Jeśli kartki `kampanie/wzor` jeszcze nie ma, aplikacja przed
pierwszą notatką albo pierwszym ustawieniem zakłada ją z polami `nazwa` i `utworzono`.

**Wszystkie zapisy ustawień są „dopisujące”.** Zmiana jednego miejsca nie rusza ustawień
pozostałych — nawet gdy dwóch adminów klika równocześnie w różne miejsca.

## 4. Notatka — pola

| Pole | Co zawiera | Granica |
|---|---|---|
| `tytul` | tytuł; gdy pusty — początek pierwszego wiersza treści (do 60 znaków) | 200 znaków |
| `tresc` | treść | 20 000 znaków |
| `elementId` | identyfikator miejsca, np. `wioska-jezioro`; `null` = notatka ogólna | 100 znaków |
| `podpis` | kto to zapisał (np. imię postaci); może być pusty | 80 znaków |
| `kontoId` | numer konta, z którego notatkę **utworzono**; edycja go nie zmienia | 100 znaków |
| `utworzono` | data utworzenia (zegar serwera, nie komputera) | |
| `zmieniono` | data ostatniej zmiany | |
| `kontoIdZmiany` | numer konta, z którego ostatnio **zmieniono** notatkę; pojawia się po pierwszej edycji | 100 znaków |

Starsze notatki mogą mieć pole `kategoria` — aplikacja go już nie używa.

**Przykład.** Edytor klika na mapie Wioska „Chata pod lasem”. Tytuł zostawia pusty, a w
treści wpisuje dwa wiersze: „Chata zielarki” i „Kupuje rzadkie zioła.”. Podpisuje się
„Bron”. W bazie powstaje:

| Pole | Wartość |
|---|---|
| `tytul` | `Chata zielarki` — pierwszy wiersz treści, bo tytuł był pusty |
| `tresc` | oba wiersze |
| `elementId` | `wioska-chata-pod-lasem` |
| `podpis` | `Bron` |
| `kontoId` | numer konta edytora |
| `utworzono`, `zmieniono` | chwila zapisu |

Zwróć uwagę: w notatce jest **identyfikator** miejsca, a nie jego nazwa. Dlatego nazwę
„Chata pod lasem” można później zmienić w manifeście na „Chata zielarki” i notatka zostanie
na swoim miejscu. Zmiana identyfikatora odczepiłaby ją.

**Co się dzieje, gdy miejsce znika** (usunięte z manifestu, zasłonięte, nieklikalne):
notatka zostaje w bazie bez zmian. Aplikacja pokazuje ją tylko w innej grupie — „Notatki bez
miejsca na mapie”. Po przywróceniu miejsca wraca pod nie sama.

## 5. Ustawienia admina — pola

Wszystko jest na **jednej** kartce: `kampanie/(kampania)/ustawienia/mapy`.

| Pole | Znaczenie | Gdy wpisu nie ma |
|---|---|---|
| `elementyWidoczne.(miejsce)` | 👁 `true` = odkryte, `false` = zasłonięte | `widocznyDomyslnie` z manifestu; gdy i tego brak — **widoczne** |
| `elementy.(miejsce)` | ◈ `true` = klikalne, `false` = nie | `dostepnyDomyslnie` z manifestu; gdy i tego brak — **nieklikalne** |
| `mapy.(mapa).widoczna` | czy gracze widzą zakładkę mapy | `widocznaDomyslnie` mapy; gdy brak — **ukryta** |
| `mapy.(mapa).kolor` | kolor mapy: `oryginalny`, `zielony`, `bursztynowy`, `czerwony` | `kolor` mapy; gdy brak — `oryginalny` |
| `zakladki.(zakładka)` | czy gracze widzą zakładkę inną niż mapa (dziś tylko `notatki`) | **widoczna** |
| `kolor` | kolor ekranu poza mapami: `zielony`, `bursztynowy`, `czerwony` | `kolor` kampanii; gdy brak — `zielony` |
| `zmieniono`, `kontoIdZmiany` | kiedy i z którego konta ostatnio coś zmieniono | |

**Przykład.** Admin odkrył legowisko wilków, zasłonił chatę za jeziorem, przestawił kolor
Wioski i ukrył Pałac. Kartka wygląda tak:

```json
{
  "elementyWidoczne": {
    "wioska-legowisko-wilkow": true,
    "wioska-chata-za-jeziorem": false
  },
  "elementy": {
    "wioska-chata-za-jeziorem": false
  },
  "mapy": {
    "wioska": { "kolor": "bursztynowy" },
    "palac": { "widoczna": false }
  },
  "zmieniono": "2026-12-22 18:05",
  "kontoIdZmiany": "(numer konta admina)"
}
```

Pozostałych miejsc i map tu nie ma, więc działają dla nich ustawienia z manifestu.

**Skąd aplikacja wie, czy miejsce jest klikalne** — wszystkie trzy warunki naraz:

1. zakładka jego mapy jest widoczna,
2. 👁 jest zaznaczone,
3. ◈ jest zaznaczone.

**Dwie rzeczy, które łatwo przeoczyć:**

* **Zapis admina „zasłania” manifest na stałe.** Jeśli admin choć raz kliknął ◈ przy
  jakimś miejscu, późniejsza zmiana `dostepnyDomyslnie` w pliku nie będzie dla niego
  widoczna. Aby wrócić do pliku, użyj PRZYWRÓĆ DOMYŚLNE przy mapie (działa na wszystkie
  jej miejsca) albo po prostu ustaw pole w aplikacji.
* **Zasłonięcie odznacza ◈.** Miejsce, które po odkryciu było od razu klikalne dzięki
  manifestowi, po zasłonięciu i **ponownym** odkryciu wymaga ręcznego zaznaczenia ◈.

## 6. Kampania i konta — pola

**`kampanie/(kampania)`**

| Pole | Znaczenie |
|---|---|
| `nazwa` | nazwa kampanii (dla porządku; na ekranie jest nazwa z pliku) |
| `utworzono` | kiedy powstała kartka; może go nie być, gdy pierwszym zapisem była zmiana widoczności |
| `widoczna` | czy gracze widzą kampanię; bez tego pola działa `widocznaDomyslnie` z `kampanie.json`, a gdy i tego brak — ukryta |
| `zmieniono`, `kontoIdZmiany` | ostatnia zmiana widoczności |

**Konta** zakładasz ręcznie w konsoli Firebase. Aplikacja ich nigdy nie zapisuje, a reguły
bazy na to nie pozwalają.

| Ścieżka | Pole | Znaczenie |
|---|---|---|
| `secrets/(numer konta)` | `PlayerName` | login |
| | `PlayerPassword` | hasło |
| | `DisplayName` | nazwa konta na dole ekranu |
| `admins/(ten sam numer)` | `rola` | `admin` albo `edytor`; bez tej kartki konto tylko czyta |

Numer konta (nazwa kartki) trafia do pól `kontoId` i `kontoIdZmiany` — dzięki temu wiadomo,
z którego konta coś zapisano, bez zapisywania loginu w notatce.

## 7. Zapis, odczyt i konflikty

**Odczyt na żywo.** Po otwarciu kampanii aplikacja „zapisuje się na powiadomienia” o trzech
rzeczach: kartce kampanii, ustawieniach i notatkach. Baza od razu przysyła ich stan, a potem
każdą zmianę. Lista kampanii ma osobne powiadomienia. Wyjątki to logowanie, sprawdzenie
konta i kopia zapasowa — czytają dane jeden raz.

**Kiedy zapis jest „zrobiony”:** gdy potwierdzi go serwer. Okno notatki zamyka się dopiero
wtedy, a przycisk pokazuje do tego czasu „ZAPISUJĘ…”.

| Sytuacja | Wynik |
|---|---|
| dwie osoby dodają notatki naraz | powstają dwie notatki |
| dwie osoby edytują **tę samą** notatkę | zostaje wersja zapisana później, wcześniejsza przepada |
| jedna osoba usuwa notatkę, którą druga właśnie edytuje | druga zobaczy błąd zapisu; notatki już nie ma |
| dwóch adminów zmienia **różne** miejsca | obie zmiany zostają |
| dwóch adminów zmienia **to samo** miejsce | zostaje późniejsza zmiana |
| zapis bez internetu | czeka i pójdzie po powrocie sieci, **o ile karta pozostanie otwarta** |
| baza odrzuciła zapis | czerwony komunikat; nic się nie zmieniło, treść zostaje w oknie |

**Zużycie darmowego planu.** Firebase liczy każdą odczytaną i zapisaną kartkę. Otwarcie
kampanii to odczyt wszystkich jej notatek, kartki kampanii i kartki ustawień; każda zmiana —
jeden odczyt u każdej oglądającej osoby. Przy kilku osobach i kilkuset notatkach to niewielka
część dziennego limitu. Zużycie widać w konsoli Firebase, zakładka „Usage”.

## 8. Kopia i przywracanie

**Kopia** (ADMIN → POBIERZ KOPIĘ) niczego w bazie nie zmienia. Tworzy plik
`NotatkiRPG_kopia_RRRR-MM-DD_GGMM.csv`, w którym każdy wiersz to jedna kartka:

| `sciezka` | `dane` |
|---|---|
| `#meta` | data kopii, wersja formatu, zakres |
| `kampanie/wzor` | pola kampanii |
| `kampanie/wzor/notatki/Ab3kD…` | pola notatki |
| `kampanie/wzor/ustawienia/mapy` | ustawienia admina |
| `admins/…` | role kont |

* Kopia obejmuje kampanie wpisane w `kampanie.json`. Dane kampanii usuniętej z tego pliku
  zostają w bazie, ale do kopii nie trafią.
* Hasła (`secrets`) są w kopii tylko po zaznaczeniu osobnego pola — wtedy plik zawiera je
  zwykłym tekstem. Nie wysyłaj go nikomu i nie wrzucaj do repozytorium.
* W kopii **nie ma map ani manifestów** — te są w repozytorium.

**Przywracanie:**

| | SCAL | ZASTĄP |
|---|---|---|
| kartki z pliku | zapisuje, zastępując obecne wersje | tak samo |
| kartki, których nie ma w pliku | zostawia | **usuwa** (w kampaniach objętych kopią) |
| zastosowanie | odzyskanie skasowanych notatek | powrót do stanu z dnia kopii |
| zabezpieczenie | potwierdzenie | potwierdzenie i wpisanie słowa PRZYWRÓĆ |

* Przed zmianami aplikacja sama pobiera świeżą kopię (`…_przed-przywroceniem_…`).
* SCAL cofa też zmiany w notatkach edytowanych po zrobieniu kopii — zastępuje je wersją z pliku.
* Kont nie przywraca nigdy.
* Zapis idzie paczkami po najwyżej 500 kartek. Każda paczka zapisuje się w całości albo
  wcale; przy błędzie aplikacja zatrzymuje się i wypisuje, co zdążyła zapisać.

## 9. Co przepuszczają reguły bazy

Reguły (`firebase/firestore.rules`) to strażnik przy szafce. Sprawdzają **co** jest
zapisywane, ale nie wiedzą **kto** pyta — logowanie aplikacji nie jest logowaniem Firebase.

| Miejsce | Odczyt | Zapis |
|---|---|---|
| `kampanie/…` | tak | tylko pola z rozdziału 6; identyfikator: małe litery, cyfry, myślnik, do 40 znaków |
| `…/notatki/…` | tak | tylko pola z rozdziału 4 i w podanych granicach |
| `…/ustawienia/mapy` | tak | tylko pola z rozdziału 5; najwyżej 1000 miejsc i 50 map; przy miejscach i zakładkach wyłącznie `true` albo `false` |
| `admins`, `secrets` | tak (potrzebne do logowania) | **nigdy** |
| wszystko inne | nie | nie |

Drugą barierą jest **App Check**: baza przyjmuje zapytania tylko ze strony aplikacji pod jej
adresem. Co z tego wynika dla bezpieczeństwa: [README, „Bezpieczeństwo”](../README.md#bezpieczeństwo).

Reguły w repozytorium to tylko kopia. Działają dopiero po wklejeniu w konsoli Firebase:
[`firebase/README.md`](../firebase/README.md). **Mapy z obrazkiem nie wymagały żadnej zmiany
reguł ani pól.**

## 10. Jak obejrzeć dane w konsoli Firebase

1. Otwórz <https://console.firebase.google.com> i wybierz projekt.
2. W menu: **Firestore Database** → **Data** (Dane).
3. Klikaj kolejno: `kampanie` → identyfikator kampanii → `notatki` albo `ustawienia` → kartka.

Możesz tam poprawić albo usunąć pojedynczą kartkę. Zmiana od razu pojawi się w aplikacji i
**nie da się jej cofnąć** — wcześniej pobierz kopię. Usunięcie kartki kampanii w konsoli
nie usuwa jej notatek; są w osobnej szufladce.

## 11. Typowe pytania

**Dodałem nowe miejsce na mapie. Czy muszę coś dopisać w bazie?**
Nie. Wystarczy manifest. Wpis w bazie powstanie sam, gdy admin coś przy nim przestawi.

**Usunąłem miejsce z mapy. Co z ustawieniami i notatkami w bazie?**
Zostają. Ustawienie nieistniejącego miejsca jest nieszkodliwe, a notatki widać w grupie
„Notatki bez miejsca na mapie”.

**Zmieniłem manifest, a w aplikacji nic się nie zmieniło.**
Najczęściej admin wcześniej przestawił tę rzecz w aplikacji i zapis z bazy ma pierwszeństwo
(rozdział 5). Sprawdź też, czy strona się opublikowała, i odśwież ją.

**Czy podmiana mapy usuwa notatki?**
Nie, o ile identyfikatory miejsc pozostają te same.

**Czy mogę zmienić identyfikator kampanii?**
Nie bez przenoszenia danych. Aplikacja szukałaby ich pod nowym identyfikatorem i pokazałaby
pustą kampanię; stare dane zostałyby w bazie.

**Czy gracz może coś zapisać?**
W aplikacji — nie, nie ma takich przycisków. Baza sama tego jednak nie pilnuje (rozdział 9).

## 12. Dodanie nowego pola — dla programisty

Każde nowe pole, dokument albo kolekcja wymaga zmian w tej samej pracy:

1. zapis i odczyt: `aplikacja/js/dane.js` (jedyne miejsce zapisu danych kampanii poza
   przywracaniem w `kopia.js`);
2. wartość domyślna i znaczenie: `aplikacja/js/stan.js`; stałe: `konfiguracja.js`;
3. reguły: `firebase/firestore.rules` i test `testy/reguly/test_reguly.mjs`;
4. nowa podkolekcja — także `PODKOLEKCJE` w `konfiguracja.js`, inaczej nie trafi do kopii;
5. udawana baza `testy/e2e/falszywy-firebase/`, jeśli dochodzi nowa funkcja Firestore;
6. ten dokument i tabela w `README.md`;
7. wklejenie nowych reguł w konsoli Firebase — robi to użytkownik, **przed** publikacją
   zmiany na `main` (inaczej baza odrzuci zapisy).

| Funkcja w `dane.js` | Operacja Firestore |
|---|---|
| `dodaj()` | `addDoc` + `serverTimestamp()` |
| `zmien()` | `updateDoc` — podane pola, reszta zostaje |
| `usun()` | `deleteDoc` |
| `zapiszUstawienia()` | `setDoc` z `merge: true`; wartość `null` zamieniana na `deleteField()` |
| `zapiszWidocznoscKampanii()` | `setDoc` z `merge: true` |
| `subskrybuj…()` | `onSnapshot` |
