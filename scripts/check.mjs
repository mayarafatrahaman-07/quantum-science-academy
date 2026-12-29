/* Quick health check of the whole site. Run with: npm run check */
import fs from 'node:fs';
import path from 'node:path';
const pages=['index','about','callback','contact','course-catalog','courses','download-app','faculty','learning-hub','login','offline','performance','practice-test','quantum-ai','study-studio','wb-class-xi','concept-lab','formula-vault','app','subject','privacy','404'].map(p=>p+'.html');
let fail=0,files=0; const bad=m=>{console.error('FAIL',m);fail++}, read=f=>fs.readFileSync(f,'utf8'), ids={};
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
// exact file names, because Windows forgives a wrong capital letter and online hosts do not
const real=new Set([...walk('assets'),...fs.readdirSync('.').filter(f=>fs.statSync(f).isFile())].map(f=>f.replaceAll('\\','/'))), there=f=>real.has(f);
for(const p of pages) if(there(p)) ids[p]=new Set([...read(p).matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]));
for(const p of pages){
  if(!there(p)){bad('missing '+p);continue}
  const html=read(p), local=u=>u&&!/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|data:)/i.test(u);
  // every local file a page points to must exist, and so must every #section it links to
  const refs=[...html.matchAll(/\s(?:src|href|poster)="([^"]*)"/g)].map(m=>m[1]).concat([...html.matchAll(/\ssrcset="([^"]*)"/g)].flatMap(m=>m[1].split(',').map(x=>x.trim().split(/\s+/)[0])));
  for(const film of html.matchAll(/data-(?:film|opening)="([^"]+)"/g)) for(const e of ['.webm','.mp4','.webp','-phone.webm','-phone.mp4','-phone.webp']) refs.push(film[1]+e);
  for(const ref of new Set(refs)){
    const [file,hash]=ref.split('?')[0].split('#'), target=local(ref)?(file.replace(/^\//,'')||'index.html'):ref.startsWith('#')?p:null; if(!target)continue; files++;
    if(!there(target)) bad(p+' -> '+ref); else if((hash??(ref.startsWith('#')?ref.slice(1):''))&&ids[target]&&!ids[target].has((hash??ref.slice(1)))) bad(p+' -> '+ref+' (no such section)');
  }
  const seen=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]), twice=seen.filter((x,i)=>seen.indexOf(x)!==i); if(twice.length) bad(p+' uses an id twice: '+twice.join(', '));
  if(!/<h1[\s>]/.test(html)) bad(p+' has no main heading');
  for(const img of html.matchAll(/<img\b[^>]*>/g)) if(!/\salt=/.test(img[0])) bad(p+' has a picture without alt text');
}
const home=read('index.html');
for(const id of ['home','features','courses','fee-structure','faculty','results','testimonials','faq','callback-cta','wall','toast']) if(!home.includes(`id="${id}"`)) bad('index.html lost #'+id);
// the opening film: the gate in the head of the page knows it by the name of its files
const opening=(home.match(/data-opening="[^"]*\/([^"/]+)"/)||[])[1]; if(!opening||home.split(`"${opening}"`).length!==4) bad('index.html: the gate and data-opening name different films');
// the installed app: its icons, pictures and shortcuts
const app=JSON.parse(read('manifest.webmanifest'));
for(const u of [app.start_url,...app.icons.map(i=>i.src),...(app.screenshots||[]).map(s=>s.src),...(app.shortcuts||[]).map(s=>s.url)]){ files++; if(!there(u.split(/[?#]/)[0].replace(/^\//,''))) bad('manifest.webmanifest -> '+u); }
// the offline list: every file exists, and nothing heavy is stored in advance
const sw=read('service-worker.js'), core=[...sw.slice(sw.indexOf('const CORE'),sw.indexOf('];')).matchAll(/'(\/[^']*)'/g)].map(m=>m[1]);
let weight=0; for(const f of core){ if(f==='/')continue; if(!there(f.slice(1))) bad('service-worker.js -> '+f); else weight+=fs.statSync('.'+f).size; if(/vendor|\/scene\/.*\.js|\.(mp4|webm)$|models/.test(f)) bad('service-worker.js stores a 3D file or video: '+f); }
// pictures, films and scripts named inside the scripts and styles that the pages load
const used=new Set(pages.flatMap(p=>[...read(p).matchAll(/\s(?:src|href)="\/?(assets\/[^"?#]+\.(?:js|css))/g)].map(m=>m[1])));
for(const f of used) if(there(f)) for(const m of read(f).matchAll(/['"`(]\/?((?:assets\/|\.\.\/|\.\/)[\w./-]+\.(?:js|css|webp|png|jpg|svg|woff2|mp4|webm|json))['"`)?#]/g)){ const to=m[1].startsWith('assets/')?m[1]:path.posix.join(path.posix.dirname(f),m[1]); files++; if(!there(to)) bad(f+' -> '+m[1]); }
// keys never belong in the website
for(const f of [...pages,'service-worker.js',...walk('assets').filter(f=>/\.(js|css|json|svg)$/.test(f))]) if(/(sk-[A-Za-z0-9_-]{20,}|(?:GEMINI|CLAUDE|ANTHROPIC)_API_KEY\s*=\s*\S|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(read(f))) bad('possible secret in '+f);
console.log(fail?fail+' check(s) failed':`All QSA V15 checks passed (${pages.length} pages, ${files} links and files, offline copy ${Math.round(weight/1024)} KB)`); process.exitCode=fail?1:0;
