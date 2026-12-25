import { LOGO_CELLS } from "@/lib/logo";

// First-visit loading veil. Pure HTML + an inline script so it paints before React and stays
// until window.load, fonts and hydration are all done. Only the visitor can skip it (after 8s).
export const bootScript = `(function(){
var d=document.documentElement;d.setAttribute('data-js','');
try{d.dataset.theme=localStorage.getItem('theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){d.dataset.theme='light'}
try{if(sessionStorage.getItem('xc-loaded')){d.dataset.splash='skip';return}}catch(e){}
d.dataset.splash='loading';
var t0=Date.now(),loaded=false,p=0,timer;
function done(){if(d.dataset.splash!=='loading')return;clearInterval(timer);d.dataset.splash='done';try{sessionStorage.setItem('xc-loaded','1')}catch(e){}dispatchEvent(new Event('xc:revealed'))}
window.__splashSkip=done;
function ready(){(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){loaded=true})}
if(document.readyState==='complete')ready();else addEventListener('load',ready);
timer=setInterval(function(){
var el=Date.now()-t0,im=[].filter.call(document.images,function(i){return i.loading!=='lazy'}),r=im.length?im.filter(function(i){return i.complete}).length/im.length:1;
var ok=loaded&&(window.__hydrated||el>12000),cap=ok?101:Math.min(92,8+el/30,30+r*55+el/400);
p=Math.min(100,p+Math.max(0,cap-p)*.18+(ok?1.5:0));
d.style.setProperty('--p',p.toFixed(1));
d.style.setProperty('--pct',String(Math.floor(p)));
if(ok&&p>=100&&el>1100)done();
if(el>8000)d.setAttribute('data-slow','')},40);
document.addEventListener('click',function(e){if(e.target&&e.target.id==='splash-skip')done()});
})()`;

export default function Splash() {
  return (
    <div className="splash" role="status" aria-label="页面加载中">
      <svg viewBox="-2 -2 28 28" shapeRendering="crispEdges">
        <rect x="-2" y="-2" width="28" height="28" fill="#031616" />
        {LOGO_CELLS.map(([x, y], i) => (
          <rect key={i} className="c" x={3 + x * 3} y={4 + y * 2.85} width="3.05" height="2.9" fill="#25eaea" style={{ ["--i" as string]: Math.round((i * 88) / LOGO_CELLS.length) }} />
        ))}
      </svg>
      <div className="bar"><i /></div>
      <p className="px">LOADING WORLD</p>
      <button type="button" id="splash-skip" className="btn">网络有点慢，直接进入</button>
    </div>
  );
}
