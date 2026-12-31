// Draws the record sleeves on this profile, using the drawing code of the portfolio.
//   node tools/sleeves.mjs <path to the portfolio repo> <output folder>
// Needs Node 22 and Microsoft Edge. PAIR's sleeve is drawn here because the portfolio has none yet.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [site, out = 'assets'] = process.argv.slice(2);
if (!site) throw new Error('usage: node tools/sleeves.mjs <portfolio repo> [output folder]');
const EDGE = process.env.EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const SLEEVES = {
  'pair-compression': 'PAIR',
  'sql-copilot': 'SQL Copilot',
  'fraud-gnn': 'Fraud GNN',
  'group-attendance': 'Group Attendance',
  'smartgrocer-ai': 'SmartGrocer',
  'hand-volume': 'Hand Volume',
};

const ts = createRequire(path.resolve(site, 'package.json'))('typescript');
const world = (file) =>
  ts
    .transpileModule(fs.readFileSync(path.join(site, 'world', file), 'utf8'), { compilerOptions: { target: 'ES2020', module: 'ES2020' } })
    .outputText.replace(/^import .*$/gm, '')
    .replace(/^export (default )?/gm, '');
const font = (file) => fs.readFileSync(path.join(site, 'public', file)).toString('base64');

// A pear, smooth on the left and compressed on the right.
const pear = `
ART['pair-compression']=(c)=>{
  const BG='#ff9db8';
  const paint=(k)=>{ k.fillStyle=BG;k.fillRect(0,0,1000,1000);
    k.beginPath();k.moveTo(500,262);k.bezierCurveTo(610,262,628,372,646,462);k.bezierCurveTo(668,560,792,604,792,742);k.bezierCurveTo(792,880,664,944,500,944);k.bezierCurveTo(336,944,208,880,208,742);k.bezierCurveTo(208,604,332,560,354,462);k.bezierCurveTo(372,372,390,262,500,262);k.closePath();
    k.save();k.clip();k.fillStyle='#17693b';k.fillRect(0,0,1000,1000);circ(k,430,660,330,'#2c8f4c');circ(k,392,640,205,'#7fbf3f');circ(k,356,610,92,'#d9e36a');k.restore(); };
  const o=document.createElement('canvas');o.width=o.height=1000;const k=o.getContext('2d');paint(k);
  paint(c);
  const n=16,s=document.createElement('canvas');s.width=s.height=n;const q=s.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';
  let m=o;for(let z=500;z>n;z=Math.max(n,z>>1)){const t=document.createElement('canvas');t.width=t.height=z;t.getContext('2d').drawImage(m,0,0,z,z);m=t;if(z===n)break;} q.drawImage(m,0,0,n,n);
  c.save();c.beginPath();c.rect(500,0,500,1000);c.clip();c.imageSmoothingEnabled=false;c.drawImage(s,0,0,1000,1000);c.restore();c.imageSmoothingEnabled=true;
  c.beginPath();c.moveTo(500,276);c.quadraticCurveTo(496,214,466,176);c.lineWidth=26;c.lineCap='round';c.strokeStyle=INK;c.stroke();
  c.beginPath();c.moveTo(492,226);c.bezierCurveTo(420,150,330,170,300,236);c.bezierCurveTo(370,284,450,280,492,226);c.fillStyle='#17693b';c.fill();
  type(c,'PAIR',626,190,190,INK);
};`;

const record = `
const disc=(c,x,y,r)=>{c.save();circ(c,x,y,r,'#0d0d0f');c.beginPath();c.arc(x,y,r-2,0,7);c.lineWidth=4;c.strokeStyle='rgba(255,255,255,.17)';c.stroke();for(let i=0;i<46;i++){c.beginPath();c.arc(x,y,r*(0.42+i*0.0122),0,7);c.lineWidth=1.1;c.strokeStyle='rgba(255,255,255,'+(0.035+0.05*((i*7)%5)/5)+')';c.stroke();}
 const g=c.createConicGradient(-0.9,x,y);[[0,0],[.06,.2],[.12,0],[.5,0],[.56,.16],[.62,0],[1,0]].forEach(([p,a])=>g.addColorStop(p,'rgba(255,255,255,'+a+')'));c.beginPath();c.arc(x,y,r*.985,0,7);c.fillStyle=g;c.fill();circ(c,x,y,r*.34,HOT);circ(c,x,y,r*.035,'#0d0d0f');c.restore();};`;

const page = `<!doctype html><meta charset=utf8><style>
@font-face{font-family:S;src:url(data:font/ttf;base64,${font('soria-font.ttf')})}
@font-face{font-family:V;src:url(data:font/woff;base64,${font('Vercetti-Regular.woff')})}
body{--font-soria:S;--font-vercetti:V}</style><body><script>
${world('fonts.ts')}${world('math.ts')}${world('covers.ts')}${pear}${record}
(async () => {
  await loadFonts();
  await document.fonts.ready;
  const done = {};
  for (const [slug, title] of Object.entries(${JSON.stringify(SLEEVES)})) {
    const canvas = document.createElement('canvas');
    canvas.width = 710;
    canvas.height = 512;
    const c = canvas.getContext('2d');
    c.scale(0.5, 0.5);
    c.imageSmoothingQuality = 'high';
    disc(c, 915, 512, 488);
    const shade = c.createLinearGradient(1024, 0, 1072, 0);
    shade.addColorStop(0, 'rgba(0,0,0,.55)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = shade;
    c.fillRect(1024, 0, 60, 1024);
    c.restore();
    c.drawImage(sleeve(slug, title, 1024), 0, 0);
    done[slug] = canvas.toDataURL('image/png');
  }
  const pre = document.createElement('pre');
  pre.id = 'out';
  pre.textContent = JSON.stringify(done);
  document.body.append(pre);
})();
</script>`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sleeves-'));
const html = path.join(tmp, 'page.html');
fs.writeFileSync(html, page);
const dom = execFileSync(
  EDGE,
  ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(tmp, 'edge')}`, '--virtual-time-budget=9000', '--dump-dom', pathToFileURL(html).href],
  { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] },
).toString();
const pictures = JSON.parse(dom.match(/<pre id="out">(.*?)<\/pre>/s)[1]);
fs.mkdirSync(out, { recursive: true });
for (const [slug, url] of Object.entries(pictures)) {
  fs.writeFileSync(path.join(out, `${slug}.png`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(path.join(out, `${slug}.png`));
}
fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
