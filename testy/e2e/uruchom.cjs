// Testy całej aplikacji w prawdziwej przeglądarce (Chromium przez Playwright),
// z UDAWANYM Firebase (testy/e2e/falszywy-firebase) — prawdziwa baza nie jest używana.
//
// Uruchomienie (z katalogu głównego repozytorium):
//   node testy/e2e/uruchom.cjs
// Szybciej — dwie części naraz, w osobnych oknach: --czesc=glowna i --czesc=obrazki.
// Wymaga pakietu „playwright” z przeglądarką Chromium (npm i -D playwright && npx playwright install chromium).
// Zrzuty ekranu trafiają do testy/e2e/wyniki/ (folder nie jest wersjonowany).
// Zmienna CZCIONKI=1 pozwala pobrać czcionki z Google Fonts (ładniejsze zrzuty).

const { chromium, devices } = require("playwright");
const fs = require("fs");
const path = require("path");
const { uruchomSerwer } = require("./serwer.cjs");
const testyMapZObrazkiem = require("./mapy_z_obrazkiem.cjs");

const KORZEN = path.join(__dirname, "..", "..");
const FALSZYWY = path.join(__dirname, "falszywy-firebase");
const WYNIKI = path.join(__dirname, "wyniki");
fs.mkdirSync(WYNIKI, { recursive: true });
// Bez opcji — wszystkie kroki. --czesc=glowna: wszystko oprócz map z obrazkiem, --czesc=obrazki:
// tylko mapy z obrazkiem. Obie części można uruchomić równocześnie (szybciej).
const CZESC = (process.argv.find((a) => a.startsWith("--czesc=")) || "").slice(8);
if (!["", "glowna", "obrazki"].includes(CZESC)) {
  console.error("Nieznana część testu — użyj --czesc=glowna albo --czesc=obrazki.");
  process.exit(2);
}

// Konta TESTOWE — wymyślone na potrzeby testów, nie mają nic wspólnego z prawdziwymi.
// Profile wynikają WYŁĄCZNIE z pola „rola” w admins: Admin („admin”), Edytor („edytor” —
// pisze notatki), Gracz (bez wpisu — tylko czyta). Nazwy DisplayName są celowo mylące
// (konto do przeglądania nazywa się „Skryba”, edytor — „Kronikarz”), żeby sprawdzić,
// że nazwa konta nie wpływa na uprawnienia.
const KONTA = {
  "secrets/Player1": { PlayerName: "test-admin", PlayerPassword: "haslo-admina", DisplayName: "Admin" },
  "secrets/Player2": { PlayerName: "test-edytor", PlayerPassword: "haslo-edytora", DisplayName: "Kronikarz" },
  "secrets/Player3": { PlayerName: "test-gracz", PlayerPassword: "haslo-gracza", DisplayName: "Skryba" },
  "admins/Player1": { rola: "admin" },
  "admins/Player2": { rola: "edytor" }
};
const NOTATKI_STARTOWE = {
  // notatka o miejscu, którego nie ma w manifeście
  "kampanie/iliac/notatki/sierota": { elementId: "miejsce-usuniete", tytul: "Stara notatka", tresc: "o zniknietym miejscu", kategoria: "miejsce", podpis: "Ala", kontoId: "Player2" },
  // notatka o miejscu, które jest domyślnie niedostępne dla graczy
  "kampanie/iliac/notatki/ukryta": { elementId: "brassyl", tytul: "Notatka z ukrytego miejsca", tresc: "tekst", kategoria: "miejsce", podpis: "Ola", kontoId: "Player2" }
};
// Rejestr kampanii w teście: prawdziwy + druga, domyślnie ukryta kampania próbna.
const REJESTR = JSON.parse(fs.readFileSync(path.join(KORZEN, "kampanie.json"), "utf8"));
REJESTR.kampanie.push({ id: "proba", nazwa: "Kampania próbna", folder: "kampanie/Iliac" });
// Manifest kampanii Iliac w teście: prawdziwy, ale z zakładką „Miasto Iliac” ukrytą na start
// (w prawdziwym manifeście wszystkie zakładki są widoczne) — test sprawdza na niej ukrywanie
// i odsłanianie zakładek.
const MANIFEST_ILIAC = JSON.parse(fs.readFileSync(path.join(KORZEN, "kampanie", "Iliac", "kampania.json"), "utf8"));
MANIFEST_ILIAC.mapy.find((m) => m.id === "miasto").widocznaDomyslnie = false;
const POLE_ILIAC = '#kampanie input[aria-label="Kampania Kopiec Iliac widoczna dla graczy"]';
const POLE_PROBNEJ = '#kampanie input[aria-label="Kampania Kampania próbna widoczna dla graczy"]';

const wyniki = [];
async function krok(nazwa, funkcja) {
  try {
    await funkcja();
    wyniki.push({ nazwa, ok: true });
    console.log(`  OK    ${nazwa}`);
  } catch (e) {
    wyniki.push({ nazwa, ok: false, blad: e.message });
    console.log(`  BŁĄD  ${nazwa}\n        ${String(e.message).split("\n")[0]}`);
  }
}
function zalozenie(warunek, opis) {
  if (!warunek) throw new Error(opis);
}

async function nowyKontekst(przegladarka, opcje = {}) {
  const ctx = await przegladarka.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true, ...opcje });
  await ctx.route("https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js", (r) =>
    r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(FALSZYWY, "firebase-app.js"), "utf8") })
  );
  await ctx.route("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js", (r) =>
    r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(FALSZYWY, "firebase-firestore.js"), "utf8") })
  );
  await ctx.route("https://www.gstatic.com/firebasejs/13.2.0/firebase-app-check.js", (r) =>
    r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(FALSZYWY, "firebase-app-check.js"), "utf8") })
  );
  await ctx.route(/\/kampanie\.json(\?.*)?$/, (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify(REJESTR) }));
  await ctx.route(/\/kampanie\/Iliac\/kampania\.json(\?.*)?$/, (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify(MANIFEST_ILIAC) }));
  // Nic nie może wyjść do prawdziwych usług Google (reCAPTCHA, App Check, Firestore).
  await ctx.route(/(google\.com\/recaptcha|firebaseappcheck\.googleapis\.com|firestore\.googleapis\.com)/, (r) => r.abort());
  if (!process.env.CZCIONKI) {
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  }
  const baza = { ...KONTA, ...NOTATKI_STARTOWE };
  await ctx.addInitScript((dane) => {
    if (!localStorage.getItem("falszywa-baza")) localStorage.setItem("falszywa-baza", JSON.stringify(dane));
  }, baza);
  return ctx;
}

async function nowaStrona(ctx, bledy) {
  const strona = await ctx.newPage();
  strona.on("pageerror", (e) => bledy.push(`pageerror: ${e.message}`));
  strona.on("console", (m) => {
    if (m.type() === "error") bledy.push(`console: ${m.text()}`);
  });
  return strona;
}

// Logowanie na stronie startowej (bez logowania aplikacja niczego nie pokazuje).
// Domyślnie BEZ „Zapamiętaj mnie” — sesja tylko w tej karcie, więc testy mogą mieć w
// jednej przeglądarce karty zalogowane na różne konta (zapamiętane logowanie jest wspólne
// dla wszystkich kart; sprawdzają je osobne kroki „[zapamiętane logowanie]”).
async function zaloguj(strona, login, haslo, { zapamietaj = false } = {}) {
  await strona.waitForSelector("#sekcja-logowania:not([hidden]) input[name=login]");
  await strona.fill("input[name=login]", login);
  await strona.fill("input[name=haslo]", haslo);
  if (zapamietaj) await strona.check("input[name=zapamietaj]");
  else await strona.uncheck("input[name=zapamietaj]");
  await strona.click("button[type=submit]");
  await strona.waitForSelector("#sekcja-kampanii:not([hidden])");
}

/** Sesja z obu pamięci przeglądarki: karty (sessionStorage) i urządzenia (localStorage). */
function sesjeWPamieci(strona) {
  return strona.evaluate(() => ({ karta: sessionStorage.getItem("notatkirpg.sesja"), urzadzenie: localStorage.getItem("notatkirpg.sesja") }));
}

/** Czeka, aż warunek na stronie będzie spełniony — także gdy strona w międzyczasie przeładuje się sama. */
async function czekajNa(strona, warunek, opis, ms = 8000) {
  const koniec = Date.now() + ms;
  let ostatniBlad = null;
  while (Date.now() < koniec) {
    try {
      if (await strona.evaluate(warunek)) return;
    } catch (e) {
      ostatniBlad = e; // strona właśnie się przeładowuje
    }
    await strona.waitForTimeout(150);
  }
  throw new Error(`nie doczekano się: ${opis}${ostatniBlad ? ` (${String(ostatniBlad.message).split("\n")[0]})` : ""}`);
}

/** Czy strona startowa pokazuje listę kampanii (zalogowany), czy formularz logowania. */
async function czyZalogowany(strona) {
  await strona.waitForSelector("#sekcja-kampanii:not([hidden]), #sekcja-logowania:not([hidden]) input[name=login]");
  return !(await strona.$eval("#sekcja-kampanii", (x) => x.hidden));
}

async function wyloguj(strona) {
  await strona.click("#konto button:has-text('WYLOGUJ')");
  await strona.waitForSelector("#sekcja-logowania:not([hidden]) input[name=login]");
}

async function bezPrzewijaniaWBok(strona) {
  const { szer, okno } = await strona.evaluate(() => ({ szer: document.documentElement.scrollWidth, okno: window.innerWidth }));
  zalozenie(szer <= okno, `strona przewija się w bok (${szer}px > ${okno}px)`);
}

(async () => {
  const serwer = await uruchomSerwer(KORZEN);
  const ADRES = `http://127.0.0.1:${serwer.address().port}`;
  const przegladarka = await chromium.launch();
  const bledy = [];
  const mapyZObrazkiem = () =>
    testyMapZObrazkiem({ krok, zalozenie, nowyKontekst, nowaStrona, zaloguj, bezPrzewijaniaWBok, przegladarka, devices, ADRES, WYNIKI, REJESTR });
  const zakoncz = async () => {
    await przegladarka.close();
    serwer.close();
    const nieudane = wyniki.filter((w) => !w.ok);
    const bledyStrony = bledy.filter((b) => !b.includes("favicon"));
    console.log(`\nWynik: ${wyniki.length - nieudane.length}/${wyniki.length} kroków OK.`);
    if (bledyStrony.length) {
      console.log("Błędy JavaScript na stronach:");
      for (const b of [...new Set(bledyStrony)]) console.log(`  - ${b}`);
    }
    process.exit(nieudane.length || bledyStrony.length ? 1 : 0);
  };
  if (CZESC === "obrazki") {
    await mapyZObrazkiem();
    await zakoncz();
  }

  // ===================================================================== komputer
  console.log("\n[komputer 1280×800]");
  const ctx = await nowyKontekst(przegladarka);
  const s = await nowaStrona(ctx, bledy);

  await krok("bez logowania: strona startowa pokazuje tylko logowanie — bez nazw kampanii", async () => {
    await s.goto(`${ADRES}/index.html`);
    await s.waitForSelector("#sekcja-logowania input[name=login]");
    zalozenie(await s.$eval("#sekcja-kampanii", (x) => x.hidden), "lista kampanii widoczna bez logowania");
    const tekst = await s.textContent("body");
    zalozenie(!/iliac|próbna|wzór/i.test(tekst), "nazwa kampanii widoczna bez logowania");
    zalozenie(!/reCAPTCHA/i.test(tekst), "w stopce nadal jest napis o reCAPTCHA");
    zalozenie(await s.$eval("input[name=zapamietaj]", (x) => x.checked), "„Zapamiętaj mnie na tym urządzeniu” nie jest domyślnie zaznaczone");
    zalozenie(tekst.includes("cudzym lub wspólnym komputerze"), "brak podpowiedzi przy „Zapamiętaj mnie”");
    const pola = await s.$$eval("#sekcja-logowania input", (p) => p.map((x) => `${x.name}:${x.getAttribute("autocomplete") || ""}`));
    zalozenie(pola.includes("login:username") && pola.includes("haslo:current-password"), `pola formularza bez oznaczeń dla menedżera haseł: ${pola}`);
    await s.screenshot({ path: path.join(WYNIKI, "01_start.png") });
  });

  await krok("instalacja: przeglądarka uznaje stronę za możliwą do zainstalowania jako „Notatki RPG”", async () => {
    // Pełne Chromium ze zwykłym (nie prywatnym) profilem: uproszczona przeglądarka testowa nie
    // sprawdza instalacji i zawsze odpowiada „bez przeszkód”.
    const zwykla = await chromium.launchPersistentContext("", { channel: "chromium" });
    try {
      await zwykla.route((u) => !u.href.startsWith(ADRES), (r) => r.abort());
      const przeszkody = async () => {
        const strona = await zwykla.newPage();
        await strona.goto(`${ADRES}/index.html`);
        const cdp = await zwykla.newCDPSession(strona);
        const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
        const { data } = await cdp.send("Page.getAppManifest");
        await strona.close();
        return { bledy: installabilityErrors.map((x) => x.errorId).join(), nazwa: data ? JSON.parse(data).name : "" };
      };
      const wynik = await przeszkody();
      zalozenie(wynik.bledy === "", `strony nie da się zainstalować: ${wynik.bledy}`);
      zalozenie(wynik.nazwa === "Notatki RPG", `zła nazwa aplikacji: ${wynik.nazwa}`);
      // Próba kontrolna: bez manifestu przeglądarka musi zgłosić przeszkodę.
      await zwykla.route(/\/index\.html$/, async (r) => {
        const odp = await r.fetch();
        await r.fulfill({ response: odp, body: (await odp.text()).replace(/<link rel="manifest"[^>]*>/, "") });
      });
      zalozenie((await przeszkody()).bledy === "no-manifest", "przeglądarka testowa nie sprawdza możliwości instalacji");
    } finally {
      await zwykla.close();
    }
  });

  await krok("bez logowania: strona kampanii przekierowuje do logowania (bez nazwy i map)", async () => {
    await s.goto(`${ADRES}/kampania.html?k=iliac#okolice`);
    await s.waitForURL(/index\.html\?k=iliac#okolice$/);
    await s.waitForSelector("#sekcja-logowania input[name=login]");
    zalozenie((await s.$$(".plansza")).length === 0, "mapa wczytana bez logowania");
    zalozenie(!/iliac/i.test(await s.textContent("body")), "nazwa kampanii widoczna bez logowania");
  });

  await krok("logowanie: złe hasło → ogólny komunikat", async () => {
    await s.fill("input[name=login]", "test-gracz");
    await s.fill("input[name=haslo]", "zle-haslo");
    await s.click("button[type=submit]");
    await s.waitForSelector(".formularz-blad:not([hidden])");
    const t = await s.textContent(".formularz-blad");
    zalozenie(t.includes("Nieprawidłowy login lub hasło"), `zły komunikat: ${t}`);
  });

  await krok("logowanie: nieznany login → ten sam komunikat", async () => {
    await s.fill("input[name=login]", "ktos-obcy");
    await s.fill("input[name=haslo]", "cokolwiek");
    await s.click("button[type=submit]");
    await s.waitForTimeout(200);
    const t = await s.textContent(".formularz-blad");
    zalozenie(t.includes("Nieprawidłowy login lub hasło"), `zły komunikat: ${t}`);
  });

  // ---- gracz (tylko czyta)
  await krok("gracz: po zalogowaniu wraca do kampanii z odnośnika; u góry login, u dołu DisplayName", async () => {
    await s.fill("input[name=login]", "test-gracz");
    await s.fill("input[name=haslo]", "haslo-gracza");
    await s.click("button[type=submit]");
    await s.waitForURL(/kampania\.html\?k=iliac#okolice$/);
    await s.waitForSelector(".plansza svg .el");
    const konto = await s.textContent("#konto");
    zalozenie(konto.includes("KONTO: test-gracz"), `konto u góry: ${konto}`);
    await s.waitForSelector("#status .status-konto");
    const dol = await s.textContent("#status .status-konto");
    // Konto do przeglądania ma w teście DisplayName „Skryba” — nazwa nie daje edycji.
    zalozenie(dol === "KONTO: Skryba", `konto u dołu: ${dol}`);
    zalozenie(!/reCAPTCHA/i.test(await s.textContent("#status")), "w stopce nadal jest napis o reCAPTCHA");
    // Domyślnie „Zapamiętaj mnie” — sesja na urządzeniu, nigdy z hasłem.
    const { karta, urzadzenie } = await sesjeWPamieci(s);
    zalozenie(karta === null && urzadzenie !== null, `sesja nie jest zapamiętana na urządzeniu: ${JSON.stringify({ karta, urzadzenie })}`);
    zalozenie(!/haslo/i.test(urzadzenie), "hasło zapisane w sesji!");
  });

  await krok("gracz: lista kampanii — tylko udostępnione (bez ukrytej kampanii próbnej), Wzór pierwszy, bez opisu", async () => {
    await s.goto(`${ADRES}/index.html`);
    await s.waitForSelector("#kampanie a.kampania");
    await s.waitForFunction(() => document.querySelectorAll("#kampanie li:not([hidden]) a.kampania").length >= 2);
    const nazwy = await s.$$eval("#kampanie li:not([hidden]) a.kampania", (a) => a.map((x) => x.textContent.trim()));
    // Kolejność listy = kolejność wpisów w kampanie.json („Wzór” jest pierwszy).
    zalozenie(JSON.stringify(nazwy) === JSON.stringify(["▸ WZÓR", "▸ KOPIEC ILIAC"]), `lista kampanii gracza: ${JSON.stringify(nazwy)}`);
    zalozenie(!/próbna/i.test(await s.textContent("#srodek")), "gracz widzi nazwę ukrytej kampanii");
    zalozenie((await s.$$("#kampanie input")).length === 0, "gracz widzi pola widoczności kampanii");
    zalozenie((await s.textContent("#status-konto")) === "KONTO: Skryba", "brak nazwy konta u dołu strony startowej");
    await s.screenshot({ path: path.join(WYNIKI, "02_gracz_lista_kampanii.png") });
  });

  await krok("gracz: ukryta kampania z odnośnika → „KAMPANIA NIEDOSTĘPNA” (bez nazwy)", async () => {
    await s.goto(`${ADRES}/kampania.html?k=proba`);
    await s.waitForSelector("#srodek h2:has-text('KAMPANIA NIEDOSTĘPNA')");
    zalozenie(!/próbna|iliac/i.test(await s.textContent("body")), "na ekranie jest nazwa ukrytej kampanii");
    zalozenie((await s.$$(".plansza")).length === 0, "mapa ukrytej kampanii została wczytana");
  });

  await krok("gracz: Notatki jako pierwsza i domyślna zakładka, potem Okolice; bez Miasta i Admina", async () => {
    await s.goto(`${ADRES}/kampania.html?k=iliac`);
    await s.waitForSelector("#widok-notatki:not([hidden]) .lista-wpisow");
    const zakladki = await s.$$eval("#zakladki .zakladka", (z) => z.map((x) => x.textContent.trim()));
    zalozenie(zakladki[0].includes("NOTATKI"), `pierwsza zakładka: ${zakladki[0]}`);
    zalozenie(zakladki.some((z) => z.includes("OKOLICE")), `brak Okolic: ${zakladki}`);
    zalozenie(!zakladki.some((z) => /MIASTO|ADMIN/.test(z)), `nieoczekiwane zakładki: ${zakladki}`);
    zalozenie((await s.textContent('#zakladki [aria-selected="true"]')).includes("NOTATKI"), "domyślnie nie otwiera się zakładka Notatki");
    zalozenie((await s.$$("#zakladki .zakladka-pole")).length === 0, "gracz widzi przełączniki widoczności zakładek");
    zalozenie(await s.$eval("#widok-notatki button:has-text('NOWA NOTATKA')", (b) => b.hidden), "gracz może dodać notatkę");
    zalozenie((await s.$$("#widok-notatki button:has-text('EDYTUJ'), #widok-notatki button:has-text('USUŃ')")).length === 0, "gracz może zmieniać notatki");
    await s.click("#zakladki .zakladka:has-text('OKOLICE')");
    await s.waitForSelector(".plansza svg .el");
  });

  await krok("gracz: część miejsc klikalna, część jak tło", async () => {
    await s.waitForTimeout(400);
    const stany = await s.$$eval(".plansza svg [data-element]", (g) =>
      Object.fromEntries(g.map((x) => [x.dataset.element, { klik: x.classList.contains("el-dostepny"), tab: x.getAttribute("tabindex"), aria: x.getAttribute("aria-label") }]))
    );
    for (const id of ["kopiec-iliac", "ocean-sciekow", "droga-wybrzeza", "trakt"]) zalozenie(stany[id]?.klik && stany[id].tab === "0", `${id} powinien być klikalny`);
    for (const id of ["brassyl"]) {
      zalozenie(!stany[id].klik && stany[id].tab === null && stany[id].aria === null, `${id} powinien wyglądać jak tło`);
    }
    // Niedostępny element: bez narożników i bez reakcji na wskaźnik.
    const naroznikiUkrytego = await s.$$eval('[data-element="brassyl"] .el-naroznik', (n) => n.filter((x) => x.getBoundingClientRect().width > 0).length);
    const naroznikiDostepnego = await s.$$eval('[data-element="trakt"] .el-naroznik', (n) => n.filter((x) => x.getBoundingClientRect().width > 0).length);
    zalozenie(naroznikiDostepnego > 0, "dostępny element nie ma widocznych narożników");
    zalozenie(naroznikiUkrytego === 0, "niedostępny element ma widoczne narożniki");
    const pe = await s.$eval('[data-element="brassyl"]', (g) => getComputedStyle(g).pointerEvents);
    zalozenie(pe === "none", `niedostępny element reaguje na wskaźnik (${pe})`);
    await s.screenshot({ path: path.join(WYNIKI, "02_gracz_okolice.png") });
  });

  await krok("gracz: indeks pokazuje tylko dostępne miejsca", async () => {
    const nazwy = await s.$$eval("#indeks .indeks-pozycje .indeks-nazwa", (n) => n.map((x) => x.textContent));
    zalozenie(nazwy.length === 11, `oczekiwano 11 miejsc, jest ${nazwy.length}: ${nazwy}`);
    zalozenie(!nazwy.some((n) => /Brassyl/.test(n)), `w indeksie są ukryte miejsca: ${nazwy}`);
    await s.fill("#indeks .indeks-szukaj", "brassyl");
    await s.waitForTimeout(300);
    const poSzukaniu = await s.$$eval("#indeks .indeks-pozycje .indeks-nazwa", (n) => n.length);
    zalozenie(poSzukaniu === 0, "wyszukiwarka gracza znalazła ukryte miejsce");
    await s.fill("#indeks .indeks-szukaj", "trakt");
    await s.waitForTimeout(300);
    const trakt = await s.$$eval("#indeks .indeks-pozycje .indeks-nazwa", (n) => n.map((x) => x.textContent));
    // „Stara stacja przekaźnikowa” — przez opis („…na północ od Traktu”).
    zalozenie(JSON.stringify([...trakt].sort()) === JSON.stringify(["Stara stacja przekaźnikowa", "Trakt"]), `szukanie „trakt”: ${trakt}`);
    await s.fill("#indeks .indeks-szukaj", "");
  });

  await krok("gracz: adres #miasto (ukryta mapa) → pierwsza dostępna zakładka", async () => {
    await s.goto(`${ADRES}/kampania.html?k=iliac#miasto`);
    await s.waitForSelector("#widok-notatki:not([hidden])");
    const aktywna = await s.textContent('#zakladki [aria-selected="true"]');
    zalozenie(aktywna.includes("NOTATKI"), `aktywna zakładka: ${aktywna}`);
    zalozenie((await s.$$('.plansza svg[data-mapa="miasto"]')).length === 0, "ukryta mapa została wczytana");
    await s.goto(`${ADRES}/kampania.html?k=iliac#okolice`);
    await s.waitForSelector('.plansza:not([hidden]) svg[data-mapa="okolice"]');
  });

  await krok("gracz: kliknięcie miejsca otwiera kartę bez „Dodaj notatkę”", async () => {
    await s.waitForTimeout(400);
    await s.click('[data-element="kopiec-iliac"] text >> nth=0');
    await s.waitForSelector("#panel:not([hidden]) .panel-nazwa");
    zalozenie((await s.textContent(".panel-nazwa")) === "Kopiec Iliac", "zła nazwa w karcie");
    zalozenie((await s.$$("#panel button:has-text('DODAJ NOTATKĘ')")).length === 0, "gracz widzi „Dodaj notatkę”");
    zalozenie((await s.textContent("#panel")).includes("Notatki dodaje konto edytora"), "brak informacji, kto dodaje notatki");
    zalozenie(s.url().includes("#okolice/kopiec-iliac"), `adres nie wskazuje miejsca: ${s.url()}`);
  });

  await krok("gracz: notatka o ukrytym miejscu w „bez miejsca na mapie”, bez nazwy miejsca", async () => {
    await s.click("#zakladki .zakladka:has-text('NOTATKI')");
    await s.waitForSelector("#widok-notatki .sekcja-tytul");
    const tekst = await s.textContent("#widok-notatki");
    zalozenie(tekst.includes("NOTATKI BEZ MIEJSCA NA MAPIE"), "brak sekcji „bez miejsca”");
    zalozenie(tekst.includes("Notatka z ukrytego miejsca") && tekst.includes("Stara notatka"), "brak notatek bez miejsca");
    zalozenie(!/Brassyl/i.test(tekst), "nazwa ukrytego miejsca wyciekła do widoku notatek");
  });

  await krok("gracz: kampania Wzór — cztery mapy w kolorach oryginału, interfejs zielony", async () => {
    await s.goto(`${ADRES}/kampania.html?k=wzor`);
    await s.waitForSelector("#widok-notatki:not([hidden]) .lista-wpisow");
    zalozenie((await s.textContent("#tytul")).includes("WZÓR"), `nagłówek kampanii: ${await s.textContent("#tytul")}`);
    const zakladki = await s.$$eval("#zakladki .zakladka", (z) => z.map((x) => x.textContent.trim()));
    zalozenie(
      JSON.stringify(zakladki) === JSON.stringify(["▤ NOTATKI", "◈ KRAINA", "◈ PAŁAC", "◈ POLE BITWY", "◈ WIOSKA"]),
      `zakładki kampanii Wzór: ${JSON.stringify(zakladki)}`
    );
    zalozenie(await s.evaluate(() => document.body.classList.contains("motyw-zielony")), "interfejs (Notatki) nie jest zielony");
    for (const [zakladka, mapa, klikalne, tlo] of [
      ["KRAINA", "kraina", ["wysogrod", "trakt-krolewski", "puszcza-mglista", "palac-krukow"], ["kamieniec", "smocza-jama"]],
      ["PAŁAC", "palac", ["hol-wejsciowy", "biblioteka", "dziedziniec"], ["gabinet", "kaplica", "zejscie-do-piwnic"]],
      ["POLE BITWY", "pole-bitwy", ["czolg", "okopy-obrony", "barykada-drogowa"], ["pole-minowe", "stanowisko-artylerii"]],
      ["WIOSKA", "wioska", ["wioska-jezioro", "wioska-pole", "wioska-szary-dach"], ["wioska-chata-za-jeziorem", "wioska-legowisko-wilkow"]]
    ]) {
      await s.click(`#zakladki .zakladka:has-text('${zakladka}')`);
      await s.waitForSelector(`.plansza:not([hidden]) svg[data-mapa="${mapa}"] .el`);
      await s.waitForFunction(() => document.body.classList.contains("motyw-oryginalny"), null, { timeout: 4000 });
      const stany = await s.$$eval(`svg[data-mapa="${mapa}"] [data-element]`, (g) =>
        Object.fromEntries(g.map((x) => [x.dataset.element, x.classList.contains("el-dostepny")]))
      );
      for (const id of klikalne) zalozenie(stany[id] === true, `${mapa}: ${id} powinien być klikalny`);
      for (const id of tlo) zalozenie(stany[id] === false, `${mapa}: ${id} powinien wyglądać jak tło`);
      zalozenie((await s.$$(`svg[data-mapa="${mapa}"] .tylko-mg`)).length === 0, `${mapa}: na mapie gracza jest materiał MG`);
      await s.waitForTimeout(400);
      await s.screenshot({ path: path.join(WYNIKI, `02c_gracz_wzor_${mapa}.png`) });
    }
  });

  await krok("gracz: INDEKS na mapie — tylko miejsca tej mapy; na Notatkach — wszystkich map; wybór miejsca otwiera jego mapę", async () => {
    const sekcje = () => s.$$eval("#indeks:not([hidden]) .indeks-naglowek", (h) => h.map((x) => x.textContent).filter((t) => t.startsWith("◈")));
    const nazwy = () => s.$$eval("#indeks:not([hidden]) .indeks-nazwa", (n) => n.map((x) => x.textContent));
    for (const [zakladka, naglowek, jest, niema] of [
      ["KRAINA", "◈ KRAINA", "Wysogród", "Czołg „Młot”"],
      ["PAŁAC", "◈ PAŁAC", "Biblioteka", "Wysogród"],
      ["POLE BITWY", "◈ POLE BITWY", "Czołg „Młot”", "Biblioteka"],
      ["WIOSKA", "◈ WIOSKA", "Dom z szarym dachem", "Chata za jeziorem"]
    ]) {
      await s.click(`#zakladki .zakladka:has-text('${zakladka}')`);
      await s.waitForSelector(".plansza:not([hidden]) svg");
      if (await s.$eval("#indeks", (x) => x.hidden)) await s.click("#przycisk-indeks");
      await s.waitForFunction((n) => [...document.querySelectorAll("#indeks .indeks-naglowek")].some((h) => h.textContent === n), naglowek);
      zalozenie(JSON.stringify(await sekcje()) === JSON.stringify([naglowek]), `indeks na zakładce ${zakladka}: ${await sekcje()}`);
      const lista = await nazwy();
      zalozenie(lista.includes(jest) && !lista.includes(niema), `miejsca w indeksie na zakładce ${zakladka}: ${lista}`);
      zalozenie((await s.textContent("#indeks .indeks-info")).includes("na tej mapie"), "brak informacji o zakresie indeksu");
    }
    await s.click("#zakladki .zakladka:has-text('NOTATKI')");
    await s.waitForSelector("#widok-notatki:not([hidden])");
    if (await s.$eval("#indeks", (x) => x.hidden)) await s.click("#widok-notatki button:has-text('INDEKS')");
    await s.waitForSelector("#indeks:not([hidden]) .indeks-pozycja");
    zalozenie(
      JSON.stringify(await sekcje()) === JSON.stringify(["◈ KRAINA", "◈ PAŁAC", "◈ POLE BITWY", "◈ WIOSKA"]),
      `indeks na zakładce Notatki: ${await sekcje()}`
    );
    zalozenie((await s.textContent("#indeks .indeks-info")).includes("na wszystkich mapach"), "brak informacji o zakresie indeksu");
    await s.screenshot({ path: path.join(WYNIKI, "02d_gracz_notatki_indeks.png") });
    // Wybór miejsca z indeksu na Notatkach — jego mapa i karta; indeks już tylko z tej mapy.
    await s.click("#indeks .indeks-pozycja:has-text('Czołg')");
    await s.waitForSelector("#panel:not([hidden]) .panel-nazwa:has-text('Czołg')");
    zalozenie((await s.textContent('#zakladki [aria-selected="true"]')).includes("POLE BITWY"), "wybór miejsca nie otworzył jego mapy");
    zalozenie(JSON.stringify(await sekcje()) === JSON.stringify(["◈ POLE BITWY"]), `indeks po przejściu na mapę: ${await sekcje()}`);
    await s.click("#panel .przycisk-ikona");
  });

  await krok("gracz: Pałac Kruków na mapie Kraina otwiera plan pałacu (mapa szczegółowa)", async () => {
    await s.click("#zakladki .zakladka:has-text('KRAINA')");
    await s.waitForSelector('.plansza:not([hidden]) svg[data-mapa="kraina"] [data-element="palac-krukow"].el-dostepny');
    await s.waitForTimeout(300);
    // Mapa otwiera się przybliżona na miasto (punkt „start”) — pałac jest na skraju, więc przez indeks.
    if (!(await s.$eval("#indeks", (x) => !x.hidden))) await s.click("#przycisk-indeks");
    await s.click("#indeks .indeks-pozycja:has-text('Pałac Kruków')");
    await s.waitForSelector("#panel:not([hidden]) .panel-nazwa:has-text('Pałac Kruków')");
    const kategorie = await s.$$eval("#indeks .indeks-kategoria", (k) => k.map((x) => x.textContent));
    zalozenie(kategorie[0] === "Miasta i osady", `kolejność kategorii w indeksie: ${kategorie}`);
    await s.click("#panel button:has-text('OTWÓRZ MAPĘ: PAŁAC')");
    await s.waitForSelector('.plansza:not([hidden]) svg[data-mapa="palac"]');
    zalozenie((await s.textContent('#zakladki [aria-selected="true"]')).includes("PAŁAC"), "nie przełączono na zakładkę Pałac");
  });

  await krok("gracz: wylogowanie → ekran logowania, sesja wyczyszczona", async () => {
    await s.click("#konto button:has-text('WYLOGUJ')");
    await s.waitForURL(/index\.html$/);
    await s.waitForSelector("#sekcja-logowania:not([hidden]) input[name=login]");
    const { karta, urzadzenie } = await sesjeWPamieci(s);
    zalozenie(karta === null && urzadzenie === null, `sesja nie została wyczyszczona: ${JSON.stringify({ karta, urzadzenie })}`);
    zalozenie(await s.$eval("#sekcja-kampanii", (x) => x.hidden), "po wylogowaniu widać listę kampanii");
  });

  // ---- edytor (rola „edytor” w admins — pisze notatki)
  await krok("edytor: logowanie, wybór kampanii z listy; u góry login, u dołu DisplayName (dowolny)", async () => {
    await zaloguj(s, "test-edytor", "haslo-edytora");
    await s.click("#kampanie a.kampania:has-text('KOPIEC ILIAC')");
    await s.waitForSelector("#widok-notatki:not([hidden]) .lista-wpisow");
    zalozenie((await s.textContent("#konto")).includes("KONTO: test-edytor"), "zły login u góry");
    zalozenie((await s.textContent("#status .status-konto")) === "KONTO: Kronikarz", "zła nazwa konta u dołu");
    zalozenie(!(await s.$eval("#widok-notatki button:has-text('NOWA NOTATKA')", (b) => b.hidden)), "edytor nie może dodać notatki");
  });

  const s2 = await nowaStrona(ctx, bledy); // druga karta (Gracz) — do sprawdzenia zmian na żywo
  await s2.goto(`${ADRES}/index.html`);
  await zaloguj(s2, "test-gracz", "haslo-gracza");
  await s2.goto(`${ADRES}/kampania.html?k=iliac#notatki`);
  await s2.waitForSelector("#widok-notatki .lista-wpisow");

  await krok("edytor: dodanie notatki przy miejscu (z podpisem, wiele wierszy, próba HTML)", async () => {
    await s.click("#zakladki .zakladka:has-text('OKOLICE')");
    await s.waitForTimeout(300);
    await s.click('[data-element="trakt"] text >> nth=0');
    await s.waitForSelector("#panel button:has-text('DODAJ NOTATKĘ')");
    await s.click("#panel button:has-text('DODAJ NOTATKĘ')");
    await s.waitForSelector("dialog textarea");
    zalozenie((await s.evaluate(() => document.activeElement.tagName)) === "TEXTAREA", "kursor nie stoi w polu „Treść”");
    zalozenie((await s.$$("dialog select")).length === 1, "w formularzu nadal jest pole kategorii");
    await s.fill("dialog input >> nth=0", "Przemytnicy na Trakcie");
    await s.fill("dialog textarea", 'Pierwszy wiersz\nDrugi wiersz <img src=x onerror="window.__xss=1">');
    await s.fill("dialog input[list]", "Brat Kael");
    await s.click("dialog button[type=submit]");
    await s.waitForSelector("dialog", { state: "detached" });
    await s.waitForSelector("#panel .karta-tytul:has-text('Przemytnicy na Trakcie')");
    const tresc = await s.textContent("#panel .karta-tresc");
    zalozenie(tresc.includes('<img src=x onerror="window.__xss=1">'), "HTML nie został pokazany jako tekst");
    zalozenie((await s.evaluate(() => window.__xss)) === undefined, "kod z notatki się wykonał!");
    zalozenie((await s.$$("#panel .karta-tresc img")).length === 0, "w karcie powstał element <img>");
    const ws = await s.$eval("#panel .karta-tresc", (x) => getComputedStyle(x).whiteSpace);
    zalozenie(ws === "pre-wrap", "podziały wierszy nie są zachowane");
    const meta = await s.textContent("#panel .karta-meta");
    zalozenie(meta.includes("Brat Kael"), "brak podpisu");
    zalozenie(meta.startsWith("◈ Trakt"), `etykieta notatki nie pokazuje miejsca: ${meta}`);
    zalozenie(!meta.includes("Miejsce ·"), `etykieta nadal pokazuje kategorię: ${meta}`);
    // Czerwona kropka przy miejscu z notatką.
    await s.waitForSelector('[data-element="trakt"].el-ma-notatki');
    const kropka = await s.$eval('[data-element="trakt"] .el-kropka', (k) => k.getBoundingClientRect().width);
    zalozenie(kropka > 0, "brak czerwonej kropki przy miejscu z notatką");
    await s.screenshot({ path: path.join(WYNIKI, "03_edytor_karta_miejsca.png") });
  });

  await krok("na żywo: Gracz w drugiej karcie widzi nową notatkę bez odświeżania", async () => {
    await s2.waitForSelector("#widok-notatki .karta-tytul:has-text('Przemytnicy na Trakcie')", { timeout: 4000 });
  });

  await krok("edytor: edycja notatki", async () => {
    await s.click("#panel .karta button:has-text('EDYTUJ')");
    await s.fill("dialog input >> nth=0", "Przemytnicy na Trakcie (potwierdzone)");
    await s.click("dialog button[type=submit]");
    await s.waitForSelector("#panel .karta-tytul:has-text('(potwierdzone)')");
  });

  await krok("edytor: notatka ogólna (etykieta „notatka ogólna”)", async () => {
    await s.click("#zakladki .zakladka:has-text('NOTATKI')");
    await s.click("#widok-notatki button:has-text('NOWA NOTATKA')");
    await s.fill("dialog input >> nth=0", "Plan na następną sesję");
    await s.fill("dialog textarea", "Zapytać o Iglicę Cumowniczą.");
    await s.click("dialog button[type=submit]");
    await s.waitForSelector("#widok-notatki .sekcja-tytul:has-text('NOTATKI OGÓLNE')");
    const meta = await s.textContent("#widok-notatki .karta:has-text('Plan na następną sesję') .karta-meta");
    zalozenie(meta.startsWith("notatka ogólna"), `etykieta notatki ogólnej: ${meta}`);
  });
  await krok("edytor: wyszukiwarka notatek (bez polskich znaków, po nazwie miejsca)", async () => {
    await s.click("#zakladki .zakladka:has-text('NOTATKI')");
    await s.fill("#widok-notatki input[type=search]", "nastepna sesje");
    await s.waitForTimeout(300);
    let tytuly = await s.$$eval("#widok-notatki .karta-tytul", (t) => t.map((x) => x.textContent));
    zalozenie(tytuly.length === 1 && tytuly[0].includes("Plan na następną sesję"), `szukanie: ${tytuly}`);
    await s.fill("#widok-notatki input[type=search]", "trakt");
    await s.waitForTimeout(300);
    tytuly = await s.$$eval("#widok-notatki .karta-tytul", (t) => t.map((x) => x.textContent));
    zalozenie(tytuly.some((t) => t.includes("Przemytnicy")), "szukanie po nazwie miejsca nie działa");
    await s.fill("#widok-notatki input[type=search]", "");
    await s.waitForTimeout(200);
  });

  await krok("edytor: usunięcie notatki (z potwierdzeniem)", async () => {
    const przed = (await s.$$("#widok-notatki .karta")).length;
    await s.click("#widok-notatki .karta:has-text('Plan na następną sesję') button:has-text('USUŃ')");
    await s.click("dialog button:has-text('ANULUJ')");
    zalozenie((await s.$$("#widok-notatki .karta")).length === przed, "anulowanie usunęło notatkę");
    await s.click("#widok-notatki .karta:has-text('Plan na następną sesję') button:has-text('USUŃ')");
    await s.click("dialog button:has-text('USUŃ')");
    await s.waitForTimeout(300);
    zalozenie((await s.$$("#widok-notatki .karta")).length === przed - 1, "notatka nie została usunięta");
  });

  await krok("klawiatura: Tab do miejsca na mapie + Enter otwiera kartę", async () => {
    await s.click("#zakladki .zakladka:has-text('OKOLICE')");
    await s.waitForTimeout(400);
    await s.focus('[data-element="ocean-sciekow"]');
    await s.keyboard.press("Enter");
    await s.waitForSelector("#panel:not([hidden]) .panel-nazwa:has-text('Ocean ścieków')");
    await s.keyboard.press("Escape");
    await s.waitForSelector("#panel", { state: "hidden" });
  });

  // ---- admin
  const sa = await nowaStrona(ctx, bledy);
  await krok("admin: lista kampanii — wszystkie (także ukryta próbna) z polem „widoczna dla graczy”", async () => {
    await sa.goto(`${ADRES}/index.html`);
    await zaloguj(sa, "test-admin", "haslo-admina");
    await sa.waitForSelector(`${POLE_PROBNEJ}:not([disabled])`);
    const pola = await sa.$$eval("#kampanie input.przelacznik", (p) => p.map((x) => [x.getAttribute("aria-label"), x.checked]));
    zalozenie(
      JSON.stringify(pola) ===
        JSON.stringify([
          ["Kampania Wzór widoczna dla graczy", true],
          ["Kampania Kopiec Iliac widoczna dla graczy", true],
          ["Kampania Kampania próbna widoczna dla graczy", false]
        ]),
      `pola widoczności kampanii: ${JSON.stringify(pola)}`
    );
    zalozenie((await sa.$$("#kampanie .kampania-ukryta")).length === 1, "ukryta kampania nie jest wyróżniona");
    zalozenie(!(await sa.textContent("#kampanie")).includes("Warhammer"), "opis kampanii nadal ma dopisek");
    await sa.screenshot({ path: path.join(WYNIKI, "04_admin_lista_kampanii.png") });
  });

  await krok("admin → gracz na żywo: odsłonięcie i ukrycie kampanii próbnej na liście", async () => {
    await s2.goto(`${ADRES}/index.html`);
    await s2.waitForSelector("#kampanie li:not([hidden]) a.kampania");
    zalozenie(!(await s2.textContent("#kampanie")).includes("PRÓBNA"), "gracz widzi ukrytą kampanię");
    await sa.check(POLE_PROBNEJ);
    await s2.waitForSelector("#kampanie li:not([hidden]) a.kampania:has-text('KAMPANIA PRÓBNA')", { timeout: 4000 });
    await sa.uncheck(POLE_PROBNEJ);
    await s2.waitForSelector("#kampanie li:has-text('KAMPANIA PRÓBNA')", { state: "hidden", timeout: 4000 });
  });

  await krok("admin → gracz na żywo: ukrycie oglądanej kampanii → „KAMPANIA NIEDOSTĘPNA”; odsłonięcie → wraca", async () => {
    await s2.goto(`${ADRES}/kampania.html?k=iliac#okolice`);
    await s2.waitForSelector(".plansza svg .el");
    await sa.uncheck(POLE_ILIAC);
    await s2.waitForSelector("#srodek h2:has-text('KAMPANIA NIEDOSTĘPNA')", { timeout: 6000 });
    zalozenie(!/iliac/i.test(await s2.textContent("body")), "na ekranie jest nazwa ukrytej kampanii");
    await s2.screenshot({ path: path.join(WYNIKI, "04b_gracz_kampania_niedostepna.png") });
    await sa.check(POLE_ILIAC);
    await s2.waitForSelector(".plansza svg .el", { timeout: 6000 });
  });

  await krok("admin: kampania z listy — zakładki Miasto (ukryta) i Admin, przełącznik przy każdej zakładce", async () => {
    await sa.goto(`${ADRES}/kampania.html?k=iliac#okolice`);
    await sa.waitForSelector(".plansza svg");
    zalozenie((await sa.textContent("#konto")).includes("KONTO: test-admin"), "zły login u góry");
    zalozenie((await sa.textContent("#status .status-konto")) === "KONTO: Admin", "zła nazwa konta u dołu");
    const zakladki = await sa.$$eval("#zakladki .zakladka", (z) => z.map((x) => x.textContent.trim()));
    zalozenie(zakladki.some((z) => z.includes("MIASTO") && z.includes("⊘")), `brak ukrytej zakładki Miasto: ${zakladki}`);
    zalozenie(zakladki.some((z) => z.includes("ADMIN")), "brak zakładki Admin");
    const pola = await sa.$$eval("#zakladki .zakladka-pole", (p) => p.map((x) => [x.getAttribute("aria-label"), x.checked]));
    const oczekiwane = [
      ["Widoczna dla graczy: Notatki", true],
      ["Widoczna dla graczy: Okolice Iliac", true],
      ["Widoczna dla graczy: Miasto Iliac", false],
      ["Widoczna dla graczy: Herb Daggerfall", true],
      ["Widoczna dla graczy: Herb Sentinel", true],
      ["Widoczna dla graczy: Herb Wayrest", true],
      ["Widoczna dla graczy: Herb Scorii", true]
    ];
    zalozenie(JSON.stringify(pola) === JSON.stringify(oczekiwane), `stan przełączników: ${JSON.stringify(pola)}`);
  });

  await krok("admin: indeks na mapie — wszystkie miejsca TEJ mapy z polami wyboru; na Notatkach — wszystkich map", async () => {
    await sa.waitForSelector("#indeks .indeks-admin");
    const ile = await sa.$$eval("#indeks .indeks-admin", (n) => n.length);
    zalozenie(ile === 12, `oczekiwano 12 miejsc mapy Okolice w indeksie admina, jest ${ile}`);
    const mapy = await sa.$$eval("#indeks .indeks-naglowek", (h) => h.map((x) => x.textContent));
    zalozenie(JSON.stringify(mapy) === JSON.stringify(["◈ OKOLICE ILIAC", "▤ NOTATKI"]), `sekcje indeksu na mapie Okolice: ${mapy}`);
    await sa.fill("#indeks .indeks-szukaj", "brassyl");
    await sa.waitForTimeout(300);
    zalozenie((await sa.$$("#indeks .indeks-admin")).length === 1, "admin nie znalazł ukrytego miejsca");
    await sa.fill("#indeks .indeks-szukaj", "");
    await sa.waitForFunction(() => document.querySelectorAll("#indeks .indeks-admin").length === 12);
    await sa.screenshot({ path: path.join(WYNIKI, "05_admin_okolice.png") });
    // Zakładka Notatki: przycisk INDEKS w nagłówku — miejsca wszystkich map (Okolice 12 + Miasto 25 + herby 4 × 25).
    await sa.click("#zakladki .zakladka:has-text('NOTATKI')");
    await sa.waitForSelector("#widok-notatki:not([hidden])");
    if (await sa.$eval("#indeks", (x) => x.hidden)) await sa.click("#widok-notatki button:has-text('INDEKS')");
    await sa.waitForSelector("#indeks:not([hidden]) .indeks-admin");
    zalozenie((await sa.$$eval("#indeks .indeks-admin", (n) => n.length)) === 137, "na zakładce Notatki indeks nie ma miejsc wszystkich map");
    await sa.screenshot({ path: path.join(WYNIKI, "05b_admin_notatki_indeks.png") });
    await sa.click("#zakladki .zakladka:has-text('OKOLICE')");
    await sa.waitForSelector('.plansza:not([hidden]) svg[data-mapa="okolice"]');
    await sa.waitForFunction(() => document.querySelectorAll("#indeks .indeks-admin").length === 12);
  });

  await krok("admin: przegląda wpisy, ale nie ma przycisków edycji", async () => {
    await sa.click('[data-element="trakt"] text >> nth=0');
    await sa.waitForSelector("#panel:not([hidden]) .karta");
    zalozenie((await sa.$$("#panel button:has-text('EDYTUJ'), #panel button:has-text('USUŃ'), #panel button:has-text('DODAJ')")).length === 0, "admin może edytować wpisy");
    zalozenie(
      (await sa.$$("#panel .panel-admin input.pole-widoczne, #panel .panel-admin input.pole-klikalne")).length === 2,
      "brak pól „widoczne” i „klikalne” w karcie"
    );
  });

  await krok("admin → gracz na żywo: zaznaczenie miejsca w indeksie (z czerwoną kropką, bo są notatki)", async () => {
    await s.goto(`${ADRES}/kampania.html?k=iliac#okolice`);
    await s.waitForSelector('.plansza svg [data-element="brassyl"]');
    await s.waitForTimeout(400);
    zalozenie(!(await s.$eval('[data-element="brassyl"]', (g) => g.classList.contains("el-ma-notatki"))), "kropka przy miejscu ukrytym przed graczami");
    await sa.click('#indeks li:has-text("Brassyl") input.pole-klikalne');
    await s.waitForSelector('.plansza svg [data-element="brassyl"].el-dostepny', { timeout: 4000 });
    await s.waitForSelector('#indeks .indeks-nazwa:has-text("Brassyl")', { timeout: 4000 });
    await s.waitForSelector('[data-element="brassyl"].el-ma-notatki', { timeout: 4000 });
    zalozenie((await s.$eval('[data-element="brassyl"] .el-kropka', (k) => k.getBoundingClientRect().width)) > 0, "kropka niewidoczna");
  });

  await krok("czerwona kropka znika, gdy admin wyłączy miejsce", async () => {
    await sa.click('#indeks li:has-text("Brassyl") input.pole-klikalne');
    await s.waitForFunction(() => !document.querySelector('[data-element="brassyl"]').classList.contains("el-dostepny"), null, { timeout: 4000 });
    zalozenie((await s.$eval('[data-element="brassyl"] .el-kropka', (k) => k.getBoundingClientRect().width)) === 0, "kropka widoczna przy wyłączonym miejscu");
    await sa.click('#indeks li:has-text("Brassyl") input.pole-klikalne');
    await s.waitForSelector('[data-element="brassyl"].el-dostepny.el-ma-notatki', { timeout: 4000 });
  });

  await krok("admin → gracz na żywo: odsłonięcie zakładki Miasto i kolor bursztynowy", async () => {
    await sa.click("#zakladki .zakladka:has-text('ADMIN')");
    await sa.waitForSelector("#widok-admin .admin-mapa");
    await sa.check('#widok-admin input[aria-label="Zakładka Miasto Iliac widoczna dla graczy"]');
    await s.waitForSelector("#zakladki .zakladka:has-text('MIASTO')", { timeout: 4000 });
    await sa.selectOption('#widok-admin select[aria-label="Kolor mapy Okolice Iliac"]', "bursztynowy");
    await s.waitForFunction(() => document.body.classList.contains("motyw-bursztynowy"), null, { timeout: 4000 });
    await s.screenshot({ path: path.join(WYNIKI, "06_gracz_okolice_bursztyn.png") });
    await s.click("#zakladki .zakladka:has-text('MIASTO')");
    await s.waitForSelector('.plansza:not([hidden]) svg[data-mapa="miasto"]');
    // Mapa bez koloru ustawionego przez admina — domyślnie w kolorach oryginału.
    await s.waitForFunction(() => document.body.classList.contains("motyw-oryginalny"));
    const dostepne = await s.$$eval('.plansza:not([hidden]) svg [data-element].el-dostepny', (g) => g.map((x) => x.dataset.element));
    zalozenie(dostepne.includes("iglica-sentinel") && !dostepne.includes("wrothgar"), `dostępne w Mieście: ${dostepne}`);
    await s.waitForTimeout(500);
    await s.screenshot({ path: path.join(WYNIKI, "07_gracz_miasto.png") });
  });

  await krok("admin → gracz na żywo: kolor czerwony i kolory oryginału mapy Miasto", async () => {
    // Kolor interfejsu: bez „kolorów oryginału”, domyślnie zielony.
    const listaEkranu = await sa.$$eval('#widok-admin select[aria-label="Kolor interface"] option', (o) => o.map((x) => x.value));
    zalozenie(JSON.stringify(listaEkranu) === JSON.stringify(["zielony", "bursztynowy", "czerwony"]), `lista kolorów interfejsu: ${listaEkranu}`);
    zalozenie((await sa.$eval('#widok-admin select[aria-label="Kolor interface"]', (x) => x.value)) === "zielony", "interfejs domyślnie nie jest zielony");
    // Kolor mapy: „kolory oryginału” pierwsze na liście i domyślne.
    const listaMapy = await sa.$$eval('#widok-admin select[aria-label="Kolor mapy Miasto Iliac"] option', (o) => o.map((x) => x.value));
    zalozenie(JSON.stringify(listaMapy) === JSON.stringify(["oryginalny", "zielony", "bursztynowy", "czerwony"]), `lista kolorów mapy: ${listaMapy}`);
    zalozenie((await sa.$eval('#widok-admin select[aria-label="Kolor mapy Miasto Iliac"]', (x) => x.value)) === "oryginalny", "mapa domyślnie nie jest w kolorach oryginału");
    const etykiety = await sa.$$eval("#widok-admin .etykieta-pozioma > span", (e) => e.map((x) => x.textContent));
    zalozenie(etykiety.includes("Kolor interface:") && etykiety.includes("Kolor map:"), `nazwy pól kolorów: ${etykiety}`);
    zalozenie(!/poza mapami|Kolor mapy:/.test(await sa.textContent("#widok-admin")), "stare nazwy pól kolorów");

    // Kolor fosforu i kolor z atrybutu rysunku pierwszego wypełnionego kształtu mapy.
    const kolory = () =>
      s.evaluate(() => {
        const svg = document.querySelector('.plansza:not([hidden]) svg[data-mapa="miasto"]');
        const k = [...svg.querySelectorAll("[fill^='#']")].find((x) => [...x.classList].some((c) => /^ds-f\d+$/.test(c)));
        const hex = k.getAttribute("fill");
        const rgb = `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
        const styl = getComputedStyle(document.body);
        return {
          wypelnienie: getComputedStyle(k).fill,
          oryginal: rgb,
          tlo: styl.getPropertyValue("--tlo").trim(),
          fosfor: styl.getPropertyValue("--fosfor").trim(),
          skan: getComputedStyle(document.querySelector(".obszar-map > .skan")).display
        };
      });

    await sa.selectOption('#widok-admin select[aria-label="Kolor mapy Miasto Iliac"]', "czerwony");
    await s.waitForFunction(() => document.body.classList.contains("motyw-czerwony"), null, { timeout: 4000 });
    let k = await kolory();
    zalozenie(k.tlo === "#0d0303" && k.fosfor === "#ff5c4d", `zmienne motywu czerwonego: ${JSON.stringify(k)}`);
    zalozenie(k.wypelnienie !== k.oryginal && /^rgb\(\d+, \d+, \d+\)$/.test(k.wypelnienie), `mapa nie jest w kolorach fosforu: ${JSON.stringify(k)}`);
    const czerwony = k.wypelnienie;
    await s.waitForTimeout(300);
    await s.screenshot({ path: path.join(WYNIKI, "07a_gracz_miasto_czerwony.png") });

    await sa.selectOption('#widok-admin select[aria-label="Kolor mapy Miasto Iliac"]', "oryginalny");
    await s.waitForFunction(() => document.body.classList.contains("motyw-oryginalny"), null, { timeout: 4000 });
    k = await kolory();
    zalozenie(k.wypelnienie === k.oryginal, `mapa nie jest w kolorach oryginału: ${JSON.stringify(k)}`);
    zalozenie(k.fosfor === "#6cf58c", `interfejs w trybie oryginalnym nie jest zielony: ${JSON.stringify(k)}`);
    zalozenie(k.skan === "none", "linie skanowania na mapie w kolorach oryginału");
    await s.waitForTimeout(300);
    await s.screenshot({ path: path.join(WYNIKI, "07b_gracz_miasto_oryginal.png") });

    await sa.selectOption('#widok-admin select[aria-label="Kolor mapy Miasto Iliac"]', "zielony");
    await s.waitForFunction(() => document.body.classList.contains("motyw-zielony"), null, { timeout: 4000 });
    k = await kolory();
    zalozenie(k.wypelnienie !== k.oryginal && k.wypelnienie !== czerwony, `po powrocie do zielonego: ${JSON.stringify(k)}`);
  });

  await krok("admin: przełącznik przy zakładce Notatki ukrywa ją i odsłania graczom (na żywo)", async () => {
    const pole = '#zakladki input[aria-label="Widoczna dla graczy: Notatki"]';
    await sa.uncheck(pole);
    await s.waitForFunction(() => ![...document.querySelectorAll("#zakladki .zakladka")].some((z) => z.textContent.includes("NOTATKI")), null, { timeout: 4000 });
    await sa.waitForSelector("#zakladki .zakladka-grupa-ukryta:has-text('NOTATKI')", { timeout: 4000 });
    await sa.screenshot({ path: path.join(WYNIKI, "08b_admin_przelaczniki_zakladek.png") });
    await sa.check(pole);
    await s.waitForSelector("#zakladki .zakladka:has-text('NOTATKI')", { timeout: 4000 });
  });

  await krok("admin: ukrycie zakładki w indeksie i odsłonięcie przełącznikiem przy zakładce (na żywo u gracza)", async () => {
    await sa.click("#zakladki .zakladka:has-text('MIASTO')");
    await sa.waitForSelector('.plansza:not([hidden]) svg[data-mapa="miasto"]');
    if (!(await sa.$eval("#indeks", (x) => !x.hidden))) await sa.click("#przycisk-indeks");
    const pole = '#indeks input[aria-label="Zakładka Miasto Iliac widoczna dla graczy"]';
    await sa.waitForSelector(pole);
    zalozenie(await sa.$eval(pole, (x) => x.checked), "pole w indeksie nie pokazuje, że zakładka jest widoczna");
    await sa.uncheck(pole);
    await s.waitForFunction(() => ![...document.querySelectorAll("#zakladki .zakladka")].some((z) => z.textContent.includes("MIASTO")), null, { timeout: 4000 });
    // Ukrytą zakładkę wyróżnia tylko przerywana ramka i przełącznik — bez paska na mapie.
    await sa.waitForSelector("#zakladki .zakladka-grupa-ukryta:has-text('MIASTO')", { timeout: 4000 });
    zalozenie((await sa.$$("#pasek-ukrycia, #przycisk-odslon")).length === 0, "na mapie jest jeszcze pasek „ODSŁOŃ GRACZOM”");
    await sa.screenshot({ path: path.join(WYNIKI, "08a_admin_ukryta_zakladka.png") });
    await sa.check('#zakladki input[aria-label="Widoczna dla graczy: Miasto Iliac"]');
    await sa.waitForSelector("#zakladki .zakladka-grupa:not(.zakladka-grupa-ukryta):has-text('MIASTO')", { timeout: 4000 });
    await s.waitForSelector("#zakladki .zakladka:has-text('MIASTO')", { timeout: 4000 });
  });

  await krok("admin: podgląd gracza ukrywa niedostępne miejsca", async () => {
    await sa.click("#zakladki .zakladka:has-text('MIASTO')");
    await sa.waitForSelector('.plansza:not([hidden]) svg[data-mapa="miasto"]');
    await sa.waitForTimeout(400);
    const przed = await sa.$$eval('.plansza:not([hidden]) svg .el-dostepny', (g) => g.length);
    await sa.check("#podglad-gracza");
    await sa.waitForTimeout(200);
    const po = await sa.$$eval('.plansza:not([hidden]) svg .el-dostepny', (g) => g.length);
    zalozenie(przed === 25 && po < przed, `przed: ${przed}, po: ${po}`);
    await sa.uncheck("#podglad-gracza");
    await sa.screenshot({ path: path.join(WYNIKI, "08_admin_miasto.png") });
  });

  await krok("admin: status App Check w panelu (działa / nie działa)", async () => {
    await sa.click("#zakladki .zakladka:has-text('ADMIN')");
    await sa.waitForSelector("#widok-admin .status-na-zywo:has-text('Działa')");
    await sa.evaluate(() => localStorage.setItem("falszywy-appcheck-blad", "1"));
    await sa.click("#widok-admin button:has-text('SPRAWDŹ PONOWNIE')");
    await sa.waitForSelector("#widok-admin .formularz-blad:has-text('Nie działa')");
    await sa.evaluate(() => localStorage.removeItem("falszywy-appcheck-blad"));
    await sa.click("#widok-admin button:has-text('SPRAWDŹ PONOWNIE')");
    await sa.waitForSelector("#widok-admin .status-na-zywo:has-text('Działa')");
  });

  await krok("admin: potwierdzenia w LOGU zakładki Admin zamiast wyskakujących komunikatów", async () => {
    // Admin przeklikał już wiele ustawień — na ekranie nie może być stosu komunikatów.
    zalozenie((await sa.$$(".komunikaty .komunikat")).length === 0, "u admina wyskakują komunikaty");
    await sa.click("#zakladki .zakladka:has-text('ADMIN')");
    await sa.waitForSelector("#admin-log .log-wpis");
    const wpisy = await sa.$$eval("#admin-log .log-wpis .log-tekst", (w) => w.map((x) => x.textContent));
    for (const oczekiwany of [
      /^Zakładka „Miasto Iliac” widoczna dla graczy\.$/,
      /^Zakładka „Notatki” ukryta przed graczami\.$/,
      /^Miejsce „Brassyl[^”]*” klikalne dla graczy\.$/,
      /^Kolor mapy „Okolice Iliac”: bursztynowy\.$/,
      /^Kampania „Kampania próbna” widoczna dla graczy\.$/
    ]) {
      zalozenie(wpisy.some((w) => oczekiwany.test(w)), `brak w logu: ${oczekiwany} (są: ${wpisy.slice(0, 6).join(" | ")}…)`);
    }
    zalozenie(wpisy[0] === "Zakładka „Miasto Iliac” widoczna dla graczy.", `najnowszy wpis nie jest na górze: ${wpisy[0]}`);
    // Pole stałej wielkości z własnym przewijaniem; godzina przy każdym wpisie.
    const lista = await sa.$eval("#admin-log .log-lista", (x) => ({ wys: x.clientHeight, przewijanie: getComputedStyle(x).overflowY }));
    zalozenie(lista.przewijanie === "auto" && lista.wys >= 100, `log nie jest polem z przewijaniem: ${JSON.stringify(lista)}`);
    const czas = await sa.textContent("#admin-log .log-czas");
    zalozenie(/^\d{2}:\d{2}:\d{2}$/.test(czas), `brak godziny przy wpisie: ${czas}`);
    await sa.screenshot({ path: path.join(WYNIKI, "08c_admin_log.png") });
    // Log przetrwa odświeżenie strony, a przycisk WYCZYŚĆ go czyści.
    await sa.reload();
    await sa.click("#zakladki .zakladka:has-text('ADMIN')");
    await sa.waitForSelector("#admin-log .log-wpis");
    zalozenie((await sa.$$("#admin-log .log-wpis")).length === wpisy.length, "log nie przetrwał odświeżenia strony");
    await sa.click("#przycisk-czysc-log");
    await sa.waitForSelector("#admin-log .log-pusto");
  });

  await krok("admin: błędy zapisu — najwyżej dwa komunikaty na ekranie, wpisy w logu", async () => {
    const pole = '#widok-admin input[aria-label="Zakładka Okolice Iliac widoczna dla graczy"]';
    await sa.evaluate(() => localStorage.setItem("falszywa-baza-odmowa", "1"));
    for (let i = 0; i < 3; i++) {
      await sa.click(pole);
      await sa.waitForFunction((n) => document.querySelectorAll("#admin-log .log-blad").length >= n, i + 1);
    }
    await sa.evaluate(() => localStorage.removeItem("falszywa-baza-odmowa"));
    const naEkranie = await sa.$$eval(".komunikaty .komunikat", (k) => k.length);
    zalozenie(naEkranie >= 1 && naEkranie <= 2, `komunikatów o błędach na ekranie: ${naEkranie}`);
    zalozenie(await sa.$eval(pole, (x) => x.checked), "po błędzie pole nie wróciło do stanu z bazy");
    await sa.click("#przycisk-czysc-log");
  });

  // ---- kopia zapasowa i przywracanie
  let plikKopii = null;
  await krok("admin: kopia CSV (BOM, nagłówek, #meta, bez secrets)", async () => {
    await sa.click("#zakladki .zakladka:has-text('ADMIN')");
    const [pobranie] = await Promise.all([sa.waitForEvent("download"), sa.click("#przycisk-kopii")]);
    zalozenie(/^NotatkiRPG_kopia_\d{4}-\d{2}-\d{2}_\d{4}\.csv$/.test(pobranie.suggestedFilename()), `nazwa pliku: ${pobranie.suggestedFilename()}`);
    plikKopii = path.join(WYNIKI, "kopia.csv");
    await pobranie.saveAs(plikKopii);
    const tekst = fs.readFileSync(plikKopii, "utf8");
    zalozenie(tekst.charCodeAt(0) === 0xfeff, "brak BOM");
    zalozenie(tekst.slice(1).startsWith("sciezka,dane\r\n#meta,"), "zły początek pliku");
    zalozenie(tekst.includes("kampanie/iliac/notatki/") && tekst.includes("admins/Player1"), "brak dokumentów w kopii");
    zalozenie(!tekst.includes("secrets/"), "secrets w kopii bez zgody admina!");
    zalozenie(tekst.includes('""__typ"":""timestamp""'), "znaczniki czasu nie są zakodowane jawnie");
  });

  await krok("admin: kopia z secrets tylko po zaznaczeniu pola", async () => {
    await sa.check("#kopia-secrets");
    const [pobranie] = await Promise.all([sa.waitForEvent("download"), sa.click("#przycisk-kopii")]);
    const p = path.join(WYNIKI, "kopia_z_secrets.csv");
    await pobranie.saveAs(p);
    zalozenie(fs.readFileSync(p, "utf8").includes("secrets/Player2"), "brak secrets mimo zaznaczenia");
    await sa.uncheck("#kopia-secrets");
  });

  await krok("przywracanie SCAL: usunięta notatka wraca, reszta zostaje", async () => {
    // zmiana danych po zrobieniu kopii
    await sa.evaluate(() => {
      const b = JSON.parse(localStorage.getItem("falszywa-baza"));
      delete b["kampanie/iliac/notatki/sierota"];
      b["kampanie/iliac/notatki/nowa-po-kopii"] = { elementId: null, tytul: "Dodana po kopii", tresc: "", kategoria: "inne", podpis: "", kontoId: "Player2" };
      localStorage.setItem("falszywa-baza", JSON.stringify(b));
    });
    await sa.reload();
    await sa.click("#zakladki .zakladka:has-text('ADMIN')");
    await sa.setInputFiles("#widok-admin input[type=file]", plikKopii);
    await sa.waitForSelector("#widok-admin .podglad-kopii table");
    const podglad = await sa.textContent("#widok-admin .podglad-kopii");
    zalozenie(podglad.includes("kampanie/iliac/notatki"), "podgląd nie pokazuje kolekcji");
    const [bezpieczenstwo] = await Promise.all([
      sa.waitForEvent("download"),
      (async () => {
        await sa.click("#przycisk-przywroc");
        await sa.click("dialog button:has-text('PRZYWRÓĆ')");
      })()
    ]);
    zalozenie(bezpieczenstwo.suggestedFilename().startsWith("NotatkiRPG_kopia_przed-przywroceniem_"), "brak kopii bezpieczeństwa przed przywróceniem");
    await sa.waitForSelector("#widok-admin .dziennik:has-text('GOTOWE')");
    const baza = await sa.evaluate(() => JSON.parse(localStorage.getItem("falszywa-baza")));
    zalozenie(baza["kampanie/iliac/notatki/sierota"], "usunięta notatka nie wróciła");
    zalozenie(baza["kampanie/iliac/notatki/nowa-po-kopii"], "SCAL usunął dokument spoza pliku");
    zalozenie(baza["secrets/Player1"] && baza["secrets/Player2"] && baza["secrets/Player3"], "przywracanie naruszyło konta");
    const dziennik = await sa.textContent("#widok-admin .dziennik");
    zalozenie(dziennik.includes("Pominięte dokumenty kont (admins/secrets): 2"), "dziennik nie mówi o pominiętych kontach (admin i edytor)");
    zalozenie((await sa.textContent("#widok-admin .podglad-kopii")).includes("zostaną pominięte"), "podgląd nie ostrzega o pominięciu kont");
  });

  await krok("przywracanie ZASTĄP: wymaga słowa PRZYWRÓĆ, usuwa dokumenty spoza pliku, nie rusza kont", async () => {
    await sa.check("#tryb-zastap");
    await sa.click("#przycisk-przywroc");
    await sa.waitForTimeout(200);
    zalozenie((await sa.$$("dialog[open]")).length === 0, "ZASTĄP ruszył bez słowa potwierdzenia");
    await sa.fill('#widok-admin input[aria-label="Słowo potwierdzenia"]', "przywróć");
    await Promise.all([
      sa.waitForEvent("download"),
      (async () => {
        await sa.click("#przycisk-przywroc");
        await sa.click("dialog button:has-text('PRZYWRÓĆ')");
      })()
    ]);
    await sa.waitForSelector("#widok-admin .dziennik:has-text('GOTOWE')");
    const baza = await sa.evaluate(() => JSON.parse(localStorage.getItem("falszywa-baza")));
    zalozenie(!baza["kampanie/iliac/notatki/nowa-po-kopii"], "ZASTĄP nie usunął dokumentu spoza pliku");
    zalozenie(baza["kampanie/iliac/notatki/sierota"], "ZASTĄP zgubił dokument z pliku");
    zalozenie(
      baza["secrets/Player1"] && baza["secrets/Player2"] && baza["secrets/Player3"] && baza["admins/Player1"]?.rola === "admin" && baza["admins/Player2"]?.rola === "edytor",
      "ZASTĄP naruszył konta"
    );
    await sa.screenshot({ path: path.join(WYNIKI, "09_admin_przywracanie.png"), fullPage: true });
  });

  await krok("przywracanie: zły plik → czytelny błąd", async () => {
    const zly = path.join(WYNIKI, "zly.csv");
    fs.writeFileSync(zly, "a,b\n1,2\n");
    await sa.setInputFiles("#widok-admin input[type=file]", zly);
    await sa.waitForSelector("#widok-admin .podglad-kopii .formularz-blad");
    zalozenie(await sa.$eval("#przycisk-przywroc", (b) => b.disabled), "przycisk przywracania aktywny przy złym pliku");
  });

  await krok("brak uprawnień w bazie → zrozumiały komunikat (reguły / App Check)", async () => {
    const s3 = await nowaStrona(ctx, []);
    await s3.addInitScript(() => {
      localStorage.setItem("falszywa-baza-odmowa", "1");
      sessionStorage.setItem("notatkirpg.sesja", JSON.stringify({ wersja: 4, kontoId: "Player3", login: "test-gracz", nazwa: "Gracz", rola: "gracz" }));
    });
    await s3.goto(`${ADRES}/kampania.html?k=iliac`);
    await s3.waitForSelector("#srodek h2:has-text('BŁĄD ODCZYTU DANYCH')");
    const tekst = await s3.textContent("#srodek");
    zalozenie(tekst.includes("reguły bazy") && tekst.includes("App Check"), `brak wyjaśnienia o regułach i App Check: ${tekst}`);
    await s3.evaluate(() => localStorage.removeItem("falszywa-baza-odmowa"));
    await s3.close();
  });

  await krok("stare sesje (sprzed profili, roli „edytor” i zapamiętywania) nie wpuszczają — trzeba zalogować się ponownie", async () => {
    for (const stara of [
      { kontoId: "Player2", login: "test-edytor", rola: "gracz" },
      { wersja: 2, kontoId: "Player2", login: "test-edytor", nazwa: "Skryba", rola: "skryba" },
      { wersja: 3, kontoId: "Player2", login: "test-edytor", nazwa: "Kronikarz", rola: "edytor" }
    ]) {
      const s4 = await nowaStrona(ctx, bledy);
      await s4.addInitScript((sesja) => sessionStorage.setItem("notatkirpg.sesja", JSON.stringify(sesja)), stara);
      await s4.goto(`${ADRES}/kampania.html?k=iliac`);
      await s4.waitForURL(/index\.html\?k=iliac$/);
      await s4.close();
    }
  });

  // ---- miejsca do odkrycia (Analizy/Spoilery.md): admin zasłania i odkrywa miejsca na mapach
  const g = await nowaStrona(ctx, bledy); // Gracz (bez wpisu w admins)
  // Każde zasłonięte miejsce, które choć na chwilę trafiło na stronę bez zasłony, zostaje zapamiętane.
  await g.addInitScript(() => {
    window.__mignelo = [];
    new MutationObserver((zmiany) => {
      for (const z of zmiany) {
        for (const n of z.addedNodes) {
          if (!(n instanceof Element)) continue;
          for (const id of ["smocza-jama", "chata-na-mokradlach", "stara-sztolnia"]) {
            const e = n.matches(`svg [data-element="${id}"]`) ? n : n.querySelector(`svg [data-element="${id}"]`);
            if (e && !e.classList.contains("el-niewidoczny")) window.__mignelo.push(id);
          }
        }
      }
    }).observe(document, { childList: true, subtree: true });
  });
  const otworzIndeks = async (strona) => {
    if (await strona.$eval("#indeks", (x) => x.hidden)) await strona.click("#przycisk-indeks");
    await strona.waitForSelector("#indeks:not([hidden]) .indeks-pozycja");
  };
  // Uwaga: przyciski indeksu też mają data-element — miejsca na mapie szukamy w .plansza svg.
  const zaslonieteUGracza = (id) => g.$eval(`.plansza svg [data-element="${id}"]`, (e) => e.classList.contains("el-niewidoczny"));

  await krok("gracz: miejsca do odkrycia są zasłonięte — na mapie (także w chwili wczytania), w indeksie i w filtrze notatek", async () => {
    await g.goto(`${ADRES}/index.html`);
    await zaloguj(g, "test-gracz", "haslo-gracza");
    await g.goto(`${ADRES}/kampania.html?k=wzor#kraina`);
    await g.waitForSelector('.plansza:not([hidden]) svg[data-mapa="kraina"] .el');
    const stany = await g.$$eval(
      'svg[data-mapa="kraina"] [data-element="smocza-jama"], svg[data-mapa="kraina"] [data-nalezy-do="smocza-jama"], svg[data-mapa="kraina"] [data-element="chata-na-mokradlach"], svg[data-mapa="kraina"] [data-element="stara-sztolnia"]',
      (lista) => lista.map((e) => [e.classList.contains("el-niewidoczny"), getComputedStyle(e.querySelector("path, text") || e).visibility, e.getAttribute("tabindex")])
    );
    zalozenie(stany.length === 4 && stany.every(([k, v, t]) => k && v === "hidden" && t === null), `zasłonięte miejsca u gracza: ${JSON.stringify(stany)}`);
    zalozenie(!(await zaslonieteUGracza("wysogrod")) && !(await zaslonieteUGracza("kamieniec")), "zasłonięte zwykłe miejsce");
    zalozenie((await g.evaluate(() => window.__mignelo)).length === 0, "zasłonięte miejsce mignęło przy wczytaniu mapy");
    await otworzIndeks(g);
    const nazwy = await g.$$eval("#indeks .indeks-nazwa", (n) => n.map((x) => x.textContent));
    zalozenie(!nazwy.some((n) => /Smocza|Zielarki|sztolnia/.test(n)), `zasłonięte miejsca w indeksie gracza: ${nazwy}`);
    await g.click("#zakladki .zakladka:has-text('POLE BITWY')");
    await g.waitForSelector('.plansza:not([hidden]) svg[data-mapa="pole-bitwy"] .el');
    for (const id of ["pole-minowe", "tunel-wschodni", "stanowisko-w-ruinach"]) zalozenie(await zaslonieteUGracza(id), `${id} nie jest zasłonięte`);
    await g.click("#zakladki .zakladka:has-text('NOTATKI')");
    const filtr = await g.$$eval('#widok-notatki select[aria-label="Filtr: miejsce"] option', (o) => o.map((x) => x.textContent));
    zalozenie(!filtr.some((n) => /Smocza|Zielarki|sztolnia|Tunel|snajpera|Skrytka|Ukryte przejście/.test(n)), `zasłonięte miejsca w filtrze notatek: ${filtr}`);
    await g.click("#zakladki .zakladka:has-text('KRAINA')");
    await g.waitForSelector('.plansza:not([hidden]) svg[data-mapa="kraina"]');
  });

  await krok("admin: zasłonięte miejsca przygaszone; pole ◈ nieaktywne, dopóki 👁 jest odznaczone", async () => {
    await sa.goto(`${ADRES}/kampania.html?k=wzor#kraina`);
    await sa.waitForSelector('.plansza:not([hidden]) svg[data-mapa="kraina"] [data-element="smocza-jama"].el-zasloniety.el-dostepny');
    zalozenie((await sa.$eval('.plansza svg [data-element="smocza-jama"]', (e) => getComputedStyle(e).opacity)) === "0.4", "zasłonięte miejsce nie jest przygaszone");
    zalozenie(await sa.$eval('[data-nalezy-do="smocza-jama"]', (e) => e.classList.contains("el-zasloniety")), "ścieżka do jaskini nie jest przygaszona");
    await otworzIndeks(sa);
    const pola = await sa.$eval('#indeks li:has-text("Smocza Jama")', (li) => ({
      w: li.querySelector(".pole-widoczne").checked,
      k: li.querySelector(".pole-klikalne").checked,
      wyl: li.querySelector(".pole-klikalne").disabled
    }));
    zalozenie(!pola.w && !pola.k && pola.wyl, `pola przy Smoczej Jamie: ${JSON.stringify(pola)}`);
    zalozenie(await sa.$eval('#indeks li:has-text("Wysogród") .pole-klikalne', (x) => x.checked && !x.disabled), "pola przy zwykłym miejscu");
    await sa.screenshot({ path: path.join(WYNIKI, "15_admin_zasloniete.png") });
  });

  await krok("admin odkrywa miejsce (z potwierdzeniem) → gracz widzi je od razu, z napisem i mruganiem; ANULUJ niczego nie zmienia", async () => {
    await sa.click('#indeks input[aria-label="Widoczne dla graczy: Chata Zielarki"]');
    await sa.waitForSelector("dialog[open] .okno-tresc:has-text('Chata Zielarki')");
    await sa.click("dialog[open] button:has-text('ANULUJ')");
    await sa.waitForFunction(() => !document.querySelector('#indeks input[aria-label="Widoczne dla graczy: Chata Zielarki"]').checked);
    await sa.click('#indeks input[aria-label="Widoczne dla graczy: Smocza Jama"]');
    await sa.waitForSelector("dialog[open] .okno-tresc:has-text('Odkryć graczom „Smocza Jama”')");
    await sa.click("dialog[open] button:has-text('ODKRYJ')");
    await g.waitForFunction(() => !document.querySelector('.plansza svg [data-element="smocza-jama"]').classList.contains("el-niewidoczny"), null, { timeout: 4000 });
    zalozenie(!(await zaslonieteUGracza("smocza-jama")) && !(await g.$eval('[data-nalezy-do="smocza-jama"]', (e) => e.classList.contains("el-niewidoczny"))), "ścieżka do jaskini nie odkryła się razem z nią");
    zalozenie(!(await g.$eval('.plansza svg [data-element="smocza-jama"]', (e) => e.classList.contains("el-dostepny"))), "odkrycie od razu zrobiło miejsce klikalnym");
    await g.waitForSelector(".komunikat:has-text('Nowe odkrycie na mapie „Kraina”: Smocza Jama')", { timeout: 4000 });
    zalozenie(await g.$eval('.plansza svg [data-element="smocza-jama"]', (e) => e.classList.contains("el-odkryte")), "odkryte miejsce nie mruga");
    zalozenie(await zaslonieteUGracza("chata-na-mokradlach"), "ANULUJ odkrył Chatę Zielarki");
    await g.screenshot({ path: path.join(WYNIKI, "15_gracz_odkrycie.png") });
  });

  await krok("admin: ◈ po odkryciu — gracz może kliknąć miejsce; zasłonięcie odznacza ◈", async () => {
    await sa.waitForFunction(() => !document.querySelector('#indeks input[aria-label="Klikalne dla graczy: Smocza Jama"]').disabled);
    await sa.click('#indeks input[aria-label="Klikalne dla graczy: Smocza Jama"]');
    await g.waitForSelector('.plansza svg [data-element="smocza-jama"].el-dostepny', { timeout: 4000 });
    await g.waitForSelector('#indeks .indeks-nazwa:has-text("Smocza Jama")', { timeout: 4000 });
    await sa.click('#indeks input[aria-label="Widoczne dla graczy: Smocza Jama"]'); // zasłonięcie — bez pytania
    await g.waitForFunction(() => document.querySelector('.plansza svg [data-element="smocza-jama"]').classList.contains("el-niewidoczny"), null, { timeout: 4000 });
    await sa.waitForFunction(() => {
      const k = document.querySelector('#indeks input[aria-label="Klikalne dla graczy: Smocza Jama"]');
      return k && !k.checked && k.disabled;
    });
    zalozenie(!(await g.$$eval("#indeks .indeks-nazwa", (n) => n.some((x) => x.textContent.includes("Smocza Jama")))), "zasłonięte miejsce zostało w indeksie gracza");
    zalozenie(!(await g.$eval('.plansza svg [data-element="smocza-jama"]', (e) => e.classList.contains("el-dostepny"))), "zasłonięte miejsce dalej klikalne");
  });

  await krok("admin: podgląd gracza — zasłonięte miejsca znikają także u admina", async () => {
    await sa.check("#podglad-gracza");
    await sa.waitForFunction(() => document.querySelector('.plansza svg [data-element="smocza-jama"]').classList.contains("el-niewidoczny"));
    await sa.uncheck("#podglad-gracza");
    await sa.waitForFunction(() => document.querySelector('.plansza svg [data-element="smocza-jama"]').classList.contains("el-zasloniety"));
  });

  await krok("admin: przyciski zbiorcze nie odkrywają zasłoniętych miejsc; PRZYWRÓĆ DOMYŚLNE — ustawienia z manifestu", async () => {
    await sa.click("#zakladki .zakladka:has-text('ADMIN')");
    const kraina = sa.locator("#widok-admin .admin-mapa", { hasText: "KRAINA" });
    await kraina.locator("button:has-text('ZAZNACZ WSZYSTKIE')").click();
    await g.waitForSelector('.plansza svg [data-element="kamieniec"].el-dostepny', { timeout: 4000 });
    zalozenie(await zaslonieteUGracza("chata-na-mokradlach"), "przycisk zbiorczy odkrył zasłonięte miejsce");
    zalozenie(
      await sa.$eval('#widok-admin input[aria-label="Klikalne dla graczy: Chata Zielarki"]', (x) => x.disabled && !x.checked),
      "◈ przy zasłoniętym miejscu po „ZAZNACZ WSZYSTKIE”"
    );
    await sa.screenshot({ path: path.join(WYNIKI, "15_admin_miejsca.png") });
    await kraina.locator("button:has-text('PRZYWRÓĆ DOMYŚLNE')").click();
    await sa.click("dialog[open] button:has-text('TAK')");
    await g.waitForFunction(() => !document.querySelector('.plansza svg [data-element="kamieniec"]').classList.contains("el-dostepny"), null, { timeout: 4000 });
    zalozenie(await zaslonieteUGracza("smocza-jama"), "po przywróceniu domyślnych Smocza Jama nie jest zasłonięta");
    await g.close();
    await sa.goto(`${ADRES}/kampania.html?k=iliac#okolice`); // dalsze kroki — w kampanii Iliac
    await sa.waitForSelector('.plansza:not([hidden]) svg[data-mapa="okolice"]');
  });

  // ---- wolna sieć: ustawienia admina przychodzą później niż reszta strony
  // Kampania Wzór: admin zasłonił Wysogród i ukrył zakładkę Pałac (w manifeście oba są
  // widoczne). Zanim ustawienia przyjdą, gracz nie może zobaczyć ani jednego, ani drugiego.
  const USTAWIENIA_WZOR = { elementyWidoczne: { wysogrod: false }, elementy: { wysogrod: false }, mapy: { palac: { widoczna: false } } };
  const otworzPrzedUstawieniami = async (login, haslo, klopot, adres, { zegar = false } = {}) => {
    const cw = await nowyKontekst(przegladarka);
    const w = await nowaStrona(cw, bledy);
    if (zegar) await w.clock.install();
    // Co klatkę: czy widać coś, co admin ukrył, albo cokolwiek przed nadejściem ustawień.
    await w.addInitScript(() => {
      window.__mignelo = [];
      const zapisz = (co) => window.__mignelo.includes(co) || window.__mignelo.push(co);
      const sprawdz = () => {
        const g = document.querySelector('.plansza svg [data-element="wysogrod"]');
        if (g && getComputedStyle(g).visibility !== "hidden") zapisz("Wysogród na mapie");
        for (const z of document.querySelectorAll("#zakladki .zakladka")) if (z.textContent.includes("PAŁAC")) zapisz("zakładka Pałac");
        if (document.querySelector('.plansza[data-mapa="palac"]')) zapisz("mapa Pałac");
        if (localStorage.getItem("falszywa-baza-ustawienia") && document.querySelector("#zakladki .zakladka, .plansza, .widok:not([hidden]), #indeks:not([hidden])")) zapisz("treść kampanii przed ustawieniami");
        requestAnimationFrame(sprawdz);
      };
      sprawdz();
    });
    await w.goto(`${ADRES}/index.html`);
    await zaloguj(w, login, haslo);
    await w.evaluate(
      ([ustawienia, k]) => {
        const baza = JSON.parse(localStorage.getItem("falszywa-baza"));
        baza["kampanie/wzor/ustawienia/mapy"] = ustawienia;
        localStorage.setItem("falszywa-baza", JSON.stringify(baza));
        localStorage.setItem("falszywa-baza-ustawienia", k);
      },
      [USTAWIENIA_WZOR, klopot]
    );
    await w.goto(`${ADRES}/kampania.html?k=wzor${adres}`);
    // Ustawienia „przychodzą”: druga karta usuwa flagę, a udawana baza ponawia odpowiedzi.
    const przyszlyUstawienia = async () => {
      const druga = await cw.newPage();
      await druga.goto(`${ADRES}/aplikacja/grafika/ikona.svg`);
      await druga.evaluate(() => localStorage.removeItem("falszywa-baza-ustawienia"));
      await druga.close();
    };
    return { cw, w, przyszlyUstawienia };
  };
  const nicNieMignelo = async (w) => {
    const mignelo = await w.evaluate(() => window.__mignelo);
    zalozenie(mignelo.length === 0, `gracz zobaczył przed ustawieniami: ${mignelo.join(", ")}`);
  };

  for (const [kto, login, haslo] of [["gracz", "test-gracz", "haslo-gracza"], ["edytor", "test-edytor", "haslo-edytora"]]) {
    await krok(`${kto}: wolna sieć — przed ustawieniami admina nie widać zakładek ani map; potem otwiera się miejsce z adresu`, async () => {
      const { cw, w, przyszlyUstawienia } = await otworzPrzedUstawieniami(login, haslo, "czekaj", "#kraina/rybaki");
      await w.waitForSelector("#status .status-bazy");
      await w.waitForTimeout(1000); // tyle wystarczało, żeby mapa się wczytała i pokazała zasłonięte miejsce
      await nicNieMignelo(w);
      zalozenie((await w.textContent("#oczekiwanie:not([hidden])")).includes("WCZYTYWANIE USTAWIEŃ"), "brak napisu o wczytywaniu ustawień");
      if (kto === "gracz") await w.screenshot({ path: path.join(WYNIKI, "16_gracz_czekanie_na_ustawienia.png") });
      await przyszlyUstawienia();
      await w.waitForSelector('.plansza:not([hidden]) svg[data-mapa="kraina"] [data-element="rybaki"].el-dostepny');
      await w.waitForSelector("#panel:not([hidden]):has-text('Rybaki')");
      zalozenie(await w.$eval("#oczekiwanie", (x) => x.hidden), "napis o wczytywaniu nie zniknął");
      const zakladki = await w.$$eval("#zakladki .zakladka", (z) => z.map((x) => x.textContent.replace(/[▤◈⚙⊘]/g, "").trim()));
      zalozenie(zakladki.join("|") === "NOTATKI|KRAINA|POLE BITWY|WIOSKA", `zakładki: ${zakladki.join("|")}`);
      zalozenie(await w.$eval('.plansza svg [data-element="wysogrod"]', (e) => getComputedStyle(e).visibility === "hidden"), "Wysogród nie jest zasłonięty");
      zalozenie((await w.evaluate(() => location.hash)) === "#kraina/rybaki", "adres miejsca nie został zachowany");
      zalozenie((await w.locator(".komunikat").count()) === 0, "zbędny komunikat o odkryciu przy pierwszym wczytaniu");
      await nicNieMignelo(w);
      await cw.close();
    });
  }

  await krok("gracz: wolna sieć — odnośnik do ukrytej zakładki otwiera pierwszą dostępną, ukryta mapa się nie wczytuje", async () => {
    const { cw, w, przyszlyUstawienia } = await otworzPrzedUstawieniami("test-gracz", "haslo-gracza", "czekaj", "#palac");
    await w.waitForSelector("#status .status-bazy");
    await w.waitForTimeout(600);
    await przyszlyUstawienia();
    await w.waitForSelector("#widok-notatki:not([hidden])");
    await nicNieMignelo(w);
    await cw.close();
  });

  await krok("gracz: brak odpowiedzi przez 10 s → komunikat o braku połączenia; po powrocie sieci strona otwiera się sama", async () => {
    const { cw, w, przyszlyUstawienia } = await otworzPrzedUstawieniami("test-gracz", "haslo-gracza", "czekaj", "#kraina", { zegar: true });
    await w.waitForSelector("#oczekiwanie:not([hidden]):has-text('WCZYTYWANIE USTAWIEŃ')");
    await w.clock.fastForward(10500);
    await w.waitForSelector("#oczekiwanie:not([hidden]):has-text('BRAK POŁĄCZENIA Z BAZĄ')");
    await nicNieMignelo(w);
    await przyszlyUstawienia();
    await w.waitForSelector('.plansza:not([hidden]) svg[data-mapa="kraina"] .el');
    zalozenie(await w.$eval("#oczekiwanie", (x) => x.hidden), "komunikat o braku połączenia nie zniknął");
    await nicNieMignelo(w);
    await cw.close();
  });

  await krok("gracz: bez połączenia (pusta odpowiedź z pamięci) → komunikat zamiast mapy z ustawieniami domyślnymi", async () => {
    const { cw, w, przyszlyUstawienia } = await otworzPrzedUstawieniami("test-gracz", "haslo-gracza", "pamiec", "#kraina");
    await w.waitForSelector("#oczekiwanie:not([hidden]):has-text('BRAK POŁĄCZENIA Z BAZĄ')");
    await w.waitForTimeout(600);
    await nicNieMignelo(w);
    await w.screenshot({ path: path.join(WYNIKI, "16_gracz_brak_polaczenia.png") });
    await przyszlyUstawienia();
    await w.waitForSelector('.plansza:not([hidden]) svg[data-mapa="kraina"] .el');
    await nicNieMignelo(w);
    await cw.close();
  });

  await krok("gracz: odmowa odczytu ustawień → komunikat zamiast mapy", async () => {
    const { cw, w } = await otworzPrzedUstawieniami("test-gracz", "haslo-gracza", "odmowa", "#kraina");
    await w.waitForSelector("#baner:not([hidden]):has-text('reguły bazy')");
    await w.waitForSelector("#oczekiwanie:not([hidden]):has-text('NIE UDAŁO SIĘ WCZYTAĆ USTAWIEŃ')");
    await w.waitForTimeout(600);
    await nicNieMignelo(w);
    await w.screenshot({ path: path.join(WYNIKI, "16_gracz_odmowa_ustawien.png") });
    await cw.close();
  });

  await krok("admin: wolna sieć — nie czeka na ustawienia (i tak widzi wszystko)", async () => {
    const { cw, w } = await otworzPrzedUstawieniami("test-admin", "haslo-admina", "czekaj", "#kraina");
    await w.waitForSelector('.plansza:not([hidden]) svg[data-mapa="kraina"] .el');
    await w.waitForSelector("#zakladki .zakladka:has-text('ADMIN')");
    zalozenie(await w.$eval("#oczekiwanie", (x) => x.hidden), "admin widzi napis o czekaniu na ustawienia");
    await cw.close();
  });

  await krok("komputer: brak przewijania w bok", async () => {
    await bezPrzewijaniaWBok(s);
    await bezPrzewijaniaWBok(sa);
  });

  await krok("admin: wylogowanie czyści sesję i log", async () => {
    await sa.click("#zakladki .zakladka:has-text('ADMIN')");
    await sa.click('#widok-admin input[aria-label="Zakładka Okolice Iliac widoczna dla graczy"]');
    await sa.waitForSelector("#admin-log .log-wpis");
    zalozenie((await sa.evaluate(() => sessionStorage.getItem("notatkirpg.log"))) !== null, "log nie jest zapisany w sesji");
    await sa.click('#widok-admin input[aria-label="Zakładka Okolice Iliac widoczna dla graczy"]');
    await sa.click("#konto button:has-text('WYLOGUJ')");
    await sa.waitForURL(/index\.html$/);
    const { sesja, log } = await sa.evaluate(() => ({ sesja: sessionStorage.getItem("notatkirpg.sesja"), log: sessionStorage.getItem("notatkirpg.log") }));
    zalozenie(sesja === null && log === null, `po wylogowaniu zostały dane: sesja=${sesja}, log=${log}`);
  });
  await ctx.close();

  // ===================================================================== zapamiętane logowanie
  console.log("\n[zapamiętane logowanie]");
  const ctxZ = await nowyKontekst(przegladarka);
  await krok("„Zapamiętaj mnie” (domyślnie): 30 dni, bez hasła; nowa karta i zamknięcie wszystkich kart — bez logowania", async () => {
    const z1 = await nowaStrona(ctxZ, bledy);
    await z1.goto(`${ADRES}/index.html`);
    await z1.waitForSelector("#sekcja-logowania:not([hidden]) input[name=login]");
    await z1.fill("input[name=login]", "test-edytor");
    await z1.fill("input[name=haslo]", "haslo-edytora");
    await z1.click("button[type=submit]");
    await z1.waitForSelector("#sekcja-kampanii:not([hidden])");
    const { karta, urzadzenie } = await sesjeWPamieci(z1);
    zalozenie(karta === null && urzadzenie !== null, `sesja nie jest zapamiętana na urządzeniu: ${JSON.stringify({ karta, urzadzenie })}`);
    zalozenie(!/haslo-edytora/.test(urzadzenie), "hasło w zapamiętanej sesji!");
    const dni = (JSON.parse(urzadzenie).wazneDo - Date.now()) / 86400000;
    zalozenie(dni > 29.9 && dni <= 30, `ważność zapamiętania: ${dni} dni`);
    const z2 = await nowaStrona(ctxZ, bledy);
    await z2.goto(`${ADRES}/kampania.html?k=wzor#notatki`);
    await z2.waitForSelector("#widok-notatki:not([hidden]) .lista-wpisow");
    zalozenie(!(await z2.$eval("#widok-notatki button:has-text('NOWA NOTATKA')", (b) => b.hidden)), "zapamiętany edytor nie może pisać w nowej karcie");
    await z1.close();
    await z2.close();
    const z3 = await nowaStrona(ctxZ, bledy);
    await z3.goto(`${ADRES}/index.html`);
    zalozenie(await czyZalogowany(z3), "po zamknięciu wszystkich kart trzeba logować się od nowa");
    await z3.close();
  });
  const stanPrzegladarki = await ctxZ.storageState();
  await ctxZ.close();

  // Ten sam stan przeglądarki w nowym kontekście = przeglądarka zamknięta i uruchomiona ponownie.
  const ctxR = await nowyKontekst(przegladarka, { storageState: stanPrzegladarki });
  await krok("„Zapamiętaj mnie”: po ponownym uruchomieniu przeglądarki nadal zalogowany", async () => {
    const r = await nowaStrona(ctxR, bledy);
    await r.goto(`${ADRES}/index.html`);
    zalozenie(await czyZalogowany(r), "po ponownym uruchomieniu przeglądarki trzeba logować się od nowa");
    zalozenie((await r.textContent("#konto")).includes("test-edytor"), "po ponownym uruchomieniu zalogowane inne konto");
    await r.close();
  });

  await krok("WYLOGUJ w jednej karcie wylogowuje pozostałe karty tej przeglądarki", async () => {
    const a = await nowaStrona(ctxR, bledy);
    const b = await nowaStrona(ctxR, bledy);
    await a.goto(`${ADRES}/index.html`);
    await b.goto(`${ADRES}/kampania.html?k=wzor#kraina`);
    await b.waitForSelector(".plansza svg");
    zalozenie(await czyZalogowany(a), "karta A nie jest zalogowana");
    await a.click("#konto button:has-text('WYLOGUJ')");
    await a.waitForSelector("#sekcja-logowania:not([hidden]) input[name=login]");
    await b.waitForURL(/index\.html$/, { timeout: 6000 });
    await b.waitForSelector("#sekcja-logowania:not([hidden]) input[name=login]");
    const { karta, urzadzenie } = await sesjeWPamieci(b);
    zalozenie(karta === null && urzadzenie === null, `po WYLOGUJ została sesja: ${JSON.stringify({ karta, urzadzenie })}`);
    await a.close();
    await b.close();
  });

  await krok("bez „Zapamiętaj mnie” — logowanie tylko w tej karcie (odświeżenie tak, nowa karta nie)", async () => {
    const a = await nowaStrona(ctxR, bledy);
    await a.goto(`${ADRES}/index.html`);
    await zaloguj(a, "test-gracz", "haslo-gracza", { zapamietaj: false });
    const { karta, urzadzenie } = await sesjeWPamieci(a);
    zalozenie(karta !== null && urzadzenie === null, `sesja nie jest tylko w karcie: ${JSON.stringify({ karta, urzadzenie })}`);
    await a.reload();
    zalozenie(await czyZalogowany(a), "odświeżenie karty wylogowało");
    const b = await nowaStrona(ctxR, bledy);
    await b.goto(`${ADRES}/index.html`);
    zalozenie(!(await czyZalogowany(b)), "nowa karta zalogowana mimo odznaczonego „Zapamiętaj mnie”");
    await a.close();
    await b.close();
  });

  await krok("po 30 dniach zapamiętanie wygasa — logowanie od nowa", async () => {
    const a = await nowaStrona(ctxR, bledy);
    await a.goto(`${ADRES}/index.html`);
    await zaloguj(a, "test-gracz", "haslo-gracza", { zapamietaj: true });
    await a.evaluate(() => {
      const sesja = JSON.parse(localStorage.getItem("notatkirpg.sesja"));
      sesja.wazneDo = Date.now() - 1000;
      localStorage.setItem("notatkirpg.sesja", JSON.stringify(sesja));
    });
    await a.reload();
    zalozenie(!(await czyZalogowany(a)), "przeterminowane zapamiętanie nadal działa");
    zalozenie((await sesjeWPamieci(a)).urzadzenie === null, "przeterminowana sesja nie została usunięta");
    await a.close();
  });

  await krok("zmiana roli w bazie działa od razu; zmiana loginu w bazie wylogowuje zapamiętane urządzenia", async () => {
    const a = await nowaStrona(ctxR, bledy);
    await a.goto(`${ADRES}/index.html`);
    await zaloguj(a, "test-edytor", "haslo-edytora", { zapamietaj: true });
    await a.goto(`${ADRES}/kampania.html?k=wzor#notatki`);
    await a.waitForSelector("#widok-notatki:not([hidden]) .lista-wpisow");
    zalozenie(!(await a.$eval("#widok-notatki button:has-text('NOWA NOTATKA')", (b) => b.hidden)), "edytor nie może pisać");
    // Ktoś w konsoli Firebase odebrał kontu rolę „edytor” (tu: udawana baza) — po odświeżeniu tylko czyta.
    await a.evaluate(() => {
      const baza = JSON.parse(localStorage.getItem("falszywa-baza"));
      delete baza["admins/Player2"];
      localStorage.setItem("falszywa-baza", JSON.stringify(baza));
    });
    await a.reload();
    await czekajNa(
      a,
      () => {
        const przycisk = [...document.querySelectorAll("#widok-notatki button")].find((x) => x.textContent.includes("NOWA NOTATKA"));
        return Boolean(przycisk && przycisk.hidden && JSON.parse(localStorage.getItem("notatkirpg.sesja")).rola === "gracz");
      },
      "profil Gracz po odebraniu roli w bazie"
    );
    // Zmiana loginu w konsoli Firebase = wylogowanie wszystkich zapamiętanych urządzeń konta.
    await a.evaluate(() => {
      const baza = JSON.parse(localStorage.getItem("falszywa-baza"));
      baza["secrets/Player2"].PlayerName = "test-edytor-nowy";
      localStorage.setItem("falszywa-baza", JSON.stringify(baza));
    });
    await a.reload();
    await czekajNa(a, () => /index\.html/.test(location.href) && Boolean(document.querySelector("#sekcja-logowania:not([hidden]) input[name=login]")), "ekran logowania po zmianie loginu");
    zalozenie((await sesjeWPamieci(a)).urzadzenie === null, "zapamiętana sesja została mimo zmiany loginu");
    await a.close();
  });
  await ctxR.close();

  // Chrome i Edge mają mechanizm zapisu haseł dla stron (Credential Management API).
  // Przeglądarka testowa nie ma menedżera haseł — podstawiamy udawany (hasła testowe są wymyślone).
  // blokadaDziala = false udaje przeglądarkę, która nie zdążyła przetworzyć blokady po WYLOGUJ.
  const udawanyMenedzerHasel = (blokadaDziala) => {
    class UdawaneHaslo {
      constructor(d) {
        this.id = d.id;
        this.password = d.password;
        this.name = d.name;
        this.type = "password";
      }
    }
    window.PasswordCredential = UdawaneHaslo;
    const zapisane = () => JSON.parse(localStorage.getItem("test-menedzer-hasel") || "null");
    const zapisz = (z) => localStorage.setItem("test-menedzer-hasel", JSON.stringify(z));
    Object.defineProperty(navigator, "credentials", {
      configurable: true,
      value: {
        store: async (c) => {
          zapisz({ id: c.id, password: c.password, automatycznie: true });
          return c;
        },
        get: async (o) => {
          const z = zapisane();
          return o && o.password && o.mediation === "silent" && z && z.automatycznie ? new UdawaneHaslo(z) : null;
        },
        preventSilentAccess: async () => {
          const z = zapisane();
          if (z && blokadaDziala) zapisz({ ...z, automatycznie: false });
        }
      }
    });
  };
  const ctxH = await nowyKontekst(przegladarka);
  await ctxH.addInitScript(udawanyMenedzerHasel, true);
  await krok("Chrome i Edge: prośba o zapis hasła po zalogowaniu, automatyczne logowanie w nowej karcie, po WYLOGUJ — bez", async () => {
    const a = await nowaStrona(ctxH, bledy);
    await a.goto(`${ADRES}/index.html`);
    await zaloguj(a, "test-gracz", "haslo-gracza", { zapamietaj: false });
    const zapisane = await a.evaluate(() => JSON.parse(localStorage.getItem("test-menedzer-hasel") || "null"));
    zalozenie(zapisane && zapisane.id === "test-gracz", `przeglądarka nie dostała hasła do zapisania: ${JSON.stringify(zapisane)}`);
    zalozenie((await a.$eval("input[name=haslo]", (x) => x.value)) === "", "pole hasła nie zostało wyczyszczone po przekazaniu przeglądarce");
    // Nowa karta bez sesji (logowanie bez zapamiętania) → przeglądarka loguje sama.
    const b = await nowaStrona(ctxH, bledy);
    await b.goto(`${ADRES}/index.html`);
    await b.waitForSelector("#sekcja-kampanii:not([hidden])", { timeout: 6000 });
    zalozenie((await b.textContent("#konto")).includes("test-gracz"), "automatyczne logowanie na złe konto");
    await a.close();
    // Po WYLOGUJ przeglądarka nie loguje sama — także po odświeżeniu — dopóki ktoś nie zaloguje się ręcznie.
    await b.click("#konto button:has-text('WYLOGUJ')");
    await b.waitForSelector("#sekcja-logowania:not([hidden]) input[name=login]");
    await b.waitForTimeout(500);
    zalozenie(!(await czyZalogowany(b)), "zalogowało samo zaraz po WYLOGUJ");
    await b.reload();
    await b.waitForTimeout(500);
    zalozenie(!(await czyZalogowany(b)), "zalogowało samo po WYLOGUJ i odświeżeniu");
    await b.close();
  });
  await ctxH.close();

  const ctxP = await nowyKontekst(przegladarka);
  await ctxP.addInitScript(udawanyMenedzerHasel, false);
  await krok("Chrome i Edge: WYLOGUJ na stronie kampanii — strona startowa nie loguje z powrotem (nawet gdy przeglądarka się spóźni)", async () => {
    const a = await nowaStrona(ctxP, bledy);
    await a.goto(`${ADRES}/index.html`);
    await zaloguj(a, "test-gracz", "haslo-gracza", { zapamietaj: true });
    await a.goto(`${ADRES}/kampania.html?k=wzor#notatki`);
    await a.waitForSelector("#widok-notatki:not([hidden])");
    await a.click("#konto button:has-text('WYLOGUJ')");
    await a.waitForURL(/index\.html$/);
    await a.waitForSelector("#sekcja-logowania:not([hidden]) input[name=login]");
    await a.waitForTimeout(600);
    zalozenie(!(await czyZalogowany(a)), "po WYLOGUJ na stronie kampanii zalogowało z powrotem");
    await a.close();
  });
  await ctxP.close();

  // Firefox i Safari nie mają tego mechanizmu — po zalogowaniu strona przechodzi na nowy adres.
  const ctxF = await nowyKontekst(przegladarka);
  await ctxF.addInitScript(() => {
    delete window.PasswordCredential;
  });
  // Każdy czerwony napis „…listy kampanii…”, choćby na chwilę, zostaje zapamiętany w karcie.
  await ctxF.addInitScript(() => {
    new MutationObserver(() => {
      for (const b of document.querySelectorAll(".formularz-blad")) {
        if (/listy kampanii/i.test(b.textContent)) sessionStorage.setItem("test-mignal-blad", b.textContent);
      }
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  // Przeglądarka przerywa trwające wczytywanie, gdy strona przechodzi na nowy adres —
  // udajemy to: pierwsze żądanie rejestru kampanii po zalogowaniu zostaje przerwane.
  let przerwijRejestr = true;
  await ctxF.route(/\/kampanie\.json(\?.*)?$/, (r) => {
    if (przerwijRejestr) {
      przerwijRejestr = false;
      return r.abort("aborted");
    }
    return r.fallback();
  });
  await krok("Firefox i Safari: po zalogowaniu strona przechodzi dalej (sygnał dla menedżera haseł), bez mignięcia błędu listy kampanii", async () => {
    const a = await nowaStrona(ctxF, bledy);
    await a.goto(`${ADRES}/index.html`);
    await a.waitForSelector("#sekcja-logowania:not([hidden]) input[name=login]");
    await a.evaluate(() => {
      window.__przedZalogowaniem = true;
    });
    await a.fill("input[name=login]", "test-gracz");
    await a.fill("input[name=haslo]", "haslo-gracza");
    await a.click("button[type=submit]");
    await czekajNa(a, () => !window.__przedZalogowaniem && Boolean(document.querySelector("#kampanie a.kampania")), "nowa strona z listą kampanii");
    zalozenie(!przerwijRejestr, "test nie przerwał wczytywania rejestru kampanii");
    const mignal = await a.evaluate(() => sessionStorage.getItem("test-mignal-blad"));
    zalozenie(mignal === null, `po zalogowaniu mignął błąd: ${mignal}`);
    await a.close();
  });
  await ctxF.close();

  // ===================================================================== telefon i tablet
  const urzadzenia = [
    ["telefon (iPhone 13)", devices["iPhone 13"], "telefon"],
    ["telefon (Pixel 5)", devices["Pixel 5"], "pixel"],
    ["tablet pionowo (iPad Mini)", devices["iPad Mini"], "tablet"],
    ["tablet poziomo (iPad Mini landscape)", devices["iPad Mini landscape"], "tablet_poziomo"]
  ];
  for (const [nazwa, urzadzenie, plik] of urzadzenia) {
    console.log(`\n[${nazwa}]`);
    const { defaultBrowserType, ...opcje } = urzadzenie;
    const c = await nowyKontekst(przegladarka, opcje);
    const t = await nowaStrona(c, bledy);
    await krok(`${nazwa}: logowanie i lista kampanii bez przewijania w bok`, async () => {
      await t.goto(`${ADRES}/index.html`);
      await t.waitForSelector("input[name=login]");
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `10_${plik}_start.png`) });
      await zaloguj(t, "test-gracz", "haslo-gracza");
      await t.waitForSelector("#kampanie li:not([hidden]) a.kampania");
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `10_${plik}_kampanie.png`) });
    });
    await krok(`${nazwa}: mapa — przeciąganie palcem przesuwa mapę`, async () => {
      await t.goto(`${ADRES}/kampania.html?k=iliac#okolice`);
      await t.waitForSelector(".plansza svg .el-dostepny");
      await t.waitForTimeout(500);
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `10_${plik}_mapa.png`) });
      const przed = await t.$eval(".plansza:not([hidden]) svg", (x) => x.getAttribute("viewBox"));
      const ramka = await t.$eval(".plansza:not([hidden])", (x) => {
        const r = x.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      const cdp = await c.newCDPSession(t);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: ramka.x, y: ramka.y, id: 1 }] });
      for (let i = 1; i <= 8; i++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: ramka.x - i * 12, y: ramka.y - i * 6, id: 1 }] });
        await t.waitForTimeout(20);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await t.waitForTimeout(150);
      const po = await t.$eval(".plansza:not([hidden]) svg", (x) => x.getAttribute("viewBox"));
      zalozenie(przed !== po, `przeciąganie nie przesunęło mapy (${przed})`);
      // szczypanie dwoma palcami
      const [, , w1] = po.split(" ").map(Number);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: ramka.x - 30, y: ramka.y, id: 1 }, { x: ramka.x + 30, y: ramka.y, id: 2 }]
      });
      for (let i = 1; i <= 8; i++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: ramka.x - 30 - i * 10, y: ramka.y, id: 1 }, { x: ramka.x + 30 + i * 10, y: ramka.y, id: 2 }]
        });
        await t.waitForTimeout(20);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await t.waitForTimeout(150);
      const [, , w2] = (await t.$eval(".plansza:not([hidden]) svg", (x) => x.getAttribute("viewBox"))).split(" ").map(Number);
      zalozenie(w2 < w1, `szczypanie nie przybliżyło mapy (${w1} → ${w2})`);
      const napisy = await t.$eval(".plansza:not([hidden])", (x) => x.classList.contains("szczypiemy"));
      zalozenie(!napisy, "po szczypaniu napisy zostały ukryte");
    });
    await krok(`${nazwa}: kampania Wzór — pole bitwy bez przewijania w bok, stuknięcie w czołg`, async () => {
      await t.goto(`${ADRES}/kampania.html?k=wzor#pole-bitwy`);
      await t.waitForSelector('.plansza:not([hidden]) svg[data-mapa="pole-bitwy"] .el-dostepny');
      await t.waitForTimeout(500);
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `10_${plik}_wzor_pole_bitwy.png`) });
      await t.click("#przycisk-calosc");
      await t.waitForTimeout(200);
      await t.tap('[data-element="czolg"] text >> nth=0');
      await t.waitForSelector("#panel:not([hidden]) .panel-nazwa:has-text('Czołg')");
      await t.click("#panel .przycisk-ikona");
      await t.waitForSelector("#panel", { state: "hidden" });
      await t.goto(`${ADRES}/kampania.html?k=iliac#okolice`);
      await t.waitForSelector(".plansza svg .el-dostepny");
      await t.waitForTimeout(300);
    });
    await krok(`${nazwa}: stuknięcie w miejsce otwiera kartę`, async () => {
      await t.click("#przycisk-calosc");
      await t.waitForTimeout(200);
      await t.tap('[data-element="kopiec-iliac"] text >> nth=0');
      await t.waitForSelector("#panel:not([hidden]) .panel-nazwa");
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `11_${plik}_karta.png`) });
      await t.click("#panel .przycisk-ikona");
      await t.waitForSelector("#panel", { state: "hidden" });
    });
    await krok(`${nazwa}: indeks i zakładki bez przewijania w bok`, async () => {
      if (!(await t.$eval("#indeks", (x) => !x.hidden))) await t.click("#przycisk-indeks");
      await t.waitForSelector("#indeks:not([hidden]) .indeks-pozycja");
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `12_${plik}_indeks.png`) });
      await t.click("#indeks .indeks-pozycja:has-text('Trakt')");
      await t.waitForSelector("#panel:not([hidden]) .panel-nazwa:has-text('Trakt')");
      await t.click("#panel .przycisk-ikona");
      for (const z of ["NOTATKI"]) {
        await t.click(`#zakladki .zakladka:has-text('${z}')`);
        await t.waitForTimeout(150);
        await bezPrzewijaniaWBok(t);
      }
      await t.screenshot({ path: path.join(WYNIKI, `13_${plik}_notatki.png`) });
      // INDEKS na zakładce Notatki (wszystkie mapy) — wysuwa się nad notatki, × zamyka.
      if (await t.$eval("#indeks", (x) => x.hidden)) await t.click("#widok-notatki button:has-text('INDEKS')");
      await t.waitForSelector("#indeks:not([hidden]) .indeks-pozycja");
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `13_${plik}_notatki_indeks.png`) });
      await t.click("#indeks .indeks-zamknij");
      await t.waitForSelector("#indeks", { state: "hidden" });
    });
    await krok(`${nazwa}: admin — lista kampanii i panel z logiem bez przewijania w bok`, async () => {
      await t.click("#konto button:has-text('WYLOGUJ')");
      await t.waitForURL(/index\.html$/);
      await zaloguj(t, "test-admin", "haslo-admina");
      await t.waitForSelector(`${POLE_ILIAC}:not([disabled])`);
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `14_${plik}_admin_kampanie.png`) });
      await t.goto(`${ADRES}/kampania.html?k=iliac#admin`);
      await t.waitForSelector("#widok-admin .admin-mapa");
      await t.click('#widok-admin input[aria-label="Zakładka Okolice Iliac widoczna dla graczy"]');
      await t.waitForSelector("#admin-log .log-wpis");
      // Log widoczny na ekranie od razu (z boku albo przyklejony u dołu zakładki).
      const r = await t.$eval("#admin-log", (x) => {
        const b = x.getBoundingClientRect();
        return { gora: Math.round(b.top), dol: Math.round(b.bottom), wys: Math.round(b.height), okno: innerHeight };
      });
      zalozenie(r.gora >= 0 && r.dol <= r.okno + 1 && r.wys < r.okno * 0.6, `log nie mieści się na ekranie: ${JSON.stringify(r)}`);
      await bezPrzewijaniaWBok(t);
      await t.screenshot({ path: path.join(WYNIKI, `14_${plik}_admin.png`) });
      await t.click('#widok-admin input[aria-label="Zakładka Okolice Iliac widoczna dla graczy"]');
    });
    await c.close();
  }

  if (CZESC !== "glowna") await mapyZObrazkiem();
  await zakoncz();
})();
