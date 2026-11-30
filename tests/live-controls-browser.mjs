const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
import assert from 'node:assert/strict';
const baseURL = process.env.MELLO_URL || 'http://127.0.0.1:5203';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || undefined,args:['--autoplay-policy=no-user-gesture-required']});
try {
const page=await browser.newPage({viewport:{width:1280,height:1000}}), errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{if(!localStorage.getItem('mello-session-v1'))localStorage.setItem('mello-session-v1',JSON.stringify({tempo:180,arp:true,drums:true,bass:true,loopBars:[2,1,2,1],loop:[0,null,3,4]}));});
await page.route('**/src/app.js',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text())+'\nwindow.__transport=()=>({step, nextStep, generation, slot, slotBar, activeDegree, now:engine.context?.currentTime, voices:[...engine.voices].map(v=>({layer:v.layer,when:v.when,releaseAt:v.releaseAt})), state:structuredClone(state)});'});});
await page.goto(baseURL);
assert.equal(await page.locator('button[data-drum]').count(),64);
await page.locator('#play').click();
await page.waitForFunction(()=>window.__transport().slot===1);
for(const action of [()=>page.selectOption('#rate','32'),()=>page.selectOption('#rate','1'),()=>page.selectOption('#rate','8'),()=>page.selectOption('#pattern','down'),()=>page.click('[data-octaves="3"]'),()=>page.click('#arp-toggle'),()=>page.click('#arp-toggle'),()=>page.locator('[data-drum="kick"][data-step="1"]').click()]) {
 const before=await page.evaluate(()=>window.__transport());await action();const after=await page.evaluate(()=>window.__transport());
 assert.equal(after.generation,before.generation,'transport generation changed');assert(after.step>=before.step,'step rewound');assert.equal(after.slot,1,'rest slot lost');
}
assert.equal(await page.inputValue('#drumPattern'),'custom');
await page.waitForFunction(()=>window.__transport().slot===2);
for (const [id, value] of [['rate','1'], ['rate','32'], ['arp-toggle',null], ['arp-toggle',null]]) {
 const result=await page.evaluate(({id,value})=>{
  const before=window.__transport(), control=document.getElementById(id);
  if(value===null) control.click();
  else {control.value=value;control.dispatchEvent(new Event('change'));}
  return {before,after:window.__transport()};
 },{id,value});
 for (const key of ['step','nextStep','generation','slot','slotBar']) assert.equal(result.after[key],result.before[key],key+' changed during an arp edit');
 assert.equal(result.after.voices.filter(v=>v.layer==='bass').length,result.before.voices.filter(v=>v.layer==='bass').length,'bass retriggered');
}
await page.locator('#stop').click();
const hat=page.locator('[data-drum="hat"][data-step="1"]');
for(const status of ['closed','open','off']){await hat.click();assert.match(await hat.getAttribute('aria-label'),new RegExp(status+'$'));}
const custom=await page.evaluate(()=>JSON.parse(localStorage.getItem('mello-session-v1')).customRhythm);
await page.selectOption('#drumPattern','fourfloor');await page.selectOption('#drumPattern','custom');
assert.deepEqual((await page.evaluate(()=>window.__transport())).state.customRhythm,custom);
await page.reload();await page.waitForFunction(()=>window.__transport);assert.deepEqual((await page.evaluate(()=>window.__transport())).state.customRhythm,custom);
await page.locator('[data-drum="kick"][data-step="1"]').focus();const before=await page.locator('[data-drum="kick"][data-step="1"]').getAttribute('aria-pressed');await page.keyboard.press('Space');assert.notEqual(await page.locator('[data-drum="kick"][data-step="1"]').getAttribute('aria-pressed'),before);
if(process.env.SCREENSHOT_DIR) await page.screenshot({path:process.env.SCREENSHOT_DIR+'/mello-live-desktop.png',fullPage:true});
await page.setViewportSize({width:390,height:844});
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflows on mobile');
await page.locator('[data-drum="clap"][data-step="15"]').click();
if(process.env.SCREENSHOT_DIR) await page.screenshot({path:process.env.SCREENSHOT_DIR+'/mello-live-mobile.png',fullPage:true});
assert.deepEqual(errors,[]);
console.log('PASS: arp rate/direction/octaves/toggle and rhythm edits preserve transport through a rest; custom hats, keyboard, persistence, preset recall, mobile scrolling.');
// Render all existing and custom audio checks in the same real browser.
await page.goto(baseURL + '/tests/audio-browser.html');
await page.getByRole('button').click();
await page.waitForFunction(()=>document.querySelector('#result').textContent.includes('checks passed')||document.querySelector('#result').textContent.includes('FAIL'),{},{timeout:120000});
console.log((await page.locator('#result').textContent()).split('\n').at(-1));
assert(!((await page.locator('#result').textContent()).includes('FAIL')));
}finally{await browser.close();}
