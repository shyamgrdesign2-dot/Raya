import assert from 'node:assert/strict';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {dirname, join} from 'node:path';
const workshop = join(dirname(fileURLToPath(import.meta.url)), '..');
const {PUPPETEER_CORE, CHROME} = process.env;
if (!PUPPETEER_CORE || !CHROME) throw new Error('Set PUPPETEER_CORE and CHROME from build/qa/HARNESS.md.');
const {default: puppeteer} = await import(pathToFileURL(PUPPETEER_CORE).href);
const browser = await puppeteer.launch({executablePath:CHROME, headless:true, args:['--disable-gpu']});
const page = await browser.newPage();
const errors=[];
page.on('pageerror', error=>errors.push(error.message));
await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
async function open(file, theme, width) {
  await page.setViewport({width, height:width===390?844:1000});
  await page.goto(pathToFileURL(join(workshop,'specimens',file)).href + '?theme=' + theme, {waitUntil:'load'});
  await page.evaluate(() => document.fonts.ready);
}
async function capture(selector, name){
  await page.$eval(selector, el=>{el.scrollIntoView({block:'start'});window.scrollBy(0,-88);});
  await page.evaluate(()=>Promise.resolve());
  await page.screenshot({path:join(workshop,'shots',name+'.png')});
}
try{
  for(const width of [1440,390]){
    for(const theme of ['light','dark']){
      await open('c2-inputs.html',theme,width);
      const range = '#p7 [data-date="range"]';
      assert.equal(await page.$$eval(range+' .cal-month', els=>els.length),2);
      const initial=await page.$eval(range+' input', el=>el.value);
      await page.click(range+' [data-preset="2"]');
      assert.equal(await page.$eval(range+' input', el=>el.value),initial);
      await page.click(range+' [data-apply]');
      assert.equal(await page.$eval(range+' input', el=>el.value),'1 Jan 2027 to 31 Jan 2027');
      assert.equal(await page.$eval('#p7 [data-date="single"]:not([data-disabled-days=""]) .day[aria-label="Friday, 8 January 2027"]', el=>el.disabled), true);
      const month='#p7 [data-date="month"]';
      await page.click(month+' [data-screen="years"]');
      assert.equal(await page.$$eval(month+' [data-year]', els=>els.length),12);
      await page.click(month+' [data-year="2027"]');
      await page.click(month+' [data-month="1"]');
      assert.equal(await page.$eval(month+' input', el=>el.value),'February 2027');
      const single='#p7 [data-date="single"]:not(.open) input';
      const trigger=await page.$(single);
      await trigger.focus();
      await trigger.type('18/01/2027');
      await trigger.press('Enter');
      assert.equal(await trigger.evaluate(el=>el.value),'18 Jan 2027');
      await trigger.press('ArrowDown');
      assert.match(await page.evaluate(()=>document.activeElement.className),/day/);
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-haspopup')),'dialog');
      await capture(range, `c2-picker-${width}-${theme}`);

      await open('c4-overlays.html',theme,width);
      await page.click('#openDiscardBtn');
      const confirm='.dlg-wrap [role="alertdialog"]';
      assert.equal(await page.$eval(confirm+' .dlg-head h3',el=>el.textContent),'Discard changes?');
      assert.equal(await page.evaluate(()=>document.activeElement.textContent.trim()),'Keep editing');
      await page.screenshot({path:join(workshop,'shots',`c4-confirm-${width}-${theme}.png`)});
      await page.click(confirm+' [data-cfclose]');
      await page.waitForFunction(()=>!document.querySelector('.dlg-wrap'));
      assert.equal(await page.evaluate(()=>document.activeElement.id),'openDiscardBtn');
      await open('c1-actions.html', theme, width);
      await page.click('#applyBtn');
      await page.waitForSelector('#aiUndoTime');
      assert.equal(await page.$eval('#aiUndoTime', el => el.matches('.cta-tag') && /[0-9]+s/.test(el.textContent)), true);
      await capture('#aiCard', `c1-receipt-${width}-${theme}`);
      await page.click('#aiCtas [data-act="undo"]');
      await page.waitForSelector('#applyBtn');
      await page.click('#askMain');
      await page.waitForFunction(() => document.activeElement.id === 'askInput');
      const composer = await page.$('#composer');
      const frame = await composer.boundingBox();
      await page.mouse.click(frame.x + 8, frame.y + 8);
      assert.equal(await page.evaluate(() => document.activeElement.id), 'askInput');
      assert.equal(await composer.evaluate(el => el.matches(':focus-within')), true);
      await page.click('#askMode [data-compose-mode="ask"]');
      assert.equal(await composer.evaluate(el => el.dataset.composeMode), 'ask');
      await page.focus('#teammateButton');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      assert.equal(await page.$eval('#teammateName', el => el.textContent), 'Priya');
      await composer.screenshot({path:join(workshop,'shots',`c1-composer-${width}-${theme}.png`)});
      await page.click('#micBtn');
      assert.equal(await page.$eval('#composer', el => el.hasAttribute('data-recording')), true);
      assert.equal(await page.$eval('#sendBtn', el => el.disabled), true);
      await composer.screenshot({path:join(workshop,'shots',`c1-recording-${width}-${theme}.png`)});
      await page.click('#micBtn');
      await page.waitForFunction(() => !document.querySelector('#sendBtn').disabled);
      assert.match(await page.$eval('#askInput', el => el.value), /Draft a recap/);

      await open('c8-agentic.html', theme, width);
      const ref = '#chg-live .evq [data-inline-ref]';
      await page.focus(ref);
      await page.waitForSelector('.citation-preview.open');
      const badge = await page.$eval(ref, el => ({
        text:el.textContent, border:getComputedStyle(el).borderWidth,
        height:el.getBoundingClientRect().height,
      }));
      assert.deepEqual(badge,{text:'1',border:'0px',height:17});
      assert.equal(await page.$eval('.citation-preview.open', el => getComputedStyle(el, '::before').width), '12px');
      await capture('#chg-live .evq', `c8-citation-${width}-${theme}`);
      await page.click(ref);
      await page.waitForSelector('#citationSource[open]');
      assert.match(await page.$eval('#citationSource', el => el.textContent), /Procurement needs until 7 Jan/);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#citationSource').open);
      assert.equal(await page.evaluate(() => document.activeElement.matches('[data-inline-ref]')),true);
      const pending = '#s-aiv .props-stacked .sgc';
      assert.equal(await page.$eval(pending, el => {
        const chip = el.getBoundingClientRect();
        const tile = el.closest('.cell').getBoundingClientRect();
        return chip.left - tile.left >= 4 && tile.right - chip.right >= 4;
      }), true, 'The suggestion and its focus ring stay inside the Pending tile.');
      assert.equal(await page.$eval('#chg-live .footer-provenance .prv', el => getComputedStyle(el, '::before').content), 'none');
      await page.$eval(pending, el => { el.scrollIntoView({block:'center'}); });
      await page.focus(pending + ' .ib');
      await page.screenshot({path:join(workshop,'shots',`c8-suggestion-${width}-${theme}.png`)});
      await open('index.html', theme, width);
      await page.screenshot({path:join(workshop,'shots',`index-rules-${width}-${theme}.png`)});
      console.log(`Date, dialog, receipt, composer and citation interactions pass at ${width} in ${theme}.`);
    }
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
