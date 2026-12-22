# Changelog — wzór do pracy nad mapami

Zmiany specyfikacji rysunku, skryptu map, podglądu, generatorów i przykładów — od
najnowszych. Każdy wpis: **co** się zmieniło, **dlaczego** i **skąd wiadomo, że działa**.
Zasady: [`README.md`](README.md).

## 2026-12-22 — mapy z obrazkiem (JPG, PNG) i strefy kliknięcia

**Co:**

* **Nowy rodzaj mapy:** tłem może być obrazek JPG albo PNG, a miejsca to niewidoczne
  strefy `data-strefa="true"` w grupach `data-element`. Specyfikacja: nowy rozdział 18
  (formaty, limity, wymiary, strefy, odkrywanie, lista kontrolna) i poprawki w rozdziałach
  1, 2, 4, 5.4, 7, 10, 13, 15.
* **Skrypt map** (`narzedzia/przygotuj_mape.py`): sprawdza obrazki (format, budowa pliku,
  wielkość, proporcje, położenie) i strefy, usuwa z obrazków dane niewidoczne (GPS, data,
  miniaturki, dopiski po końcu pliku), wkłada je do pliku mapy bez zmiany pikseli. Mapa z
  obrazkiem nie dostaje kolorów fosforu.
* **Podgląd** (`narzedzia/podglad_mapy.cjs`): opcja `--strefy`; uszkodzony obrazek to błąd.
* **Nowe narzędzie** `narzedzia/przygotuj_obraz.cjs`: zdjęcie → czysty obrazek (obrót,
  wielkość, bez GPS; także z WebP, AVIF, GIF i BMP).
* **Aplikacja** (`mapa.js`, `kampania.js`, `slate.css`): osadzone obrazki, kliknięcia tylko w
  strefy, obrys po najechaniu, stałe kolory mapy z obrazkiem; po nieudanym wczytaniu mapy
  ponowne wejście na zakładkę próbuje jeszcze raz.
* **Przykład:** mapa „Wioska” w kampanii „Wzór” (generator `wioska.py`, obrazek użytkownika
  bez zmian) i jej kopia w `Przyklady/`.

**Dlaczego:** użytkownik chce, żeby mapą mógł być zwykły obrazek z klikalnymi miejscami.
Projekt i decyzje: [`Analizy/RozbudowaOMapyHybrydowe.md`](../Analizy/RozbudowaOMapyHybrydowe.md).
Zgłoszenia naprawione przy okazji (były w planie tej rozbudowy):
[obrazek po cichu przepuszczany przez skrypt i podgląd](Problemy/2026-12-22_Obrazek_na_rysunku_dawal_pusta_mape_bez_bledu.md),
[mapa nie wczytywała się ponownie po błędzie](Problemy/2026-12-22_Mapa_po_bledzie_wczytania_nie_probuje_ponownie.md).

**Skąd wiadomo, że działa:** testy skryptu map i obrazków 47/47 (w tym zgodność tabel w
rozdziale 18 z limitami w kodzie), jednostkowe 30/30, cała aplikacja 113/113 (17 nowych kroków:
kliknięcia, obrys, kolory, odkrywanie bez mignięcia, uszkodzony obrazek, obcy adres, telefony i
tablet). Dotychczasowe mapy Wzoru i Iliac przygotowane nowym skryptem są takie same poza datą.
Piksele obrazka na mapie Wioska identyczne z plikiem użytkownika. Czas otwarcia Wioski: 0,33 s na
komputerze i 1,5 s przy procesorze spowolnionym 6 razy (Kraina: 0,26 s i 1,1 s).
**Niesprawdzone:** prawdziwe telefony i tablety.

## 2026-12-22 — ukryte miejsca i zakładki nie pokazują się przed ustawieniami admina

**Co:**

* Aplikacja (`aplikacja/js/kampania.js`, `kampania.html`): Gracz i Edytor nie widzą
  zakładek, map ani indeksu, dopóki ustawienia admina nie przyjdą z bazy. Do tego czasu
  na ekranie jest „WCZYTYWANIE USTAWIEŃ…”, a przy braku połączenia (albo po 10 s bez
  odpowiedzi) — „BRAK POŁĄCZENIA Z BAZĄ”. Po powrocie sieci strona otwiera się sama, na
  mapie i miejscu z adresu. U admina bez zmian.
* Udawana baza do testów (`testy/e2e/falszywy-firebase/`): flaga
  `falszywa-baza-ustawienia` — opóźnienie, brak połączenia albo odmowa samych ustawień.
* Specyfikacja, skrypt map i przykłady — bez zmian; map nie trzeba przygotowywać od nowa.

**Dlaczego:** miejsce zasłonięte w aplikacji (a widoczne w manifeście) i ukryta zakładka
pokazywały się graczowi na chwilę, a bez połączenia — na stałe. Zgłoszenie:
[`Problemy/2026-12-22_Ukryte_miejsca_i_zakladki_widoczne_przed_wczytaniem_ustawien.md`](Problemy/2026-12-22_Ukryte_miejsca_i_zakladki_widoczne_przed_wczytaniem_ustawien.md).

**Skąd wiadomo, że działa:** nowe kroki testu e2e nie przechodzą na starym kodzie, a na
nowym tak (razem 96/96); testy jednostkowe 29/29 i skryptu map 18/18. Próba z prawdziwymi
bibliotekami Firebase 13.2.0 i lokalnym emulatorem bazy: przed zmianą ukryte miejsce i
zakładka były widoczne 0,1 s (szybka sieć) i 1,1 s (wolna sieć), po zmianie — ani razu.

## 2026-11-17 — samodzielna specyfikacja rysunku

**Co:**

* `Specyfikacja_rysunku_mapy.md` przeredagowana tak, żeby działała bez dostępu do
  repozytorium NotatkiRPG (w innym repozytorium albo w oknie rozmowy z agentem AI).
  Na początku nowa tabela **„Pliki”** ze ścieżkami do specyfikacji i przykładów
  (`Rysunek_kraina.svg`, `Rysunek_palac.svg`, `Rysunek_pole_bitwy.svg`) — do
  dostosowania przed przekazaniem. Usunięte: opis położenia pliku w repozytorium,
  polecenia skryptu map i podglądu, odwołania do testów, generatorów, `AGENTS.md`,
  `Analizy/` i kampanii tego repozytorium. Narzędzia opisane są ogólnie jako
  „przygotowanie map”.
* Rozdział 11 opisuje teraz, co agent oddaje (rysunek + lista miejsc, obszary i punkty
  `start`) — manifest uzupełnia osoba prowadząca aplikację. Rozdział 12 to
  sprawdzenie bez narzędzi (8 kroków, w tym oba stany mapy z miejscami do odkrycia).
* Numeracja rozdziałów bez zmian (odwołania w innych plikach dalej pasują).
* Polecenia skryptu map (`--sprawdz`, tabela komunikatów), podglądu (`--na-start`,
  `--wycinek`), testów i opis generatorów przeniesione do `Template/README.md`,
  rozdział „Sprawdzanie rysunku w tym repozytorium”. Polecenie dla innego agenta
  prosi o sprawdzenie z rozdziału 12 bez warunku „jeśli możesz uruchomić Pythona”.

**Dlaczego:** specyfikację przekazuje się agentom bez dostępu do tego repozytorium —
polecenia i ścieżki stąd były dla nich nieprawdziwe albo nie do wykonania.

**Skąd wiadomo, że działa:** zmiana dotyczy tylko dokumentacji; przegląd tekstu
(brak `python3`, `node`, `narzedzia/`, `kampanie/`, `testy/` w specyfikacji), odnośniki
w spisie treści sprawdzone, testy jednostkowe i testy skryptu map przechodzą.

## 2026-11-16 — miejsca do odkrycia, folder `Template/`

**Co:**

* Miejsca do odkrycia: w manifeście `elementy[].widocznyDomyslnie: false` — miejsce na
  start zasłonięte przed graczami; admin odkrywa je w aplikacji (pole 👁 obok ◈).
  Specyfikacja: nowe rozdziały 5.7 (zasady rysowania: wersja „po odkryciu”, pełne tło
  pod spodem, wszystko w grupie miejsca, jawne identyfikatory i nazwy) i 5.8.
* Nowy znacznik `<g data-nalezy-do="id-miejsca">` — grafika miejsca poza jego grupą
  (np. ścieżka pod górami), zasłaniana i odkrywana razem z nim; skrypt map sprawdza go
  (istniejące miejsce z tej samej mapy, tylko na `<g>`, nie w grupie miejsca, bez
  miejsc w środku).
* Skrypt map: lista „Do odkrycia (na start zasłonięte przed graczami)”, uwaga przy
  wartościach innych niż true/false, pole `widocznyDomyslnie` w propozycji „NOWE
  ELEMENTY”.
* Podgląd: opcja `--na-start` (mapa bez miejsc do odkrycia — sprawdzenie „dziur”).
* Przykłady: po 2–3 miejsca do odkrycia na każdej mapie kampanii „Wzór” (Smocza Jama ze
  ścieżką `data-nalezy-do`, Chata Zielarki, Stara sztolnia, Ukryte przejście, Skrytka za
  kominkiem, Pole minowe — z lejami dorysowanymi pod spodem, Tunel, Gniazdo snajpera).
* Folder `Template/`: specyfikacja przeniesiona z katalogu głównego
  (`Template/Specyfikacja_rysunku_mapy.md`), kopie przykładowych rysunków w
  `Template/Przyklady/` (generatory zapisują je razem z oryginałami), zgłoszenia w
  `Template/Problemy/`, ten dziennik. Specyfikacja przejrzana i uzupełniona (stan kodu
  z 2026-11-16).

**Dlaczego:** decyzja użytkownika po analizie `Analizy/Spoilery.md` (wariant A); folder
`Template/` — żeby innemu agentowi dało się przekazać instrukcję i przykładowy plik.

**Skąd wiadomo, że działa:** testy skryptu (`testy/test_przygotuj_mape.py`: miejsca do
odkrycia, błędy `data-nalezy-do`, wartości pól w manifeście, kopie przykładów identyczne
z oryginałami, mapy aktualne względem rysunków), test e2e (gracz nie widzi zasłoniętych
miejsc — także w chwili wczytania mapy; odkrycie na żywo), pełny przykład z rozdziału 16
sprawdzony skryptem (2 grupy `tylko-mg`, 4 + 2 miejsca, bez błędów), podglądy wszystkich
map „Wzoru” z odkrytymi i z zasłoniętymi miejscami (`--na-start`) — bez dziur.

## 2026-11-15 — kampania „Wzór”, arkusze stylów, kolory oryginału

**Co:**

* Skrypt map usuwa **każdy** arkusz `<style>` z rysunku — także w grupie, w deseniu i w
  przestrzeni nazw XHTML (wcześniej przechodził do mapy graczy — zgłoszenie
  `Problemy/2026-11-15_Arkusz_style_poza_defs_trafial_do_map_graczy.md`).
* Kampania „Wzór” (`kampanie/Template/`): trzy mapy z generatorami rysunków
  (`kampanie/Template/generator/`) — fantasy, plan pałacu, mapa taktyczna.
* Kolory: „kolory oryginału” domyślne dla map; podgląd mapy we wszystkich trybach
  (`narzedzia/podglad_mapy.cjs`).
* Specyfikacja: rozdział 17 — praktyczne wskazówki z rysowania map „Wzoru”; zasada
  szerokości napisów (znaki × `font-size` × 0,6).

**Dlaczego:** wzór i prezentacja aplikacji; przy rysowaniu wyszła luka w usuwaniu
arkuszy stylów.

**Skąd wiadomo, że działa:** test `test_arkusze_stylow_rysunku_usuwane_wszedzie`, testy
„raport bez uwag” i „mapy aktualne względem rysunków” dla każdej kampanii z rejestru,
test e2e kampanii „Wzór” (komputer, telefony, tablet).

## Wcześniej

Pierwsza wersja specyfikacji i skryptu map powstała przy kampanii Iliac — historia w
repozytorium (`git log -- narzedzia/przygotuj_mape.py`).
