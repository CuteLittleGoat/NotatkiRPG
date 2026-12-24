// Ikony aplikacji na ekran telefonu (PNG) z rysunku aplikacja/grafika/ikona.svg.
//
// Użycie (z katalogu głównego repozytorium), po każdej zmianie ikona.svg:
//   node narzedzia/przygotuj_ikony.cjs
//
// Tworzy pliki wymienione w manifest.webmanifest:
//   ikona-192.png, ikona-512.png  — sam rysunek na przezroczystym tle;
//   ikona-maska-512.png           — rysunek pomniejszony na pełnym tle. Android przycina taką
//                                   ikonę do koła albo innego kształtu; pewny jest tylko środek
//                                   (koło o średnicy 80% obrazka), więc rysunek musi się w nim zmieścić.
//
// Wymaga pakietu „playwright” z przeglądarką Chromium (jak test e2e — testy/README.md).

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const GRAFIKA = path.join(__dirname, "..", "aplikacja", "grafika");
const TLO = "#020b05"; // jak „background_color” w manifest.webmanifest i --tlo w slate.css
const IKONY = [
  { plik: "ikona-192.png", bok: 192, skala: 1, tlo: "transparent" },
  { plik: "ikona-512.png", bok: 512, skala: 1, tlo: "transparent" },
  { plik: "ikona-maska-512.png", bok: 512, skala: 0.7, tlo: TLO }
];

(async () => {
  const rysunek = `data:image/svg+xml;base64,${fs.readFileSync(path.join(GRAFIKA, "ikona.svg")).toString("base64")}`;
  const przegladarka = await chromium.launch();
  try {
    for (const { plik, bok, skala, tlo } of IKONY) {
      const strona = await przegladarka.newPage({ viewport: { width: bok, height: bok } });
      await strona.setContent(
        `<body style="margin:0;height:100vh;display:grid;place-items:center;background:${tlo}">` +
          `<img src="${rysunek}" style="width:${skala * 100}vw;height:${skala * 100}vw">`
      );
      await strona.screenshot({ path: path.join(GRAFIKA, plik), omitBackground: true });
      await strona.close();
      console.log(`Zapisano aplikacja/grafika/${plik} (${bok} × ${bok})`);
    }
  } finally {
    await przegladarka.close();
  }
})();
