// Screenshots the Simulator, a match in progress and the results screen. Run from the repo root:
//   FONTS=1 node tools/ui-shots/match.js <outdir> [phone]
const path=require('path'),fs=require('fs');
const {chromium}=require(path.resolve('node_modules/playwright'));
const out=process.argv[2], phone=process.argv[3]==='phone';
const GAME='file://'+path.resolve('game/index.html');
(async()=>{
 const b=await chromium.launch(); fs.mkdirSync(out,{recursive:true});
 const ctx=await b.newContext(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:1000}});
 if(!process.env.FONTS) await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
 const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 const tag=phone?'phone':'desk';
 await p.goto(GAME); await p.waitForTimeout(1000);
 await p.evaluate(()=>{ if(document.getElementById('menu').hidden) document.getElementById('menuBtn').click(); });
 await p.locator('.mmList [data-mm=sim]').click().catch(()=>{}); await p.waitForTimeout(600);
 await p.screenshot({path:`${out}/${tag}-sim-setup.png`});
 await p.locator('#play').click(); await p.waitForTimeout(6000);
 await p.screenshot({path:`${out}/${tag}-match-a.png`});
 await p.waitForTimeout(9000);
 await p.screenshot({path:`${out}/${tag}-match-b.png`});
 const skip=p.locator('#skip'); if(await skip.count()&&await skip.isVisible()){await skip.click(); await p.waitForTimeout(1500);}
 await p.screenshot({path:`${out}/${tag}-match-end.png`});
 console.log('errors',errs); await b.close();
})();
