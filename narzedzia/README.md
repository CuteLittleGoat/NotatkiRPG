# Narzędzia

Skrypty uruchamiane z katalogu głównego repozytorium. Aplikacja działa bez nich — to
pomoc przy mapach i ikonach.

| Plik | Do czego służy |
|---|---|
| `przygotuj_mape.py` | Z rysunku od MG robi mapy dla graczy w stylu Data-Slate: usuwa grupy `tylko-mg` i wszystkie arkusze `<style>` rysunku, sprawdza, czy nie zostały ślady materiału MG, wycina obszary map z manifestu, nadaje kolory motywów (zostawiając oryginalne kolory rysunku dla trybu „kolory oryginału”) i porównuje miejsca z manifestem. Wymaga tylko Pythona 3.9+. Wypisuje też miejsca do odkrycia (`widocznyDomyslnie: false`) i sprawdza grupy `data-nalezy-do`. Na mapie z obrazkiem sprawdza format, wielkość i proporcje obrazka oraz strefy kliknięcia, usuwa z niego niewidoczne dane (np. GPS) i wkłada go do pliku mapy — samych pikseli nie zmienia. Szczegóły: `kampanie/README.md`, wymagania wobec rysunku: `Template/Specyfikacja_rysunku_mapy.md`. |
| `przygotuj_obraz.cjs` | Zdjęcie, skan albo ilustracja → czysty obrazek do mapy: utrwala obrót, zmniejsza (domyślnie do 2800 pikseli), usuwa miejsce wykonania zdjęcia (GPS), datę, model telefonu i komentarze. Czyta JPG, PNG, WebP, AVIF, GIF i BMP (HEIC nie), zapisuje JPG albo PNG. Używać tylko, gdy trzeba — zapisuje obrazek na nowo; dobry plik zostaw bez zmian. Wymaga pakietu `playwright` z Chromium. |
| `podglad_mapy.cjs` | Obrazki PNG mapy (albo rysunku) we wszystkich trybach kolorów — kolory oryginału, zielony, bursztynowy, czerwony — bez uruchamiania aplikacji. Opcja `--na-start` — mapa tak, jak gracze widzą ją na początku (bez miejsc do odkrycia z manifestu). Opcja `--strefy` — ponumerowane obrysy stref kliknięcia na mapie z obrazkiem i lista miejsc. Zgłasza błąd, gdy obrazek jest uszkodzony. Zapisuje do `testy/e2e/wyniki/podglad/` (poza repozytorium). Wymaga pakietu `playwright` z Chromium (jak test e2e). |
| `przygotuj_ikony.cjs` | Z `aplikacja/grafika/ikona.svg` robi ikony PNG aplikacji na telefon (wymienione w `manifest.webmanifest`). Uruchom po każdej zmianie `ikona.svg`. Wymaga pakietu `playwright` z Chromium. |
| `szablon_kampanii/` | Szablon manifestu `kampania.json` dla nowej kampanii (pełny przykład: `kampanie/Template/`). |

Instrukcja rysowania map i przykładowe rysunki: folder [`Template/`](../Template/README.md).

```bash
python3 narzedzia/przygotuj_mape.py kampanie/Iliac --sprawdz   # tylko raport
python3 narzedzia/przygotuj_mape.py kampanie/Iliac             # zapis map
node narzedzia/podglad_mapy.cjs kampanie/Iliac/mapa_okolice.svg                      # podgląd w 4 trybach
node narzedzia/podglad_mapy.cjs kampanie/Iliac/mapa_okolice.svg --motywy=zielony --szerokosc=3000 --wycinek=800,500,1000,600
node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_kraina.svg --na-start         # bez miejsc do odkrycia
node narzedzia/podglad_mapy.cjs kampanie/Template/mapa_wioska.svg --strefy           # strefy kliknięcia na obrazku
node narzedzia/przygotuj_obraz.cjs zdjecie.jpg kampanie/NazwaKampanii/Obraz_nazwa.jpg [--bok=2800] [--jakosc=85] [--nadpisz]
node narzedzia/przygotuj_ikony.cjs                              # ikony aplikacji na telefon
```
