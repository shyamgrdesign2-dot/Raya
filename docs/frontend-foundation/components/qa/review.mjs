import { readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const workshop = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const specimens = join(workshop, 'specimens');
const shots = join(workshop, 'shots');
const { PUPPETEER_CORE, CHROME } = process.env;
if (!PUPPETEER_CORE || !CHROME) throw new Error('Set PUPPETEER_CORE and CHROME from build/qa/HARNESS.md.');

const { default: puppeteer } = await import(pathToFileURL(PUPPETEER_CORE).href);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 30000, args: ['--disable-gpu'] });
const page = await browser.newPage();
const cases = [];
let errors = [];
page.on('pageerror', error => errors.push(error.message));
await page.setRequestInterception(true);
page.on('request', request => /^https?:/.test(request.url()) ? request.abort() : request.continue());
page.on('requestfailed', request => {
  if (request.url().startsWith('file:')) errors.push(request.failure().errorText + ' ' + request.url());
});
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
const requested = process.argv.find(arg => arg.startsWith('--clusters='))?.split('=')[1].split(',');
const files = (await readdir(specimens)).filter(file => /^c[1-8]-.*\.html$/.test(file) && (!requested || requested.includes(file.slice(0,2))));
const visualOnly = process.argv.includes('--visual');
const report = join(workshop, 'qa', visualOnly ? 'layout-visual-results.json' : requested ? `layout-results-${requested.join('-')}.json` : 'layout-results.json');
const widths = visualOnly ? [1440, 390] : process.argv.includes('--trace') ? [390] : [1440, 1280, 1024, 390];
const clipSelector = '.sr, .sr-only, .visually-hidden, .tip, [role="tooltip"]';

function inspect(ignored) {
  const visible = node => {
    let el = node;
    if (el.closest(ignored) || !el.getClientRects().length) return false;
    while (el && el !== document.body) {
      const bounds = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (style.visibility !== 'visible' || Number(style.opacity) < .05 || bounds.width < 2 || bounds.height < 2) return false;
      el = el.parentElement;
    }
    return true;
  };
  const label = el => {
    const name = el.getAttribute('aria-label') || el.textContent.replace(/\s+/g, ' ').trim();
    return [el.localName, el.id && '#' + el.id, ...el.classList, name.slice(0, 55)].filter(Boolean).join(' ');
  };
  const controls = [...document.querySelectorAll('button, [role="button"], [role="tab"], a[href]')].filter(visible);
  const clipped = [];
  const wrapped = [];
  const overlaps = [];
  const textBoxes = [];
  const controlsByParent = new Map();
  for (const el of controls) {
    const group = controlsByParent.get(el.parentElement) || [];
    group.push([el, el.getBoundingClientRect()]);
    controlsByParent.set(el.parentElement, group);
  }
  const textNodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (textNodes.nextNode()) {
    const text = textNodes.currentNode;
    const owner = text.parentElement;
    if (!text.textContent.trim() || !visible(owner)) continue;
    const control = owner.closest('button, [role="button"], [role="tab"], a[href]');
    const range = document.createRange();
    range.selectNodeContents(text);
    const rects = [...range.getClientRects()].filter(rect => rect.width && rect.height);
    if (control && rects.length > 1 && !control.matches('.ev-q, .row-open, .bcard')) wrapped.push(label(control));
    const tooltipFixture = control?.matches('.nav-row[data-tip]') && owner.closest('.nav-label.fade');
    if (control && !tooltipFixture && rects.some(rect => {
      const own = control.getBoundingClientRect();
      return rect.left < own.left - 3 || rect.right > own.right + 3 || rect.top < own.top - 3 || rect.bottom > own.bottom + 3;
    })) clipped.push(label(control));
    if (!control && rects.length === 1) textBoxes.push([owner, rects[0]]);
  }
  // The same data label may also be a button or live receipt. Only compare text and controls
  // on the same row. Tooltip text and narrow-screen scrollers retain their own bounds.
  for (const [owner, rect] of textBoxes) {
    const parent = owner.parentElement;
    if (parent.getBoundingClientRect().height > 115 || getComputedStyle(parent).display === 'contents') continue;
    for (const [control, candidate] of controlsByParent.get(parent) || []) {
      if (parent !== control.parentElement || owner === control || owner.contains(control)) continue;
      const inline = Math.min(rect.right, candidate.right) - Math.max(rect.left, candidate.left);
      const block = Math.min(rect.bottom, candidate.bottom) - Math.max(rect.top, candidate.top);
      if (inline > 2 && block > 2) overlaps.push([label(owner), label(control)]);
    }
  }
  const unique = values => [...new Set(values)];
  const background = getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
  const loadedFonts = [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family);
  const overflow = document.documentElement.scrollWidth - innerWidth;
  const overflowElements = overflow > 0 ? [...document.querySelectorAll('body *')].filter(el => {
    if (!(el instanceof HTMLElement) || !visible(el) || el.getBoundingClientRect().right <= innerWidth + 2) return false;
    for (let ancestor = el.parentElement; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
      if (['auto','scroll','hidden','clip'].includes(getComputedStyle(ancestor).overflowX) && ancestor.getBoundingClientRect().right <= innerWidth + 2) return false;
    }
    return true;
  }).map(el => [Math.round(el.getBoundingClientRect().right), label(el)]).sort((a,b) => b[0] - a[0]).slice(0,12) : [];
  return {
    background,
    controls: controls.length,
    clipped: unique(clipped),
    wrapped: unique(wrapped),
    overlaps,
    overflow,
    overflowElements,
    loadedFonts,
    rawMarkup: /\b(?:aria-label|tabindex|class)=["']/.test(document.body.innerText),
  };
}

try {
  for (const file of files) {
    for (const width of widths) {
      for (const theme of ['light', 'dark']) {
        errors = [];
        await page.setViewport({ width, height: width === 390 ? 844 : 1000 });
        const url = new URL(pathToFileURL(join(specimens, file)));
        url.searchParams.set('theme', theme);
        url.searchParams.set('motion', 'reduce');
        await page.goto(url.href, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        const result = await page.evaluate(inspect, clipSelector);
        cases.push({ file, width, theme, ...result, errors });
        if (process.argv.includes('--shots') && (width === 1440 || width === 390)) {
          await page.screenshot({ path: join(shots, file.replace('.html', '') + '-rules-' + width + '-' + theme + '.png') });
        }
      }
    }
    await writeFile(report, JSON.stringify(cases, null, 2) + '\n');
  }
} finally {
  await browser.close();
}
for (const result of cases.filter(item => item.theme === 'light')) {
  const { file, width, clipped, wrapped, overlaps, overflow, errors } = result;
  if (overflow || clipped.length || wrapped.length || overlaps.length || errors.length) {
    console.log(file, width, `overflow=${overflow}, clipped=${clipped.length}, wrapped=${wrapped.length}, overlap=${overlaps.length}`, errors.join(' | '));
  }
}
const failures = cases.filter(item => item.overflow || item.rawMarkup || item.errors.length || item.clipped.length || item.wrapped.length || item.overlaps.length);
console.log(`${cases.length} viewport and theme cases, ${failures.length} with a layout or runtime finding.`);
if (failures.length) process.exitCode = 1;
