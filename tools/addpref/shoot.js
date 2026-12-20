// node shoot.js OUT PREF REGION 'id:name,id:name,...' MOTIFQ
const {chromium}=require('playwright');
const [OUT,PREF,REGION,CARDS,MQ]=process.argv.slice(2);require('fs').mkdirSync(OUT,{recursive:true});
const cards=CARDS.split(',').map(x=>x.split(':'));
(async()=>{const b=await chromium.launch();const U='http://localhost:8765/index.html';
for(const sc of ['light','dark']){
 let ctx=await b.newContext({viewport:{width:360,height:740},deviceScaleFactor:2,isMobile:true,hasTouch:true,colorScheme:sc,locale:'ja-JP'});
 await ctx.addInitScript(()=>{localStorage.setItem('fukeiin-hint-v1','1')});
 let p=await ctx.newPage();await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto(U+'#pref-'+PREF);await p.waitForTimeout(2000);await p.screenshot({path:`${OUT}/sp_01_map_${sc}.png`});
 await p.evaluate(()=>document.querySelector('.pane').scrollIntoView());await p.waitForTimeout(300);await p.screenshot({path:`${OUT}/sp_02_list_${sc}.png`});
 await p.getByRole('button',{name:'定番局',exact:true}).first().click();await p.waitForTimeout(800);await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:`${OUT}/sp_03_teiban_${sc}.png`});
 await p.getByRole('button',{name:'定番局',exact:true}).first().click();await p.waitForTimeout(500);
 let k=4;for(const [id,n] of cards){
  await p.goto(U+'#pref-'+PREF);await p.waitForTimeout(1500);
  await p.locator(`#side button[data-id="${id}"]`).first().scrollIntoViewIfNeeded();await p.locator(`#side button[data-id="${id}"]`).first().click();await p.waitForTimeout(2500);
  await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:`${OUT}/sp_0${k++}_card_${n}_${sc}.png`});}
 await p.goto(U+'#pref-'+PREF);await p.waitForTimeout(1500);
 await p.getByRole('tab',{name:'図案で探す'}).click();await p.locator('input').first().fill(MQ);await p.keyboard.press('Enter');await p.waitForTimeout(1500);
 await p.evaluate(()=>document.querySelector('.pane').scrollIntoView());await p.screenshot({path:`${OUT}/sp_0${k}_search_${sc}.png`});
 console.log(sc,MQ,(await p.locator('#side').innerText()).match(/.*件.*/g)?.slice(0,3));
 await ctx.close();
 ctx=await b.newContext({viewport:{width:1440,height:900},colorScheme:sc,locale:'ja-JP'});await ctx.addInitScript(()=>{localStorage.setItem('fukeiin-hint-v1','1')});
 p=await ctx.newPage();await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto(U+'#pref-'+PREF);await p.waitForTimeout(2000);await p.screenshot({path:`${OUT}/pc_01_pref_${sc}.png`,fullPage:true});
 const [id0,n0]=cards[0];
 await p.locator(`#side button[data-id="${id0}"]`).first().scrollIntoViewIfNeeded();await p.locator(`#side button[data-id="${id0}"]`).first().click();await p.waitForTimeout(2500);await p.screenshot({path:`${OUT}/pc_02_card_${n0}_${sc}.png`,fullPage:true});
 await p.goto(U+'#region-'+REGION);await p.waitForTimeout(2000);await p.screenshot({path:`${OUT}/pc_03_region_${sc}.png`,fullPage:true});
 await ctx.close();
}
await b.close()})();
