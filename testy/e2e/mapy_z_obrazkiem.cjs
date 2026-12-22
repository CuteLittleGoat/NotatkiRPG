// Testy e2e map z obrazkiem (uruchamia je testy/e2e/uruchom.cjs).
//
// Kampania próbna jest wymyślona i powstaje przy każdym uruchomieniu w testy/e2e/wyniki/ (folder
// nie jest wersjonowany): obrazki PNG rysuje ten plik, a mapę robi prawdziwy skrypt
// narzedzia/przygotuj_mape.py (potrzebny python3). Na liście kampanii jest tylko w tych testach.
//
// Klikamy prawdziwą myszą albo palcem w punkty podane w jednostkach mapy — element.click()
// ominąłby sprawdzenie, czy kliknięcie trafia we właściwą strefę.

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { execFileSync } = require("child_process");

const KORZEN = path.join(__dirname, "..", "..");
const FOLDER = "testy/e2e/wyniki/kampania-obrazkowa";

/** Najprostszy PNG RGBA z prostokątów i kół: ksztalty = [[kolor, "rect"|"kolo", …liczby], …]. */
function png(szer, wys, ksztalty) {
  const dane = Buffer.alloc((szer * 4 + 1) * wys);
  for (const [kolor, rodzaj, a, b, c, d] of ksztalty) {
    const w = rodzaj === "rect";
    const [x1, y1, x2, y2] = (w ? [a, b, a + c, b + d] : [a - c, b - c, a + c, b + c]).map(Math.round);
    for (let y = Math.max(0, y1); y < Math.min(wys, y2); y++) {
      for (let x = Math.max(0, x1); x < Math.min(szer, x2); x++) {
        if (!w && (x - a) ** 2 + (y - b) ** 2 > c * c) continue;
        dane.set([...kolor, 255], y * (szer * 4 + 1) + 1 + x * 4);
      }
    }
  }
  const kawalek = (typ, tresc) => {
    const t = Buffer.concat([Buffer.from(typ), tresc]);
    const wynik = Buffer.alloc(t.length + 8);
    wynik.writeUInt32BE(tresc.length, 0);
    t.copy(wynik, 4);
    wynik.writeUInt32BE(zlib.crc32(t), t.length + 4);
    return wynik;
  };
  const naglowek = Buffer.alloc(13);
  naglowek.writeUInt32BE(szer, 0);
  naglowek.writeUInt32BE(wys, 4);
  naglowek.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    kawalek("IHDR", naglowek),
    kawalek("IDAT", zlib.deflateSync(dane, { level: 3 })),
    kawalek("IEND", Buffer.alloc(0))
  ]);
}

const KOLORY = { tlo: [232, 220, 192], las: [92, 128, 84], karczma: [170, 85, 51], studnia: [70, 120, 160], wieza: [120, 60, 140] };

function zbudujKampanie() {
  const folder = path.join(KORZEN, FOLDER);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  // Obrazek 1800 × 1200 px na mapie 1200 × 800 jednostek (1,5 piksela na jednostkę).
  const k = 1.5;
  const r = (kolor, x, y, w, h) => [KOLORY[kolor], "rect", x * k, y * k, w * k, h * k];
  fs.writeFileSync(
    path.join(folder, "Obraz_proba.png"),
    png(1200 * k, 800 * k, [r("tlo", 0, 0, 1200, 800), r("las", 700, 450, 450, 300), r("karczma", 210, 290, 95, 60), [KOLORY.studnia, "kolo", 565 * k, 395 * k, 40 * k]])
  );
  fs.writeFileSync(path.join(folder, "Obraz_wieza.png"), png(120, 160, [[KOLORY.wieza, "rect", 45, 30, 30, 120]])); // reszta przezroczysta
  const strefa = (znacznik, reszta) => `<${znacznik} data-strefa="true" ${reszta} fill="#00c8ff"/>`;
  const miejsce = (id, tresc) => `<g data-element="${id}"><title>${id}</title>${tresc}</g>`;
  fs.writeFileSync(
    path.join(folder, "Rysunek_proba.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
<image x="0" y="0" width="1200" height="800" href="Obraz_proba.png"/>
${miejsce("proba-las", strefa("rect", 'x="700" y="450" width="450" height="300"'))}
${miejsce("proba-szalas", strefa("rect", 'x="880" y="560" width="80" height="60"'))}
${miejsce("proba-karczma", strefa("rect", 'x="210" y="290" width="95" height="60"') + strefa("rect", 'x="205" y="370" width="105" height="34"'))}
${miejsce("proba-studnia", strefa("circle", 'cx="565" cy="395" r="40"'))}
${miejsce("proba-kapliczka", strefa("rect", 'x="394" y="594" width="12" height="12"'))}
<g transform="translate(700,60) scale(2)">${miejsce("proba-kuznia", strefa("polygon", 'points="0,20 40,0 60,40 10,50"'))}</g>
<g data-element="proba-wieza"><title>Wieża</title><image x="960" y="120" width="120" height="160" href="Obraz_wieza.png"/>${strefa("rect", 'x="1005" y="150" width="30" height="120"')}</g>
${miejsce("proba-brama", '<rect x="100" y="600" width="40" height="18" fill="#806850"/><text x="120" y="640" font-size="16" text-anchor="middle" fill="#2b2116">Brama</text>')}
</svg>`
  );
  fs.writeFileSync(
    path.join(folder, "Rysunek_wektor.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700"><rect width="1000" height="700" fill="#efe3c4"/>${miejsce("wektor-dab", '<circle cx="500" cy="350" r="30" fill="#5c8054"/><text x="500" y="400" font-size="18" text-anchor="middle" fill="#2b2116">Stary dąb</text>')}</svg>`
  );
  const mapa = (id, nazwa, obszar) => ({ id, nazwa, plik: `mapa_${id}.svg`, kolor: "oryginalny", widocznaDomyslnie: true, zrodlo: { plik: `Rysunek_${id}.svg`, obszar } });
  const e = (id, nazwa, dodatki = {}) => ({ id, nazwa, aliasy: [], kategoria: "k", opis: "", mapa: id.split("-")[0], dostepnyDomyslnie: true, ...dodatki });
  const manifest = {
    id: "obrazkowa",
    nazwa: "Obrazkowa",
    wersjaMapy: "test",
    kolor: "zielony",
    mapy: [mapa("proba", "Próba", "0 0 1200 800"), mapa("wektor", "Wektor", "0 0 1000 700")],
    kategorie: { k: "Miejsca" },
    elementy: [
      e("proba-las", "Las"),
      e("proba-szalas", "Szałas"),
      e("proba-karczma", "Karczma", { mapaSzczegolowa: "wektor" }),
      e("proba-studnia", "Studnia"),
      e("proba-kapliczka", "Kapliczka"),
      e("proba-kuznia", "Kuźnia", { widocznyDomyslnie: false }),
      e("proba-wieza", "Wieża", { widocznyDomyslnie: false, dostepnyDomyslnie: false }),
      e("proba-brama", "Brama"),
      e("wektor-dab", "Stary dąb")
    ]
  };
  fs.writeFileSync(path.join(folder, "kampania.json"), JSON.stringify(manifest));
  execFileSync("python3", [path.join("narzedzia", "przygotuj_mape.py"), FOLDER], { cwd: KORZEN, stdio: ["ignore", "pipe", "pipe"] });
}

module.exports = async function testyMapZObrazkiem({ krok, zalozenie, nowyKontekst, nowaStrona, zaloguj, bezPrzewijaniaWBok, przegladarka, devices, ADRES, WYNIKI, REJESTR }) {
  zbudujKampanie();
  const rejestr = { ...REJESTR, kampanie: [...REJESTR.kampanie, { id: "obrazkowa", nazwa: "Obrazkowa", folder: FOLDER, widocznaDomyslnie: true }] };
  const PROBA = '.plansza:not([hidden]) svg[data-mapa="proba"]';
  const na = (id) => `.plansza svg [data-element="${id}"]`;

  const kontekst = async (opcje) => {
    const c = await nowyKontekst(przegladarka, opcje);
    await c.route(/\/kampanie\.json(\?.*)?$/, (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify(rejestr) }));
    return c;
  };
  const gotowa = async (s, mapa = "proba") => {
    await s.waitForSelector(`.plansza:not([hidden]) svg[data-mapa="${mapa}"] .el-naroznik`, { state: "attached" });
    await s.waitForTimeout(250);
  };
  const otworz = async (c, login, haslo, bledy, adres = "#proba") => {
    const s = await nowaStrona(c, bledy);
    await s.goto(`${ADRES}/index.html`);
    await zaloguj(s, login, haslo);
    await s.goto(`${ADRES}/kampania.html?k=obrazkowa${adres}`);
    return s;
  };
  /** Punkt mapy (w jednostkach) → piksel ekranu. */
  const naEkranie = (s, x, y, mapa = "proba") =>
    s.$eval(`.plansza svg[data-mapa="${mapa}"]`, (svg, [a, b]) => {
      const p = new DOMPoint(a, b).matrixTransform(svg.getScreenCTM());
      return [p.x, p.y];
    }, [x, y]);
  const karta = (s) => s.$eval("#panel", (p) => (p.hidden ? null : p.querySelector(".panel-nazwa").textContent));
  const zamknijKarte = async (s) => {
    if (await s.$eval("#panel", (p) => !p.hidden)) await s.click("#panel .przycisk-ikona");
    await s.waitForSelector("#panel", { state: "hidden" });
  };
  /** Kliknięcie myszą w punkt mapy; zwraca nazwę otwartej karty albo null. */
  const klik = async (s, x, y) => {
    await zamknijKarte(s);
    await s.mouse.click(...(await naEkranie(s, x, y)));
    await s.waitForTimeout(120);
    return karta(s);
  };
  /** Kolor piksela ze zrzutu ekranu w punkcie mapy. */
  const kolor = async (s, x, y) => {
    const [px, py] = await naEkranie(s, x, y);
    const zrzut = (await s.screenshot({ clip: { x: Math.round(px), y: Math.round(py), width: 1, height: 1 } })).toString("base64");
    return s.evaluate(async (b64) => {
      const obraz = new Image();
      obraz.src = `data:image/png;base64,${b64}`;
      await obraz.decode();
      const t = document.createElement("canvas").getContext("2d");
      t.drawImage(obraz, 0, 0);
      return [...t.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    }, zrzut);
  };
  const ten = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 3);
  const ustaw = (s, sciezka) => s.click(`#indeks input[aria-label="${sciezka}"]`);
  const indeks = async (s) => {
    if (await s.$eval("#indeks", (x) => x.hidden)) await s.click("#przycisk-indeks");
    await s.waitForSelector("#indeks:not([hidden]) .indeks-pozycja");
  };

  const bledy = [];
  const c = await kontekst();
  const g = await otworz(c, "test-gracz", "haslo-gracza", bledy);
  let a = null;

  await krok("[mapa z obrazkiem] gracz widzi obrazek we własnych kolorach; zasłoniętej wieży i kuźni nie ma", async () => {
    await gotowa(g);
    zalozenie(ten(await kolor(g, 230, 300), KOLORY.karczma), `kolor karczmy: ${await kolor(g, 230, 300)}`);
    zalozenie(ten(await kolor(g, 750, 500), KOLORY.las), `kolor lasu: ${await kolor(g, 750, 500)}`);
    zalozenie(ten(await kolor(g, 1020, 200), KOLORY.tlo), "w miejscu zasłoniętej wieży nie widać tła");
    for (const id of ["proba-wieza", "proba-kuznia"]) {
      const widac = await g.$$eval(`${na(id)}, ${na(id)} *`, (l) => l.some((x) => getComputedStyle(x).visibility !== "hidden"));
      zalozenie(!widac, `${id} jest widoczne`);
    }
    zalozenie(await g.$eval(".obszar-map", (o) => getComputedStyle(o.querySelector(":scope > .skan")).display === "none"), "linie ekranu na obrazku");
    await g.screenshot({ path: path.join(WYNIKI, "17_gracz_mapa_z_obrazkiem.png") });
  });

  await krok("[mapa z obrazkiem] kliknięcia trafiają w strefy: kształty, dwie strefy, mały obiekt na dużym, brzeg i tło", async () => {
    for (const [x, y, oczekiwane, opis] of [
      [255, 320, "Karczma", "prostokąt"],
      [255, 387, "Karczma", "druga strefa tego samego miejsca"],
      [565, 395, "Studnia", "koło"],
      [530, 360, null, "róg obok koła"],
      [920, 590, "Szałas", "mały obiekt na lesie"],
      [750, 700, "Las", "duży obszar"],
      [400, 600, "Kapliczka", "strefa 12 × 12"],
      [411, 611, "Kapliczka", "strefa poszerzona do 30 × 30"],
      [120, 609, "Brama", "zwykłe miejsce wektorowe na obrazku"],
      [600, 600, null, "puste tło"],
      [1020, 200, null, "zasłonięta wieża"],
      [760, 120, null, "zasłonięta kuźnia"]
    ]) {
      const jest = await klik(g, x, y);
      zalozenie(jest === oczekiwane, `${opis} (${x}, ${y}): otwarto „${jest}”, a powinno „${oczekiwane}”`);
    }
    await indeks(g);
    const nazwy = await g.$$eval("#indeks .indeks-nazwa", (n) => n.map((x) => x.textContent));
    zalozenie(nazwy.filter((n) => n === "Karczma").length === 1, `indeks: ${nazwy}`);
    zalozenie(!nazwy.includes("Wieża") && !nazwy.includes("Kuźnia"), `zasłonięte miejsca w indeksie: ${nazwy}`);
    zalozenie((await g.$$(`${na("proba-karczma")} .el-kropka`)).length === 1, "dwie kropki przy jednym miejscu");
  });

  await krok("[mapa z obrazkiem] obrys po najechaniu i wybraniu, klawiatura (Tab, Enter, Spacja), nazwa dla czytnika ekranu", async () => {
    await zamknijKarte(g);
    const obrys = () => g.$eval(`${na("proba-studnia")} .el-obrys`, (o) => getComputedStyle(o).opacity);
    await g.mouse.move(...(await naEkranie(g, 600, 600)));
    await g.waitForTimeout(250);
    zalozenie((await obrys()) === "0", "obrys widać bez najechania");
    await g.mouse.move(...(await naEkranie(g, 565, 395)));
    await g.waitForTimeout(250);
    zalozenie((await obrys()) === "1", "brak obrysu po najechaniu");
    await g.screenshot({ path: path.join(WYNIKI, "17_gracz_najechanie.png") });
    await g.mouse.move(...(await naEkranie(g, 600, 600)));
    for (const klawisz of ["Enter", "Space"]) {
      await g.focus(na("proba-studnia"));
      await g.keyboard.press(klawisz);
      await g.waitForSelector("#panel:not([hidden]) .panel-nazwa:has-text('Studnia')");
      zalozenie((await obrys()) === "1", "brak obrysu wybranego miejsca");
      await zamknijKarte(g);
    }
    zalozenie((await g.getAttribute(na("proba-studnia"), "aria-label")) === "Studnia", "zła etykieta");
    zalozenie((await g.$eval(`${na("proba-studnia")} [data-strefa]`, (x) => getComputedStyle(x).fill)) === "rgba(0, 0, 0, 0)", "strefa nie jest przezroczysta");
  });

  await krok("[mapa z obrazkiem] przeciąganie od strefy i kółko myszy — bez otwierania karty, obrazek i strefy razem", async () => {
    await zamknijKarte(g);
    const [x, y] = await naEkranie(g, 565, 395);
    await g.mouse.move(x, y);
    await g.mouse.down();
    await g.mouse.move(x + 90, y + 30, { steps: 6 });
    await g.mouse.up();
    await g.waitForTimeout(100);
    zalozenie((await karta(g)) === null, "przeciągnięcie otworzyło kartę");
    await g.mouse.wheel(0, -400);
    await g.waitForTimeout(200);
    zalozenie(ten(await kolor(g, 565, 380), KOLORY.studnia), "po przesunięciu i przybliżeniu strefa nie leży na obrazku");
    zalozenie((await klik(g, 565, 395)) === "Studnia", "po przybliżeniu kliknięcie nie trafia");
    await zamknijKarte(g);
    await g.click("#przycisk-calosc");
    await g.setViewportSize({ width: 900, height: 700 });
    await g.waitForTimeout(250);
    zalozenie((await klik(g, 565, 395)) === "Studnia", "po zmianie rozmiaru okna kliknięcie nie trafia");
    zalozenie((await g.$$(`${na("proba-studnia")} .el-obrys`)).length === 1, "podwójne obrysy po zmianie rozmiaru");
    zalozenie(!(await g.getAttribute(PROBA, "viewBox")).includes("NaN"), "viewBox z NaN");
    await zamknijKarte(g);
    await g.setViewportSize({ width: 1280, height: 800 });
    await g.waitForTimeout(250);
  });

  await krok("[mapa z obrazkiem] notatka edytora → kropka u gracza na żywo; karta prowadzi do mapy szczegółowej i z powrotem", async () => {
    const e = await otworz(c, "test-edytor", "haslo-edytora", bledy);
    await gotowa(e);
    zalozenie((await klik(e, 565, 395)) === "Studnia", "edytor nie otworzył karty");
    await e.click("#panel button:has-text('DODAJ NOTATKĘ')");
    await e.fill("dialog input >> nth=0", "Woda smakuje żelazem");
    await e.fill("dialog textarea", "Trzeba zapytać karczmarza.");
    await e.fill("dialog input[list]", "Mira");
    await e.click("dialog button[type=submit]");
    await g.waitForSelector(`${na("proba-studnia")}.el-ma-notatki`, { timeout: 4000 });
    zalozenie(await g.$eval(`${na("proba-studnia")} .el-kropka`, (k) => getComputedStyle(k).display !== "none"), "kropka notatek niewidoczna");
    zalozenie((await klik(g, 565, 395)) === "Studnia" && (await g.textContent("#panel")).includes("Woda smakuje żelazem"), "gracz nie widzi notatki");
    await e.close();
    await klik(g, 255, 320);
    await g.click("#panel button:has-text('OTWÓRZ MAPĘ: WEKTOR')");
    await gotowa(g, "wektor");
    zalozenie(!(await g.$eval(".obszar-map", (o) => o.classList.contains("z-obrazem"))), "mapa wektorowa oznaczona jak mapa z obrazkiem");
    await g.click("#zakladki .zakladka:has-text('PRÓBA')");
    await gotowa(g);
    zalozenie(await g.$eval(".obszar-map", (o) => o.classList.contains("z-obrazem")), "po powrocie mapa z obrazkiem bez oznaczenia");
  });

  await krok("[mapa z obrazkiem] zmiana koloru mapy zmienia tylko interfejs — obrazek co do piksela taki sam", async () => {
    a = await otworz(c, "test-admin", "haslo-admina", bledy, "#admin");
    await a.waitForSelector("#widok-admin .admin-mapa");
    zalozenie((await a.textContent("#widok-admin")).includes("sam obrazek ma zawsze swoje kolory"), "brak wyjaśnienia przy kolorach");
    await zamknijKarte(g);
    await g.mouse.move(5, 5);
    // Fragment mapy bez przycisków i ramek, ale z narożnikami karczmy, studni i lasu.
    const [x1, y1] = await naEkranie(g, 205, 285);
    const [x2, y2] = await naEkranie(g, 1000, 640);
    const clip = { x: Math.round(x1), y: Math.round(y1), width: Math.round(x2 - x1), height: Math.round(y2 - y1) };
    const zrzuty = [];
    for (const motyw of ["zielony", "bursztynowy", "czerwony", "oryginalny"]) {
      await a.selectOption('#widok-admin select[aria-label="Kolor mapy Próba"]', motyw);
      await g.waitForFunction((m) => document.body.classList.contains(`motyw-${m}`), motyw, { timeout: 4000 });
      await g.waitForTimeout(400);
      zrzuty.push((await g.screenshot({ clip, animations: "disabled" })).toString("base64"));
      if (motyw === "czerwony") await g.screenshot({ path: path.join(WYNIKI, "17_gracz_obrazek_interfejs_czerwony.png") });
    }
    zalozenie(new Set(zrzuty).size === 1, "obszar mapy różni się między kolorami");
  });

  await krok("[mapa z obrazkiem] odkrywanie: ANULUJ, potem ODKRYJ; wieża z przezroczystego PNG pojawia się i znika na żywo", async () => {
    await a.click("#zakladki .zakladka:has-text('PRÓBA')");
    await gotowa(a);
    await indeks(a);
    await ustaw(a, "Widoczne dla graczy: Wieża");
    await a.waitForSelector("dialog[open] .okno-tresc:has-text('Wieża')");
    await a.click("dialog[open] button:has-text('ANULUJ')");
    await g.waitForTimeout(300);
    zalozenie(ten(await kolor(g, 1020, 200), KOLORY.tlo), "ANULUJ odkrył wieżę");
    await ustaw(a, "Widoczne dla graczy: Wieża");
    await a.click("dialog[open] button:has-text('ODKRYJ')");
    await g.waitForSelector(".komunikat:has-text('Nowe odkrycie na mapie „Próba”: Wieża')", { timeout: 4000 });
    zalozenie(await g.$eval(na("proba-wieza"), (x) => x.classList.contains("el-odkryte")), "odkryta wieża nie jest podświetlona");
    zalozenie((await g.$eval(`${na("proba-wieza")} .el-obrys`, (o) => getComputedStyle(o).opacity)) === "1", "obrys odkrytej wieży nie świeci");
    zalozenie(await g.$eval(`${na("proba-wieza")} .el-dekor.el-narozniki`, (o) => getComputedStyle(o).display !== "none"), "oznaczenia odkrytego miejsca bez ◈ niewidoczne");
    await g.waitForFunction((s) => !document.querySelector(s).classList.contains("el-odkryte"), na("proba-wieza"), { timeout: 9000 });
    zalozenie(ten(await kolor(g, 1020, 200), KOLORY.wieza), `kolor odkrytej wieży: ${await kolor(g, 1020, 200)}`);
    zalozenie(await g.$eval(`${na("proba-wieza")} .el-dekor.el-narozniki`, (o) => getComputedStyle(o).display === "none"), "obrys nieklikalnego miejsca został na mapie");
    zalozenie((await klik(g, 1020, 200)) === null, "wieża bez ◈ jest klikalna");
    await ustaw(a, "Klikalne dla graczy: Wieża");
    await g.waitForSelector(`${na("proba-wieza")}.el-dostepny`, { timeout: 4000 });
    zalozenie((await klik(g, 1020, 200)) === "Wieża", "wieża z ◈ nie otwiera karty");
    zalozenie((await klik(g, 970, 130)) === null, "przezroczysty róg obrazka przejął kliknięcie");
    await zamknijKarte(g);
    await ustaw(a, "Widoczne dla graczy: Wieża");
    await g.waitForFunction((s) => document.querySelector(s).classList.contains("el-niewidoczny"), na("proba-wieza"), { timeout: 4000 });
    zalozenie(ten(await kolor(g, 1020, 200), KOLORY.tlo), "zasłonięta wieża dalej widoczna");
  });

  await krok("[mapa z obrazkiem] odkryte miejsce będące samą strefą: od razu klikalne, obrys świeci; ◈ wyłączone — znów zwykłe tło", async () => {
    await ustaw(a, "Widoczne dla graczy: Kuźnia");
    await a.click("dialog[open] button:has-text('ODKRYJ')");
    await g.waitForSelector(`${na("proba-kuznia")}.el-odkryte.el-dostepny`, { timeout: 4000 });
    zalozenie((await g.$eval(`${na("proba-kuznia")} .el-obrys`, (o) => getComputedStyle(o).opacity)) === "1", "obrys kuźni nie świeci");
    await g.screenshot({ path: path.join(WYNIKI, "17_gracz_odkrycie_strefy.png") });
    zalozenie((await klik(g, 750, 120)) === "Kuźnia", "strefa w przesuniętej i powiększonej warstwie nie działa");
    // Wybór z indeksu przy dużym przybliżeniu w innym rogu mapy — kuźnia musi trafić na ekran.
    await zamknijKarte(g);
    await g.mouse.move(...(await naEkranie(g, 150, 700)));
    for (let i = 0; i < 6; i++) await g.mouse.wheel(0, -300);
    await g.waitForTimeout(200);
    await indeks(g);
    await g.click("#indeks .indeks-pozycja:has-text('Kuźnia')");
    await g.waitForSelector("#panel:not([hidden]) .panel-nazwa:has-text('Kuźnia')");
    await g.waitForTimeout(300);
    const [x, y] = await naEkranie(g, 760, 110);
    const r = await g.$eval(".plansza:not([hidden])", (p) => p.getBoundingClientRect().toJSON());
    zalozenie(x > r.left && x < r.right && y > r.top && y < r.bottom, `kuźnia poza ekranem: ${x}, ${y}`);
    await g.click("#przycisk-calosc");
    // Szałas (na lesie) nieklikalny → kliknięcie trafia w las pod nim.
    await ustaw(a, "Klikalne dla graczy: Szałas");
    await g.waitForFunction((s) => !document.querySelector(s).classList.contains("el-dostepny"), na("proba-szalas"), { timeout: 4000 });
    zalozenie((await klik(g, 920, 590)) === "Las", "nieklikalny szałas zasłania las");
    zalozenie((await g.getAttribute(na("proba-szalas"), "tabindex")) === null, "do nieklikalnego miejsca można dojść klawiszem Tab");
    await zamknijKarte(g);
  });

  await krok("[mapa z obrazkiem] admin zasłania miejsce, gdy obrazek gracza jeszcze się wczytuje — nie mignie ani na klatkę", async () => {
    const w = await nowaStrona(c, bledy);
    await w.goto(`${ADRES}/index.html`);
    await zaloguj(w, "test-gracz", "haslo-gracza");
    await w.addInitScript(() => {
      window.__mignelo = 0;
      const sprawdz = () => {
        const x = document.querySelector('.plansza svg [data-element="proba-studnia"] [data-strefa]');
        if (x && getComputedStyle(x).visibility !== "hidden") window.__mignelo++;
        requestAnimationFrame(sprawdz);
      };
      sprawdz();
    });
    let pusc;
    const czekaj = new Promise((ok) => (pusc = ok));
    await w.route(/mapa_proba\.svg/, async (r) => {
      await czekaj;
      await r.continue();
    });
    await w.goto(`${ADRES}/kampania.html?k=obrazkowa#proba`);
    await w.waitForSelector(".plansza .ladowanie");
    await ustaw(a, "Widoczne dla graczy: Studnia");
    await w.waitForFunction(() => /"proba-studnia":false/.test(localStorage.getItem("falszywa-baza")));
    await w.waitForTimeout(200);
    pusc();
    await gotowa(w);
    zalozenie((await w.evaluate(() => window.__mignelo)) === 0, "zasłonięte miejsce mignęło");
    zalozenie(await w.$eval(na("proba-studnia"), (x) => x.classList.contains("el-niewidoczny")), "studnia nie jest zasłonięta");
    await w.close();
    await ustaw(a, "Widoczne dla graczy: Studnia");
    await a.click("dialog[open] button:has-text('ODKRYJ')");
  });

  await krok("[mapa z obrazkiem] admin ukrywa zakładkę w trakcie wczytywania → mapa nie pojawia się po czasie", async () => {
    const w = await nowaStrona(c, bledy);
    await w.goto(`${ADRES}/index.html`);
    await zaloguj(w, "test-gracz", "haslo-gracza");
    let pusc;
    const czekaj = new Promise((ok) => (pusc = ok));
    await w.route(/mapa_proba\.svg/, async (r) => {
      await czekaj;
      await r.continue();
    });
    await w.goto(`${ADRES}/kampania.html?k=obrazkowa#proba`);
    await w.waitForSelector(".plansza .ladowanie");
    await a.click('#zakladki input[aria-label="Widoczna dla graczy: Próba"]');
    await w.waitForFunction(() => ![...document.querySelectorAll("#zakladki .zakladka")].some((z) => z.textContent.includes("PRÓBA")), null, { timeout: 4000 });
    pusc();
    await w.waitForTimeout(700);
    zalozenie(!(await w.isVisible('.plansza[data-mapa="proba"]')), "ukryta mapa pojawiła się po wczytaniu");
    await w.close();
    await a.click('#zakladki input[aria-label="Widoczna dla graczy: Próba"]');
  });

  await krok("[mapa z obrazkiem] uszkodzony obrazek → komunikat i brak stref; po naprawie pliku wystarczy wrócić na zakładkę", async () => {
    const w = await nowaStrona(c, []);
    await w.goto(`${ADRES}/index.html`);
    await zaloguj(w, "test-gracz", "haslo-gracza");
    let psuj = true;
    await w.route(/mapa_proba\.svg/, async (r) => {
      const o = await r.fetch();
      const t = await o.text();
      await r.fulfill({ response: o, body: psuj ? t.replace(/base64,[^"]*/, "base64,TmllIG9icmF6ZWs=") : t });
    });
    await w.goto(`${ADRES}/kampania.html?k=obrazkowa#proba`);
    await w.waitForSelector(".plansza .formularz-blad");
    zalozenie((await w.textContent(".plansza .formularz-blad")).includes("nie da się odczytać obrazu"), "zły komunikat");
    zalozenie(!(await w.$(PROBA)), "mimo błędu mapa jest na stronie");
    psuj = false;
    await w.click("#zakladki .zakladka:has-text('WEKTOR')");
    await gotowa(w, "wektor");
    await w.click("#zakladki .zakladka:has-text('PRÓBA')");
    await gotowa(w);
    zalozenie((await w.$$('.plansza[data-mapa="proba"]')).length === 1 && !(await w.$(".plansza .formularz-blad")), "po ponowieniu został stary komunikat");
    await w.close();
  });

  await krok("[mapa z obrazkiem] podmieniona mapa z obcym adresem obrazka → błąd i ani jednego żądania do obcej strony", async () => {
    for (const obcy of ["https://obcy.example/x.png", "//obcy.example/x.png", "data:image/svg+xml;base64,PHN2Zy8+"]) {
      const w = await nowaStrona(c, []);
      const zadania = [];
      w.on("request", (r) => zadania.push(r.url()));
      await w.goto(`${ADRES}/index.html`);
      await zaloguj(w, "test-gracz", "haslo-gracza");
      await w.route(/mapa_proba\.svg/, async (r) => {
        const o = await r.fetch();
        await r.fulfill({ response: o, body: (await o.text()).replace(/href="data:[^"]*"/, `href="${obcy}"`) });
      });
      await w.goto(`${ADRES}/kampania.html?k=obrazkowa#proba`);
      await w.waitForSelector(".plansza .formularz-blad");
      zalozenie(!(await w.$(PROBA)), `${obcy}: mapa się otworzyła`);
      zalozenie(!zadania.some((u) => u.includes("obcy.example")), `${obcy}: przeglądarka wysłała żądanie`);
      await w.close();
    }
  });
  await krok("[mapa z obrazkiem] bez błędów JavaScript na stronach", async () => {
    zalozenie(bledy.filter((b) => !b.includes("favicon")).length === 0, [...new Set(bledy)].join(" | "));
  });
  await c.close();

  // ---- prawdziwa mapa przykładowa: „Wioska” z kampanii Wzór
  await krok("[Wioska] jezioro, pole i chaty klikalne osobno; legowisko zasłonięte; obrazek taki, jak wrzucił go użytkownik", async () => {
    const bw = [];
    const cw = await nowyKontekst(przegladarka);
    const w = await nowaStrona(cw, bw);
    await w.goto(`${ADRES}/index.html`);
    await zaloguj(w, "test-gracz", "haslo-gracza");
    await w.goto(`${ADRES}/kampania.html?k=wzor#wioska`);
    await gotowa(w, "wioska");
    await w.screenshot({ path: path.join(WYNIKI, "17_gracz_wioska.png") });
    const klikW = async (x, y) => {
      await zamknijKarte(w);
      await w.mouse.click(...(await naEkranie(w, x, y, "wioska")));
      await w.waitForTimeout(120);
      return karta(w);
    };
    for (const [x, y, nazwa] of [
      [960, 280, "Jezioro"], [600, 530, "Pole przy trakcie"], [700, 570, "Pole przy trakcie"], [704, 251, "Chata pod lasem"],
      [746, 229, "Chata przy ścieżce"], [769, 266, "Chata przy trakcie"], [744, 361, "Dom z szarym dachem"], [815, 361, "Chata nad jeziorem"],
      [779, 395, "Chata przy rozstaju"], [732, 450, "Samotna chata"], [1137, 308, null], [1200, 385, null], [560, 230, null]
    ]) {
      const jest = await klikW(x, y);
      zalozenie(jest === nazwa, `(${x}, ${y}): „${jest}” zamiast „${nazwa}”`);
    }
    zalozenie(await w.$eval(na("wioska-legowisko-wilkow"), (x) => x.classList.contains("el-niewidoczny")), "legowisko nie jest zasłonięte");
    const wymiary = await w.evaluate(async () => {
      const o = new Image();
      o.src = document.querySelector('svg[data-mapa="wioska"] image').getAttribute("href");
      await o.decode();
      return `${o.naturalWidth}×${o.naturalHeight}`;
    });
    zalozenie(wymiary === "6198×2706", `obrazek na mapie ma ${wymiary} px`);
    zalozenie(bw.length === 0, bw.join(" | "));
    await cw.close();
  });

  for (const [nazwa, urzadzenie] of [["iPhone 13", "iPhone 13"], ["Pixel 7", "Pixel 7"], ["iPad Mini", "iPad Mini"]]) {
    await krok(`${nazwa}: mapa z obrazkiem — stuknięcia w małe strefy, szczypanie, bez przewijania w bok`, async () => {
      const bt = [];
      const { defaultBrowserType, ...ustawienia } = devices[urzadzenie];
      const ct = await kontekst(ustawienia);
      const t = await otworz(ct, "test-gracz", "haslo-gracza", bt);
      await gotowa(t);
      await bezPrzewijaniaWBok(t);
      await t.click("#przycisk-calosc");
      await t.waitForTimeout(200);
      const stuknij = async (x, y, mapa = "proba") => {
        await zamknijKarte(t);
        await t.touchscreen.tap(...(await naEkranie(t, x, y, mapa)));
        await t.waitForTimeout(150);
        return karta(t);
      };
      // Na telefonie mapa zaczyna się od przybliżenia — oddalamy, żeby było widać całą.
      for (let i = 0; i < 6; i++) await t.click("#przycisk-oddal");
      await t.waitForTimeout(200);
      zalozenie((await stuknij(400, 600)) === "Kapliczka", "nie da się stuknąć w małą strefę, gdy widać całą mapę");
      zalozenie((await stuknij(565, 395)) === "Studnia", "stuknięcie w studnię");
      await zamknijKarte(t);
      const [x, y] = await naEkranie(t, 565, 395);
      const cdp = await ct.newCDPSession(t);
      const dotyk = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      const szer = async () => Number((await t.getAttribute(PROBA, "viewBox")).split(" ")[2]);
      const przed = await szer();
      await dotyk("touchStart", [{ x: x - 25, y, id: 1 }, { x: x + 25, y, id: 2 }]);
      for (let i = 1; i <= 8; i++) {
        await dotyk("touchMove", [{ x: x - 25 - i * 8, y, id: 1 }, { x: x + 25 + i * 8, y, id: 2 }]);
        await t.waitForTimeout(20);
      }
      await dotyk("touchEnd", []);
      await t.waitForTimeout(200);
      zalozenie((await szer()) < przed, "szczypanie nie przybliżyło mapy");
      zalozenie((await karta(t)) === null, "szczypanie otworzyło kartę");
      zalozenie(ten(await kolor(t, 565, 380), KOLORY.studnia), "po szczypaniu strefa nie leży na obrazku");
      // Wioska: prawdziwy obrazek na tym samym urządzeniu.
      await t.goto(`${ADRES}/kampania.html?k=wzor#wioska`);
      await gotowa(t, "wioska");
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `17_${nazwa.replace(/\W/g, "_")}_wioska.png`) });
      zalozenie((await stuknij(769, 266, "wioska")) === "Chata przy trakcie", "stuknięcie w chatę");
      zalozenie(bt.length === 0, bt.join(" | "));
      await ct.close();
    });
  }
};
