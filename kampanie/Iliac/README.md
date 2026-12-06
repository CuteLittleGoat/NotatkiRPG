# Kopiec Iliac

Kampania Warhammer 40,000 / Wrath & Glory. Identyfikator w rejestrze i w bazie: `iliac`.
Ogólne zasady (konwencja rysunku, nowa wersja mapy, pola manifestu):
[`kampanie/README.md`](../README.md).

## Pliki

Każda mapa ma **osobny rysunek** (jak w kampanii Wzór).

| Plik | Co to jest |
|---|---|
| `kampania.json` | manifest: mapy, miejsca, opisy, ustawienia domyślne |
| `Rysunek_Iliac_okolice.svg` | **rysunek od MG ze znacznikami — spoilery**; źródło mapy „Okolice Iliac” |
| `Rysunek_Iliac_przekroj_poziomy.svg` | **rysunek od MG ze znacznikami — spoilery**; źródło mapy „Miasto Iliac” (przekrój poziomy miasta) |
| `Herb_rodu_Daggerfall.svg`, `Herb_rodu_Sentinel.svg`, `Herb_rodu_Wayrest.svg`, `Herb_Scorii.svg` | rysunki herbów ze znacznikami — po 25 punktów do odkrycia (siatka 5 × 5); źródła map z herbami |
| `mapa_okolice.svg`, `mapa_miasto.svg`, `mapa_herb-daggerfall.svg`, `mapa_herb-sentinel.svg`, `mapa_herb-wayrest.svg`, `mapa_herb-scorii.svg` | mapy dla graczy (Data-Slate) — **robi je skrypt**, nie edytuj ręcznie |

Aplikacja nie wczytuje rysunków od MG ani rysunków herbów — tylko pliki `mapa_*.svg`.
Mapy odtwarza polecenie (z katalogu głównego repozytorium):

```bash
python3 narzedzia/przygotuj_mape.py kampanie/Iliac
```

## Mapy (zakładki)

W tej kolejności w aplikacji:

| Zakładka | Rysunek (`obszar`) | Na start dla graczy |
|---|---|---|
| **Okolice Iliac** (`okolice`) | `Rysunek_Iliac_okolice.svg` — `0 0 1600 1100` | widoczna |
| **Miasto Iliac** (`miasto`) | `Rysunek_Iliac_przekroj_poziomy.svg` — `20 20 1600 889` | widoczna |
| **Herb Daggerfall** (`herb-daggerfall`) | `Herb_rodu_Daggerfall.svg` — `0 0 1000 1000` | widoczna |
| **Herb Sentinel** (`herb-sentinel`) | `Herb_rodu_Sentinel.svg` — `0 0 1000 1000` | widoczna |
| **Herb Wayrest** (`herb-wayrest`) | `Herb_rodu_Wayrest.svg` — `0 0 1000 1000` | widoczna |
| **Herb Scorii** (`herb-scorii`) | `Herb_Scorii.svg` — `0 0 1000 1000` | widoczna |

Wszystkie mapy domyślnie w kolorach oryginału; admin może zmienić kolor i ukryć
zakładkę w aplikacji.

## Miejsca i ustawienia początkowe

Admin może to zmienić w aplikacji w każdej chwili; tabela pokazuje stan, dopóki
nic nie zmieniono (`widocznyDomyslnie`, `dostepnyDomyslnie` w manifeście).

| Mapa | Klikalne od początku | Widoczne, czekają na zaznaczenie ◈ przez admina | Do odkrycia (zasłonięte, admin odkrywa 👁) |
|---|---|---|---|
| Okolice Iliac | `kopiec-iliac`, `ocean-sciekow`, `droga-wybrzeza`, `trakt`, `rowniny-alkaliczne`, `ruchome-piaski`, `upadle-miasto`, `dzielnica-polnocny-brzeg`, `dzielnica-poludniowy-wschod`, `ruina-stacji-wybrzeze`, `stacja-przekaznikowa-wschod` | `brassyl` | — |
| Miasto Iliac | `zatoka`, `iglica-daggerfall`, `dzielnica-smoka`, `iglica-sentinel`, `iglica-wayrest`, `port-sw-betony`, `iglica-cumownicza`, `szprychy`, `wieza-chlodnicy`, `promy`, `magistrale`, `smoczy-ogon`, `ujecia-wody`, `wieza-wschodnia`, `trakt-miasto`, `droga-wybrzeza-port`, `szwy` | `wrothgar`, `balfiera`, `hala-cryngaine`, `reich-gradkeep`, `menevia`, `cybiades`, `woodborne-hall`, `orsinium` | — |
| Herby (każdy z czterech) | — | — | 25 punktów: `daggerfall-punkt-01` … `-25`, `sentinel-punkt-…`, `wayrest-punkt-…`, `scoria-punkt-…` — po odkryciu od razu klikalne |

W karcie miejsca `kopiec-iliac` jest przycisk „Otwórz mapę: Miasto Iliac”.

Wersja map z 2026-12-02 zastąpiła wcześniejszy rysunek z panelami
(`Rysunki_kopca_Iliac.svg`) i mapy „Okolice” i „Kopiec”. Miejsca, których nie ma na
nowych rysunkach, usunięto z manifestu; notatki zapisane wcześniej były testowe.

Wersja map z 2026-12-03: poprawione oba rysunki (Okolice — zmiana tylko w części dla MG,
mapa graczy bez zmian; Miasto — nowe miejsce `szwy`, klikalne od początku).
Druga poprawka rysunku Miasta tego samego dnia: szerszy pas miejsca `szwy` (bez zmian
w miejscach i ich ustawieniach; data wersji map ta sama).

Wersja map z 2026-12-06: nowy rysunek herbu Daggerfall (`Herb_rodu_Daggerfall.svg` —
nowy smok; rama i 25 punktów bez zmian, te same identyfikatory). Pozostałe mapy bez
zmian (tylko data wersji). Notatki i ustawienia widoczności zapisane dotąd w aplikacji
są testowe (decyzja użytkownika).
Jak aktualizować mapy: [`README_Aktualizacja_map.md`](../README_Aktualizacja_map.md).

Opisy miejsc w manifeście są robocze i minimalne — do uzupełnienia.
