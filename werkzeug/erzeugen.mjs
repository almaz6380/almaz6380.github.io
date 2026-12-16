// Erzeugt die Rechtsseiten aller Apps aus deren eigenen Repositories.
//
//   npm install && QUELLEN=/pfad/zu/den/klonen npm run erzeugen
//
// QUELLEN ist der Ordner, in dem mahjong-app, swaply, mypeak, anigosha,
// fixthemix, wellbooked und doppeldeutsch nebeneinander liegen (Vorgabe: der
// Ordner über diesem Repo).
//
// --- Wofür (30.09.2026) ------------------------------------------------------
//
// Am 28.09. hat Vercel den gesamten Account pausiert, weil eine App ihr
// Blob-Kontingent überschritten hatte. Damit waren Datenschutz und Impressum
// ALLER Apps tot — und die verlangen Apple und Google als Pflichtangabe. Mit
// ihnen lag app-ads.txt tot, die AdMob prüft.
//
// GitHub Pages hat für öffentliche Repositories kein Kontingent. Die Texte
// bleiben in den App-Repos gepflegt; dieses Skript macht daraus statische
// Seiten und wird nach jeder Änderung an einem Rechtstext neu ausgeführt.
//
// Einzige inhaltliche Änderung gegenüber den Originalen: Jede
// Datenschutzerklärung nennt zusätzlich GitHub als Auslieferer dieser Seiten.
// Die Vercel-Absätze bleiben, weil Backends und Web-Fassungen weiter dort
// liegen.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUELLEN = path.resolve(process.env.QUELLEN ?? path.join(ROOT, '..'));
const TMP = path.join(ROOT, 'werkzeug', '.tmp');

// Stand der veröffentlichten Fassungen (Original + GitHub-Ergänzung).
const STAND_DE = '9. Dezember 2026';
const STAND_EN = '9 December 2026';
const STAND_KURZ = '09.12.2026';
const APP_ADS = 'google.com, pub-8860791993288062, DIRECT, f08c47fec0942fa0\n';

const GITHUB_DE =
  'GitHub, Inc. (USA), ein Unternehmen der Microsoft Corporation: Auslieferung dieser Rechtstexte über GitHub Pages (almaz6380.github.io). Dabei fallen technisch notwendige Server-Protokolle (IP-Adresse, Zeitpunkt, aufgerufene Seite, User-Agent) an. Rechtsgrundlage ist unser berechtigtes Interesse an einer sicheren Auslieferung (Art. 6 Abs. 1 lit. f DSGVO), abgesichert durch EU-Standardvertragsklauseln. Wir selbst werten diese Protokolle nicht aus.';
const GITHUB_EN =
  'GitHub, Inc. (USA), a Microsoft Corporation company: delivery of these legal texts via GitHub Pages (almaz6380.github.io). Technically necessary server logs (IP address, time, requested page, user agent) are generated. The legal basis is our legitimate interest in secure delivery (Art. 6(1)(f) GDPR), safeguarded by EU standard contractual clauses. We do not analyse these logs ourselves.';

const q = (...p) => path.join(QUELLEN, ...p);
const lies = (datei) => readFileSync(datei, 'utf8');
function schreib(rel, inhalt) {
  const ziel = path.join(ROOT, rel);
  mkdirSync(path.dirname(ziel), { recursive: true });
  writeFileSync(ziel, inhalt);
}

// Ersetzt genau einmal — findet das Muster nicht (Originaltext geändert), soll
// der Lauf laut scheitern statt still eine Seite ohne Ergänzung zu erzeugen.
function ersetze(text, muster, neu, wo) {
  const treffer = typeof muster === 'string' ? text.split(muster).length - 1 : (text.match(new RegExp(muster, 'g')) ?? []).length;
  if (treffer !== 1) throw new Error(`${wo}: Muster ${muster} ${treffer}× gefunden, erwartet 1×`);
  return text.replace(muster, neu);
}

// Vergleicht zwei Daten im Format TT.MM.JJJJ und gibt das spätere zurück.
// '9. Dezember 2026' / '9 December 2026' -> 20261209 (zum Vergleichen)
const MONATE = ['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember',
  'january','february','march','april','may','june','july','august','september','october','november','december'];
const datumWert = (t) => {
  const m = /(\d{1,2})\.? ([A-Za-zäÄ]+) (\d{4})/.exec(t ?? '');
  if (!m) return 0;
  const i = MONATE.indexOf(m[2].toLowerCase());
  return i < 0 ? 0 : Number(m[3]) * 10000 + ((i % 12) + 1) * 100 + Number(m[1]);
};
const spaeter = (a, b) => (a.split('.').reverse().join('') >= b.split('.').reverse().join('') ? a : b);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Klartext mit \n → Absätze. E-Mail-Adressen werden anklickbar.
function absaetze(body) {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p).replace(/\n/g, '<br>\n').replace(/[\w.+-]+@[\w-]+\.[\w.]+[a-z]/g, (m) => `<a href="mailto:${m}">${m}</a>`)}</p>`)
    .join('\n');
}

const CSS = `
:root{color-scheme:light dark;--bg:#fafaf9;--fg:#1c1917;--muted:#57534e;--link:#1d4ed8;--line:#e7e5e4}
@media (prefers-color-scheme:dark){:root{--bg:#1c1917;--fg:#f5f5f4;--muted:#a8a29e;--link:#93c5fd;--line:#44403c}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:46rem;margin:0 auto;padding:2rem 16px 3rem}
h1{font-size:1.75rem;line-height:1.25;margin:.5rem 0 .25rem}
h2{font-size:1.15rem;margin:2rem 0 .25rem}
h3{font-size:1rem;margin:1.25rem 0 .25rem}
p,li{overflow-wrap:anywhere}
a{color:var(--link)}
.app{color:var(--muted);font-weight:600;margin:0}
.stand{color:var(--muted);font-size:.9rem;margin-top:0}
.sprache{float:right;font-size:.9rem}
footer{margin-top:3rem;padding-top:1rem;border-top:1px solid var(--line);font-size:.9rem;color:var(--muted)}
footer a{margin-right:1rem;display:inline-block}
`.trim();

function seite({ lang, app, title, inhalt, sprachwechsel, links }) {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} – ${esc(app)}</title>
<style>${CSS}</style>
</head>
<body>
<main>
${sprachwechsel ? `<a class="sprache" href="${sprachwechsel.href}" hreflang="${sprachwechsel.lang}">${sprachwechsel.label}</a>` : ''}
<p class="app">${esc(app)}</p>
${inhalt}
<footer>${links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join('')}</footer>
</main>
</body>
</html>
`;
}

// Fügt nach dem Absatz, der mit `anker` beginnt, den GitHub-Absatz ein.
function mitGithub(sections, anker, zusatz, wo) {
  const s = sections.find((x) => x.body.split(/\n\s*\n/).some((p) => p.trim().startsWith(anker)));
  if (!s) throw new Error(`${wo}: kein Absatz beginnt mit „${anker}“`);
  const teile = s.body.split(/\n\s*\n/);
  const i = teile.findIndex((p) => p.trim().startsWith(anker));
  teile.splice(i + 1, 0, zusatz);
  return sections.map((x) => (x === s ? { ...x, body: teile.join('\n\n') } : x));
}

// --- FullRep, Anigosha und FixTheMix: Texte liegen als Datenobjekt vor ------
//
// Erwartet { [key]: { de|en: { title, updated?, sections: [{ heading, body }] } } }
// — entweder als Export `legalDocs` aus `datei` oder fertig übergeben als `alle`.

async function ausDaten({ ordner, app, datei, alle: vorgabe, docs, anker, stand }) {
  const alle = vorgabe ?? (await import(pathToFileURL(datei).href)).legalDocs;
  for (const lang of ['de', 'en']) {
    const links = docs.map((d) => ({ href: `${d.datei[lang]}.html`, label: alle[d.key][lang].title }));
    for (const d of docs) {
      const doc = alle[d.key][lang];
      let sections = doc.sections;
      let aktualisiert = stand(doc, lang, false);
      if (d.key === 'privacy') {
        sections = mitGithub(sections, anker[lang], lang === 'de' ? GITHUB_DE : GITHUB_EN, `${app} ${lang}`);
        aktualisiert = stand(doc, lang, true);
      }
      const anders = lang === 'de' ? 'en' : 'de';
      const inhalt = [
        `<h1>${esc(doc.title)}</h1>`,
        aktualisiert ? `<p class="stand">${esc(aktualisiert)}</p>` : '',
        ...sections.map((s) => `<section>\n<h2>${esc(s.heading)}</h2>\n${absaetze(s.body)}\n</section>`),
      ].join('\n');
      schreib(`${ordner}/${d.datei[lang]}.html`, seite({
        lang, app, title: doc.title, inhalt, links,
        sprachwechsel: { href: `${d.datei[anders]}.html`, lang: anders, label: anders === 'en' ? 'English' : 'Deutsch' },
      }));
    }
  }
}

// --- WELLbooked: Next.js-Seiten, per React statisch gerendert ----------------

async function wellbooked() {
  const esbuild = await import('esbuild');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { createElement } = await import('react');
  const stubs = path.join(ROOT, 'werkzeug', 'wellbooked-stubs.jsx');
  const seiten = [
    { key: 'datenschutz', label: 'Datenschutz' },
    { key: 'impressum', label: 'Impressum' },
    { key: 'agb', label: 'AGB' },
    { key: 'kontakt', label: 'Kontakt' },
  ];
  const links = seiten.map((s) => ({ href: `${s.key}.html`, label: s.label }));
  mkdirSync(TMP, { recursive: true });
  for (const s of seiten) {
    const out = path.join(TMP, `wb-${s.key}.mjs`);
    await esbuild.build({
      entryPoints: [q('wellbooked', 'src', 'app', '(customer)', s.key, 'page.tsx')],
      bundle: true, format: 'esm', platform: 'node', outfile: out, jsx: 'automatic',
      external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'error',
      plugins: [{
        name: 'stubs',
        setup(b) {
          b.onResolve({ filter: /^@\/components\/legal\/LegalPage$|^\.\/CookieConsentControl$/ }, () => ({ path: stubs }));
        },
      }],
    });
    const mod = await import(pathToFileURL(out).href + `?t=${Date.now()}`);
    let html = renderToStaticMarkup(createElement(mod.default));
    const title = mod.metadata?.title ?? s.label;
    html = html
      .replace(/href="\/(impressum|datenschutz|agb|kontakt)"/g, 'href="$1.html"')
      .replace(/href="\/fuer-anbieter"/g, 'href="https://www.wellbooked.at/fuer-anbieter"');
    if (s.key === 'datenschutz') {
      html = ersetze(html, /(<li>Netlify, Inc\. \(USA; Hosting der Web-App[^<]*<\/li>)/, `$1<li>${esc(GITHUB_DE)}</li>`, 'wellbooked');
      html = ersetze(html, /Stand: [^<]+</, `Stand: ${STAND_DE}<`, 'wellbooked');
    }
    if (/href="\/(?!\/)/.test(html)) throw new Error(`wellbooked/${s.key}: absoluter Pfad übrig, der hier ins Leere zeigt`);
    schreib(`wellbooked/${s.key}.html`, seite({ lang: 'de', app: 'WELLbooked!', title, inhalt: html, links }));
  }
}

// --- Mahjong und Swaply: schon statisches HTML ------------------------------

function mahjong() {
  let p = lies(q('mahjong-app', 'public', 'privacy.html'));
  let i = lies(q('mahjong-app', 'public', 'impressum.html'));
  let t = lies(q('mahjong-app', 'public', 'terms.html'));
  // Seit Oktober 2026 misst Mahjong mit Cloudflare statt Vercel: der Block fehlt dann, das ist in Ordnung.
  const VERCEL = /\n[ \t]*<!-- Vercel Web Analytics[^\n]*-->\n[ \t]*<script defer src="\/_vercel\/insights\/script\.js"><\/script>/;
  const ohneVercel = (x, wo) => (VERCEL.test(x) ? ersetze(x, VERCEL, '', wo) : x);
  p = ohneVercel(p, 'mahjong privacy');
  i = ohneVercel(i, 'mahjong impressum');
  t = ohneVercel(t, 'mahjong terms');
  // Im Original heißen die Seiten privacy/terms.html, hier datenschutz/nutzungsbedingungen.html.
  const relativ = (x) => x
    .replace(/href="\/impressum\.html"/g, 'href="impressum.html"')
    .replace(/href="\/privacy\.html"/g, 'href="datenschutz.html"')
    .replace(/href="\/terms\.html"/g, 'href="nutzungsbedingungen.html"');
  p = relativ(p);
  i = relativ(i);
  t = relativ(t);
  // Seit 09.12.2026 sieht das Original anders aus: GitHub-Absatz vor Abschnitt 6b,
  // das Datum bleibt das des Originals (es ist neuer als STAND_DE).
  if (!p.includes('GitHub, Inc.')) {
    p = ersetze(p, /(\n[ \t]*<h2>6b\. Duell)/, `\n  <p>${esc(GITHUB_DE)}</p>$1`, 'mahjong de');
    p = ersetze(p, /(\n[ \t]*<h2>6b\. Duel mode)/, `\n  <p>${esc(GITHUB_EN)}</p>$1`, 'mahjong en');
  }
  schreib('mahjong/datenschutz.html', p);
  schreib('mahjong/impressum.html', i);
  schreib('mahjong/nutzungsbedingungen.html', t);
}

function swaply() {
  let d = lies(q('swaply', 'landing', 'datenschutz.html'));
  let i = lies(q('swaply', 'landing', 'impressum.html'));
  // Der Zurück-Link zeigt auf die Landingpage, die hier nicht liegt.
  const ohneZurueck = (t, wo) => ersetze(t, /\n[ \t]*<a class="back" href="\.\/">[^<]*<\/a>/, '', wo);
  d = ohneZurueck(d, 'swaply datenschutz');
  i = ohneZurueck(i, 'swaply impressum');
  d = ersetze(d, 'href="impressum"', 'href="impressum.html"', 'swaply datenschutz');
  i = ersetze(i, 'href="datenschutz"', 'href="datenschutz.html"', 'swaply impressum');
  // Seit 04.10.2026 nennt das Original GitHub selbst; nur einfügen, falls es fehlt.
  if (!d.includes('GitHub, Inc.')) {
    d = ersetze(d, /(EU-Standardvertragsklauseln\.\n[ \t]*<\/li>)/, `$1\n      <li><strong>Hosting dieser Rechtstexte (GitHub):</strong> ${esc(GITHUB_DE)}</li>`, 'swaply');
    d = ersetze(d, /Stand: \d+\. \w+ 2026/, `Stand: ${STAND_DE}`, 'swaply');
  }
  schreib('swaply/datenschutz.html', d);
  schreib('swaply/impressum.html', i);
  copyFileSync(q('swaply', 'landing', 'icon.png'), path.join(ROOT, 'swaply', 'icon.png'));
  mkdirSync(path.join(ROOT, 'swaply', 'fonts'), { recursive: true });
  for (const f of ['fredoka-latin.woff2', 'nunito-latin.woff2', 'OFL.txt']) copyFileSync(q('swaply', 'landing', 'fonts', f), path.join(ROOT, 'swaply', 'fonts', f));
}

function watten() {
  const q2 = (f) => q('doppeldeutsch', 'website', f);
  const relativ = (t) => t
    .replace(/href="\/(datenschutz|impressum|support)\.html"/g, 'href="$1.html"')
    .replace(/href="\/"/g, 'href="../"');
  let d = relativ(lies(q2('datenschutz.html')));
  // Seit 04.10.2026 nennt das Original GitHub Pages selbst; nur einfügen, falls es fehlt.
  if (!d.includes('GitHub, Inc.')) {
    d = ersetze(d, /(verwendet keine Analyse-Tools\.<\/p>)/, `$1\n<p>${esc(GITHUB_DE)}</p>`, 'watten');
    d = ersetze(d, /<strong>Stand:<\/strong> \d+\. \w+ 2026/, `<strong>Stand:</strong> ${STAND_DE}`, 'watten');
  }
  schreib('watten/datenschutz.html', d);
  // Die Seiten verweisen auf index.html (Startseite der App-Website).
  schreib('watten/index.html', relativ(lies(q2('index.html'))));
  schreib('watten/impressum.html', relativ(lies(q2('impressum.html'))));
  schreib('watten/support.html', relativ(lies(q2('support.html'))));
  // Teilen-Link der App (seit 1.4.0): leitet je nach Gerät in den passenden Store.
  if (existsSync(q2('get.html'))) schreib('watten/get.html', lies(q2('get.html')));
}

// --- Lauf -------------------------------------------------------------------

// WELLbooked liegt nicht in jeder Umgebung als Klon vor. Fehlt die Quelle,
// bleiben die bisher erzeugten Seiten stehen, statt gelöscht zu werden.
const MIT_WELLBOOKED = existsSync(q('wellbooked', 'src', 'app', '(customer)'));
if (!MIT_WELLBOOKED) console.warn('Hinweis: Quelle wellbooked fehlt – wellbooked/*.html bleiben unverändert.');
// mahjong/spiel/ ist die Web-Kopie des Spiels (AdSense) und wird NICHT hier erzeugt: nur die drei Rechtsseiten ersetzen.
for (const f of ['datenschutz', 'impressum', 'nutzungsbedingungen']) rmSync(path.join(ROOT, 'mahjong', `${f}.html`), { force: true });
for (const o of ['swaply', 'fullrep', 'anigosha', 'fixthemix', ...(MIT_WELLBOOKED ? ['wellbooked'] : []), 'watten']) rmSync(path.join(ROOT, o), { recursive: true, force: true });

mahjong();
swaply();
watten();

await ausDaten({
  ordner: 'fullrep', app: 'FullRep', datei: q('mypeak', 'src', 'pages', 'legal', 'legalContent.js'),
  docs: [
    { key: 'privacy', datei: { de: 'datenschutz', en: 'privacy' } },
    { key: 'imprint', datei: { de: 'impressum', en: 'imprint' } },
    { key: 'terms', datei: { de: 'nutzungsbedingungen', en: 'terms' } },
    { key: 'health', datei: { de: 'gesundheit', en: 'health' } },
  ],
  anker: { de: 'Cloudflare, Inc.', en: 'Cloudflare, Inc.' },
  // Das spätere Datum gewinnt: eine neuere Fassung im App-Repo darf nicht auf STAND_DE zurückfallen.
  stand: (doc, lang, neu) => {
    const eigen = lang === 'de' ? `Stand: ${STAND_DE}` : `Last updated: ${STAND_EN}`;
    if (!neu) return doc.updated;
    return datumWert(doc.updated) > datumWert(eigen) ? doc.updated : eigen;
  },
});

// Anigosha schreibt TypeScript; esbuild entfernt die Typen.
{
  const src = q('anigosha', 'src', 'pages', 'legal', 'legalContent.ts');
  mkdirSync(TMP, { recursive: true });
  const js = path.join(TMP, 'anigosha-legal.mjs');
  const esbuild = await import('esbuild');
  await esbuild.build({ entryPoints: [src], outfile: js, format: 'esm', platform: 'node', logLevel: 'error' });
  const { LAST_UPDATED } = await import(pathToFileURL(js).href);
  await ausDaten({
    ordner: 'anigosha', app: 'Anigosha', datei: js,
    docs: [
      { key: 'privacy', datei: { de: 'datenschutz', en: 'privacy' } },
      { key: 'imprint', datei: { de: 'impressum', en: 'imprint' } },
      { key: 'terms', datei: { de: 'nutzungsbedingungen', en: 'terms' } },
      { key: 'deletion', datei: { de: 'konto-loeschen', en: 'delete-account' } },
    ],
    // Seit dem Umzug am 05.10.2026 liefert Cloudflare statt Vercel die Web-App aus.
    anker: { de: 'Cloudflare Inc. (USA)', en: 'Cloudflare Inc. (USA)' },
    // Der jüngere Stand gewinnt: Die GitHub-Ergänzung ist vom 04.10., eine
    // spätere Änderung am Original (LAST_UPDATED) darf davon nicht verdeckt werden.
    stand: (_doc, lang, neu) => `${lang === 'de' ? 'Stand' : 'Last updated'}: ${neu ? spaeter(STAND_KURZ, LAST_UPDATED) : LAST_UPDATED}`,
  });
}

// FixTheMix: TypeScript wie Anigosha, aber mit deutschen Schlüsseln
// (rechtsTexte → titel/abschnitte → titel/text). Wird hier auf die Form von
// legalDocs umgeschrieben; die Schlüssel werden dabei die von Anigosha, damit
// die Datenschutzerklärung als 'privacy' den GitHub-Absatz bekommt.
{
  const src = q('fixthemix', 'src', 'pages', 'legal', 'legalContent.ts');
  mkdirSync(TMP, { recursive: true });
  const js = path.join(TMP, 'fixthemix-legal.mjs');
  const esbuild = await import('esbuild');
  await esbuild.build({ entryPoints: [src], outfile: js, format: 'esm', platform: 'node', logLevel: 'error' });
  const { rechtsTexte, STAND } = await import(pathToFileURL(js).href);
  const SCHLUESSEL = { impressum: 'imprint', datenschutz: 'privacy', nutzung: 'terms', loeschen: 'deletion' };
  const alle = {};
  for (const [alt, neu] of Object.entries(SCHLUESSEL)) {
    alle[neu] = {};
    for (const lang of ['de', 'en']) {
      const t = rechtsTexte[alt][lang];
      let sections = t.abschnitte.map((a) => ({ heading: a.titel, body: a.text }));
      // Die Erklärung nennt ihren Stand auch im Text; der muss zum Kopf passen.
      if (neu === 'privacy') {
        const alt2 = lang === 'de' ? `Stand dieser Erklärung: ${STAND}.` : `Last updated: ${STAND}.`;
        const neu2 = lang === 'de' ? `Stand dieser Erklärung: ${spaeter(STAND_KURZ, STAND)}.` : `Last updated: ${spaeter(STAND_KURZ, STAND)}.`;
        sections = sections.map((x) => ({ ...x, body: x.body.includes(alt2) ? ersetze(x.body, alt2, neu2, `fixthemix ${lang}`) : x.body }));
        if (!sections.some((x) => x.body.includes(neu2))) throw new Error(`fixthemix ${lang}: Stand im Text nicht gefunden`);
      }
      alle[neu][lang] = { title: t.titel, sections };
    }
  }
  await ausDaten({
    ordner: 'fixthemix', app: 'FixTheMix', alle,
    docs: [
      { key: 'privacy', datei: { de: 'datenschutz', en: 'privacy' } },
      { key: 'imprint', datei: { de: 'impressum', en: 'imprint' } },
      { key: 'terms', datei: { de: 'nutzungsbedingungen', en: 'terms' } },
      { key: 'deletion', datei: { de: 'daten-loeschen', en: 'delete-data' } },
    ],
    anker: { de: 'Cloudflare (', en: 'Cloudflare (' },
    stand: (_doc, lang, neu) => `${lang === 'de' ? 'Stand' : 'Last updated'}: ${neu ? spaeter(STAND_KURZ, STAND) : STAND}`,
  });
}

if (MIT_WELLBOOKED) await wellbooked();

writeFileSync(path.join(ROOT, 'app-ads.txt'), APP_ADS);
writeFileSync(path.join(ROOT, '.nojekyll'), '');
rmSync(TMP, { recursive: true, force: true });

// --- Gegenprobe --------------------------------------------------------------

const PFLICHT = [
  'index.html', 'app-ads.txt',
  'mahjong/datenschutz.html', 'mahjong/impressum.html', 'mahjong/nutzungsbedingungen.html',
  'swaply/datenschutz.html', 'swaply/impressum.html',
  'fullrep/datenschutz.html', 'fullrep/privacy.html', 'fullrep/impressum.html', 'fullrep/imprint.html',
  'anigosha/datenschutz.html', 'anigosha/privacy.html', 'anigosha/impressum.html', 'anigosha/imprint.html',
  'anigosha/konto-loeschen.html', 'anigosha/delete-account.html',
  'fixthemix/datenschutz.html', 'fixthemix/privacy.html', 'fixthemix/impressum.html', 'fixthemix/imprint.html',
  'fixthemix/nutzungsbedingungen.html', 'fixthemix/terms.html', 'fixthemix/daten-loeschen.html', 'fixthemix/delete-data.html',
  'wellbooked/datenschutz.html', 'wellbooked/impressum.html', 'wellbooked/agb.html', 'wellbooked/kontakt.html',
  'watten/datenschutz.html', 'watten/impressum.html', 'watten/support.html', 'watten/index.html',
];
const fehler = [];
for (const f of PFLICHT) if (!existsSync(path.join(ROOT, f))) fehler.push(`fehlt: ${f}`);
if (readFileSync(path.join(ROOT, 'app-ads.txt'), 'utf8') !== APP_ADS) fehler.push('app-ads.txt weicht ab');

function htmlDateien(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    // mahjong/spiel/ ist ein Vite-Build mit eigenen Pfaden, keine erzeugte Rechtsseite.
    if (n === 'node_modules' || n.startsWith('.') || p === path.join(ROOT, 'mahjong', 'spiel')) return [];
    return statSync(p).isDirectory() ? htmlDateien(p) : n.endsWith('.html') ? [p] : [];
  });
}
for (const f of htmlDateien(ROOT)) {
  const t = readFileSync(f, 'utf8');
  const rel = path.relative(ROOT, f);
  if (t.includes('/_vercel/')) fehler.push(`${rel}: Vercel-Skript`);
  for (const [, ziel] of t.matchAll(/(?:href|src)="([^"#]*)(?:#[^"]*)?"/g)) {
    if (!ziel || /^(https?:|mailto:)/.test(ziel)) continue;
    if (ziel.startsWith('/')) { fehler.push(`${rel}: absoluter Pfad ${ziel}`); continue; }
    const p = path.resolve(path.dirname(f), ziel);
    if (!existsSync(p) || (statSync(p).isDirectory() && !existsSync(path.join(p, 'index.html')))) fehler.push(`${rel}: Verweis ins Leere ${ziel}`);
  }
  for (const u of t.matchAll(/url\("([^"]+)"\)/g)) if (!existsSync(path.resolve(path.dirname(f), u[1]))) fehler.push(`${rel}: fehlende Datei ${u[1]}`);
}
for (const f of ['mahjong/datenschutz.html', 'swaply/datenschutz.html', 'fullrep/datenschutz.html', 'fullrep/privacy.html', 'anigosha/datenschutz.html', 'anigosha/privacy.html', 'fixthemix/datenschutz.html', 'fixthemix/privacy.html', 'wellbooked/datenschutz.html', 'watten/datenschutz.html']) {
  if (existsSync(path.join(ROOT, f)) && !readFileSync(path.join(ROOT, f), 'utf8').includes('GitHub, Inc.')) fehler.push(`${f}: GitHub-Hinweis fehlt`);
}
if (fehler.length) {
  console.error('FEHLER:\n  ' + fehler.join('\n  '));
  process.exit(1);
}
console.log(`Fertig: ${htmlDateien(ROOT).length} Seiten, app-ads.txt, alle Verweise geprüft.`);
