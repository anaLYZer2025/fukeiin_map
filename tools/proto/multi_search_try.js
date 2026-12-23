#!/usr/bin/env node
/* 試作の検索をその場で試す：node tools/proto/multi_search_try.js "紫陽花 蝶" … [--json out.json] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), a = process.argv.slice(2), ji = a.indexOf('--json'), out = ji < 0 ? null : a.splice(ji, 2)[1];
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('function viewJapan(){', 'window.__EV=s=>eval(s);\nfunction viewJapan(){');
  await p.route(/.*/, r => { const u = new URL(r.request().url()); if (u.hostname !== 't.local') return r.abort(); const f = path.join(ROOT, u.pathname); return u.pathname === '/' ? r.fulfill({ body: html, contentType: 'text/html' }) : fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
  await p.goto('http://t.local/'); await p.waitForFunction(() => window.__EV);
  await p.evaluate(s => { window.__EV(s); }, fs.readFileSync(path.join(__dirname, 'multi_search.js'), 'utf8'));
  const res = await p.evaluate(qs => window.__EV('(qs=>{const N={};for(const k in DATA)DATA[k].forEach(o=>N[o.id]=o.n+"（"+(o.a.match(/^.{2,3}?[都道府県]/)||[""])[0]+"）");return qs.map(q=>{const r=multiSearch(q);return{q,how:r.how,ws:(r.ws||[]).map(x=>[x.w,x.kind,x.ids.size]),groups:r.groups.map(g=>({t:g.t,n:g.ids.length,ids:g.ids,ex:g.ids.slice(0,6).map(i=>N[i])}))}})})')(qs), a);
  if (out) fs.writeFileSync(out, JSON.stringify(res));
  for (const r of res) console.log(`${r.q}　[${r.how}]　${r.ws.map(w => w.join(':')).join(' ')}\n` + r.groups.map(g => `   ${g.t} ${g.n}件　${g.ex.join('・')}`).join('\n'));
  await b.close();
})();
