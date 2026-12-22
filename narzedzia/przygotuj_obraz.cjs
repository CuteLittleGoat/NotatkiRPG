// Zdjęcie, skan albo ilustracja → czysty obrazek do mapy (Template/Specyfikacja_rysunku_mapy.md,
// rozdział „Mapy z obrazkiem”).
//
// Użycie (z katalogu głównego repozytorium):
//   node narzedzia/przygotuj_obraz.cjs zdjecie.jpg kampanie/NazwaKampanii/Obraz_wioska.jpg
//   node narzedzia/przygotuj_obraz.cjs ilustracja.webp kampanie/NazwaKampanii/Obraz_wioska.jpg --bok=2400
//
// Co robi:
//   * utrwala obrót zdjęcia (telefony często zapisują go tylko w znaczniku);
//   * zmniejsza obrazek, jeśli dłuższy bok ma więcej pikseli niż --bok (nigdy nie powiększa);
//   * zapisuje sam obraz: bez miejsca wykonania zdjęcia (GPS), daty, modelu telefonu i komentarzy,
//     a w PNG także bez kolorów ukrytych pod przezroczystością.
//
// Czyta: JPG, PNG, WebP, AVIF, GIF i BMP (z animacji bierze jeden nieruchomy obraz).
// Nie czyta HEIC (zdjęcia z iPhone'a) — zapisz je w telefonie jako JPG. Zapisuje: JPG albo PNG
// (według nazwy pliku wynikowego); przezroczyste tło zachowuje tylko PNG.
//
// Opcje:
//   --bok=…      największa długość dłuższego boku w pikselach (domyślnie 2800, najwyżej 4096)
//   --jakosc=…   jakość JPG od 50 do 95 (domyślnie 85)
//   --nadpisz    pozwala zastąpić istniejący plik wynikowy (także plik wejściowy)
//
// NIE sprawdza, co jest na obrazku — obejrzyj go przed wrzuceniem do repozytorium.
// Wymaga pakietu „playwright” z przeglądarką Chromium (jak test e2e — testy/README.md).

const fs = require("fs");
const path = require("path");

const TYPY = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", gif: "image/gif", bmp: "image/bmp" };

function zakoncz(tekst) {
  console.error(`BŁĄD: ${tekst}`);
  process.exit(2);
}

function opcja(nazwa, domyslna, od, dokad) {
  const arg = process.argv.find((a) => a.startsWith(`--${nazwa}=`));
  const wartosc = arg ? Number(arg.slice(nazwa.length + 3)) : domyslna;
  if (!Number.isInteger(wartosc) || wartosc < od || wartosc > dokad) zakoncz(`--${nazwa} musi być liczbą całkowitą od ${od} do ${dokad}.`);
  return wartosc;
}

const rozszerzenie = (plik) => path.extname(plik).slice(1).toLowerCase();

(async () => {
  const [wejscie, wyjscie] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (!wejscie || !wyjscie) zakoncz("podaj plik wejściowy i wynikowy, np.: node narzedzia/przygotuj_obraz.cjs zdjecie.jpg kampanie/NazwaKampanii/Obraz_wioska.jpg");
  const typ = TYPY[rozszerzenie(wejscie)];
  if (!typ) zakoncz(`nie obsługuję plików .${rozszerzenie(wejscie)} — zapisz obrazek jako JPG albo PNG (np. zrzutem ekranu).`);
  if (!["jpg", "jpeg", "png"].includes(rozszerzenie(wyjscie))) zakoncz("plik wynikowy musi mieć rozszerzenie .jpg albo .png.");
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z]+$/.test(path.basename(wyjscie))) zakoncz("nazwa pliku wynikowego: tylko litery bez polskich znaków, cyfry, „_” i „-”.");
  if (!fs.existsSync(wejscie)) zakoncz(`nie ma pliku ${wejscie}.`);
  if (fs.existsSync(wyjscie) && !process.argv.includes("--nadpisz")) zakoncz(`plik ${wyjscie} już istnieje — dodaj --nadpisz, żeby go zastąpić.`);
  const bok = opcja("bok", 2800, 100, 4096);
  const jakosc = opcja("jakosc", 85, 50, 95);
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch {
    zakoncz("brak pakietu „playwright” (instrukcja: testy/README.md, rozdział o teście e2e).");
  }

  const dane = fs.readFileSync(wejscie);
  const jakoPng = rozszerzenie(wyjscie) === "png";
  const przegladarka = await chromium.launch();
  let wynik;
  try {
    const strona = await przegladarka.newPage();
    wynik = await strona.evaluate(
      async ({ b64, typ, bok, jakosc, jakoPng }) => {
        const obraz = new Image();
        obraz.src = `data:${typ};base64,${b64}`;
        try {
          await obraz.decode();
        } catch {
          return null;
        }
        const skala = Math.min(1, bok / Math.max(obraz.naturalWidth, obraz.naturalHeight));
        const plotno = document.createElement("canvas");
        plotno.width = Math.round(obraz.naturalWidth * skala);
        plotno.height = Math.round(obraz.naturalHeight * skala);
        const t = plotno.getContext("2d");
        if (!jakoPng) {
          t.fillStyle = "#ffffff"; // JPG nie ma przezroczystości
          t.fillRect(0, 0, plotno.width, plotno.height);
        }
        t.imageSmoothingQuality = "high";
        t.drawImage(obraz, 0, 0, plotno.width, plotno.height);
        return {
          b64: plotno.toDataURL(jakoPng ? "image/png" : "image/jpeg", jakosc / 100).split(",")[1],
          bylo: [obraz.naturalWidth, obraz.naturalHeight],
          jest: [plotno.width, plotno.height]
        };
      },
      { b64: dane.toString("base64"), typ, bok, jakosc, jakoPng }
    );
  } finally {
    await przegladarka.close();
  }
  if (!wynik) zakoncz(`nie da się odczytać obrazka ${wejscie} — plik jest uszkodzony albo to inny format niż w nazwie.`);
  const gotowe = Buffer.from(wynik.b64, "base64");
  fs.writeFileSync(wyjscie, gotowe);
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  console.log(`${wejscie}: ${wynik.bylo.join("×")} px, ${kb(dane.length)}`);
  console.log(`Zapisano ${wyjscie}: ${wynik.jest.join("×")} px, ${kb(gotowe.length)}, bez metadanych.`);
  console.log("Obejrzyj obrazek w pełnej wielkości — narzędzie nie wie, co na nim jest.");
})().catch((e) => {
  console.error(`BŁĄD: ${e.message}`);
  process.exit(1);
});
