import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repo = new URL('../../../../../', import.meta.url);
const harness = process.env.PUPPETEER_CORE
  ? pathToFileURL(resolve(process.env.PUPPETEER_CORE))
  : new URL('node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js', repo);
const { default: puppeteer } = await import(harness.href);
const path = fileURLToPath(new URL('../../prototypes/chat-v2.html', import.meta.url));
const out = process.argv[2]
  ? resolve(process.argv[2])
  : fileURLToPath(new URL('../shots/round-three/', import.meta.url));
mkdirSync(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, args:['--disable-gpu']});
const url=pathToFileURL(path).href;
const errors=[];
const violations=[];
try {
  const control=await browser.newPage();
  await control.goto(url);
  const scenes=await control.$$eval('#scenes option', options=>options.map(option=>option.value));
  await control.close();
  const destinations = scenes.map(state=>({name:state,state}));
  destinations.push(
    {name:'side-panel',state:'pending',extra:'&surface=panel'},
    ...['pending','applied','error','partial'].map(state=>({name:'gallery-'+state,state:'pending',extra:'&view=gallery&cardState='+state})),
    {name:'states',state:'pending',extra:'&view=states'},
  );
  const captures=new Set(['pending','applied','completed','expanded','running','error','partial','email','side-panel','home','focus','attach-menu','agent-menu','mention','attachments','recording','talk','denied','queued','working','idle','typing','slash','attaching','transcribing','states','gallery-pending','gallery-applied','gallery-error','gallery-partial']);
  let evaluated=0;
  for(const [theme,width] of ['light','dark'].flatMap(theme=>[1440,1280,1024,390].map(width=>[theme,width]))) {
    const page=await browser.newPage();
    page.on('pageerror',error=>errors.push(String(error)));
    await page.setViewport({width,height:width===390?844:1000});
    for (const {name,state,extra} of destinations) {
      await page.goto(url+`?theme=${theme}&state=${state}${extra||''}`,{waitUntil:'domcontentloaded'});
      await page.evaluate(()=>document.fonts.ready);
      const result=await page.evaluate(()=>{
        const shown=elements=>elements.filter(element=>element.checkVisibility());
        const buttons=shown([...document.querySelectorAll('button')]);
        const controls=buttons.map(button=>({button,rect:button.getBoundingClientRect()}));
        const clip=buttons.filter(b=>b.scrollWidth-b.clientWidth>2).map(b=>b.textContent.trim()||b.getAttribute('aria-label'));
        const collision=[];
        controls.forEach(({button,rect},i)=>controls.slice(i+1).forEach(({button:other,rect:o})=>{
          if (button.contains(other)||other.contains(button)||button.closest('.menu')!==other.closest('.menu')) return;
          const overlap=Math.min(rect.right,o.right)-Math.max(rect.left,o.left)>2 && Math.min(rect.bottom,o.bottom)-Math.max(rect.top,o.top)>2;
          if(overlap && button.parentElement===other.parentElement) collision.push([button.textContent.trim(),other.textContent.trim()]);
        }));
        const empty=shown([...document.querySelectorAll('.card-body,.conversation,.turn')]).filter(el=>el.children.length===0||!el.innerText.trim()).length;
        const table=shown([...document.querySelectorAll('.field-table')]).filter(table=>{
          const head=table.tHead.rows[0];
          if(head.cells.length!==5) return true;
          return [...table.tBodies[0].rows].some(row=>{
            if(row.cells.length!==5) return true;
            const current=row.cells[2].getBoundingClientRect(), proposed=row.cells[3].getBoundingClientRect();
            return Math.abs(current.top-proposed.top)>1 || current.right>proposed.left+1;
          });
        }).length;
        return {width:document.documentElement.scrollWidth,clip,collision,empty,table,raw:/\b(?:aria-[a-z-]+|data-[a-z-]+)=["']/.test(document.body.innerText), loader:!!window.RayaLoader};
      });
      evaluated++;
      if(result.width>width || result.clip.length || result.collision.length || result.empty || result.table || result.raw || !result.loader) violations.push({name,theme,width,...result});
      if(captures.has(name)&&[1440,390].includes(width)) await page.screenshot({path:`${out}/${name}-${theme}-${width}.png`,fullPage:name!=='states'});
    }
    await page.close();
    console.log('Finished',theme,width);
  }
  const page=await browser.newPage();
  await page.setViewport({width:1440,height:1000});
  const get = selector => page.$eval(selector,element=>element.innerText);
  const click = selector=>page.click(selector);
  const ok=(predicate,message)=>{if(!predicate) throw new Error(message)};
  await page.goto(url+'?state=pending');
  await click('[data-action=toggle-steps]');
  ok(await page.$eval('#work-detail',element=>!element.hidden),'Step reveal');
  await click('[data-action=toggle-steps]');
  await click('[data-action=like]');
  ok(await page.$eval('[data-action=like]',e=>e.getAttribute('aria-pressed'))==='true','Like active');
  await click('[data-action=dislike]');
  ok(await page.$eval('[data-action=like]',e=>e.getAttribute('aria-pressed'))==='false','Feedback is exclusive');
  await click('[data-action=apply]');
  await page.waitForSelector('[data-action=undo]');
  await click('[data-action=undo]');
  ok((await get('.card-titleline')).includes('Review'),'Undo restores review status');
  await page.type('#draft','Follow up tomorrow');
  await click('[data-action=dock]');
  await click('[data-action=expand]');
  ok(await page.$eval('#draft',el=>el.value)==='Follow up tomorrow','Surface change retains draft');
  await click('[data-action=menu][data-kind=attach]');
  await page.keyboard.press('Escape');
  ok(await page.$eval('#menu',e=>e.hidden),'Escape closes attachment menu');
  await page.goto(url+'?state=running');
  await page.type('#draft','Queue this');
  await page.keyboard.press('Enter');
  ok((await get('#queue-line')).includes('Queue this'),'Queue retains draft');
  await click('[data-action=stop]');
  ok((await get('.status')).includes('Stopped'),'Stop terminates run');
  await page.goto(url+'?state=recording');
  ok(await page.$eval('#composer-controls',el=>el.hidden),'Recording owns the composer footer');
  await click('[data-action=voice-pause]');
  ok((await get('#voice')).includes('Paused'),'Pause recording');
  await click('[data-action=voice-pause]');
  await page.waitForFunction(()=>document.querySelector('#voice-interim').textContent.length>12);
  await click('[data-action=voice-done]');
  ok((await page.$eval('#draft',e=>e.value)).length>12,'Dictation fills draft');
  writeFileSync(out+'/layout.json',JSON.stringify({evaluated,violations,errors},null,2));
  console.log(JSON.stringify({evaluated,violations:violations.length,errors,interactions:'pass'}));
  if (violations.length || errors.length) process.exitCode=1;
} finally {await browser.close();}
