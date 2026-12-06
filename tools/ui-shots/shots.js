// Screenshots every career tab on computer and phone from a test save. Run from the repo root: FONTS=1 node tools/ui-shots/shots.js <outdir> [fixture.json]
// usage: node shots.js <outdir> [fixture]  (run from repo root; needs PLAYWRIGHT_BROWSERS_PATH=/tmp/pwb)
const path=require('path'),fs=require('fs');
const {chromium}=require(path.resolve('node_modules/playwright'));
const out=process.argv[2]; const fx=process.argv[3]||'v107-lily-career.json';
const GAME='file://'+path.resolve('game/index.html');
const save=fs.readFileSync(path.resolve('tests/fixtures',fx),'utf8');
(async()=>{
 const b=await chromium.launch(); fs.mkdirSync(out,{recursive:true});
 for(const phone of [false,true]){
  const ctx=await b.newContext(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1440,height:1000}});
  if(!process.env.FONTS) await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto(GAME); await p.evaluate(([s,o,sub])=>{localStorage.setItem('eli-career',s);localStorage.setItem('eli-look',o);if(sub){localStorage.setItem('eli-cm-tab','train');localStorage.setItem('eli-cm-sub',sub)}},[save,process.env.LOOK||'auto',process.env.SUBTAB||'']); await p.reload(); await p.waitForTimeout(800);
  await p.locator('.mmList [data-mm="cm"]').click(); await p.waitForTimeout(600);
  for(let i=0;i<3;i++){const h=await p.evaluate(()=>{const x=document.getElementById('askSkip');if(x&&x.offsetParent){x.click();return 1}return 0});if(!h)break;await p.waitForTimeout(300)}
  for(let i=0;i<4;i++){const h=await p.evaluate(()=>{const x=document.querySelector('#cmStory [data-act=recapok],#cmStory [data-act=storyok],#cmStory [data-act=choice]');if(x&&x.offsetParent){x.click();return 1}return 0});if(!h)break;await p.waitForTimeout(300)}
  const tabs=await p.evaluate(()=>[...document.querySelectorAll('#cmRoot [data-act=tab]')].map(t=>t.dataset.v).filter((v,i,a)=>a.indexOf(v)==i));
  console.log(phone?'phone':'desk',tabs.join(','));
  for(const t of tabs){
   const el=p.locator('#cmRoot [data-act=tab][data-v='+t+']').filter({visible:true}); if(!await el.count())continue;
   await (phone?el.first().tap({timeout:5000}):el.first().click({timeout:5000})).catch(e=>console.log('skip',t)); await p.waitForTimeout(400);
   await p.screenshot({path:`${out}/${phone?'phone':'desk'}-${t}.png`});
  }
  console.log('errors',errs);
 }
 await b.close();
})();
