// The homepage is usable without script. Nothing below is required for navigation.
(()=>{
 const one=q=>document.querySelector(q), many=q=>Array.from(document.querySelectorAll(q));
 const prefer=matchMedia('(prefers-reduced-motion: reduce)');
 const mast=one('.mast'), brand=one('.brand'), hero=one('.intro h1'), reel=one('.player');
 const works=one('.works'), cards=many('.works .card');
 if(!hero||!reel||!Element.prototype.animate||!window.IntersectionObserver)return;
 const smooth='cubic-bezier(.16,.78,.18,1)', cut='cubic-bezier(.74,.01,.16,1)';
 const opening=new Set(), active=new Set(), tiles=new Set();
 const canMove=()=>!prefer.matches&&!document.hidden;
 let played=false, introEnd=0;
 function move(el,frames,duration,delay=0,easing=smooth,group=active){
  if(!el||!canMove())return;
  const a=el.animate(frames,{duration,delay,easing,fill:'backwards'});
  group.add(a);
  a.oncancel=a.onfinish=()=>group.delete(a);
  return a
 }
 function finish(group){for(const a of group)a.cancel();group.clear()}
 function lift(el,delay=0,dist=20,duration=700,group=active){
  move(el,[{opacity:0,translate:'0 '+dist+'px'},{opacity:1,translate:'0 0'}],duration,delay,smooth,group)
 }
 // Retain a single accessible name and avoid breaking words or font shaping.
 const title=hero.innerText.trim();
 hero.setAttribute('aria-label',title.replace(/\s+/g,' '));
 const words=[];
 for(const text of Array.from(hero.childNodes)){
  if(text.nodeType!==3)continue;
  const row=document.createDocumentFragment();
  for(const item of text.textContent.split(/(\s+)/)){
   if(!item.trim()){row.append(item);continue}
   const mask=document.createElement('span'), ink=document.createElement('span');
   mask.className='word-window';mask.setAttribute('aria-hidden','true');
   ink.textContent=item;mask.append(ink);row.append(mask);words.push(ink)
  }
  text.replaceWith(row)
 }
 for(const a of many('.mast nav a, .contactLink')){
  const label=a.textContent.trim();
  const box=document.createElement('span'),ink=document.createElement('span');
  a.setAttribute('aria-label',label);
  box.className='roll-window';box.setAttribute('aria-hidden','true');
  ink.className='roll-text';ink.dataset.copy=label;ink.textContent=label;
  box.append(ink);a.replaceChildren(box)
 }
 const symbol=one('.brand svg');
 const bars=['M0 29 12 1h8L8 29z','M12 29 24 1h8L20 29z','M24 29 36 1h7l9 28h-9L38.8 14l-6.3 15z'].map(d=>{
  const path=document.createElementNS(symbol.namespaceURI,'path');path.setAttribute('d',d);return path
 });
 symbol.replaceChildren(...bars);
 function printMark(){
  bars.forEach((b,i)=>move(b,[{transform:'translate(-15px,34px)'},{transform:'translate(0,0)'}],490,55*i,smooth,opening))
 }
 function stopIntro(){
  finish(opening);reel.querySelector('.reel-mask')?.remove();mast.classList.remove('drawing');
  introEnd=0;
 }
 function enter(){
  stopIntro();
  if(!canMove()||scrollY>35||document.fullscreenElement||reel.classList.contains('expanded'))return;
  played=true;
  const compact=innerWidth<620;
  introEnd=performance.now()+(compact?900:1080);
  mast.classList.add('drawing');printMark();
  many('.mast nav a,.topRight,.menu').forEach((el,i)=>lift(el,70+44*i,10,520,opening));
  words.forEach((ink,i)=>{
   const delay=[55,116,174,205,272][i]||250;
   move(ink,[
    {transform:'translate3d(-.025em,127%,0) skewY(6deg) rotateX(-30deg)'},
    {transform:'translate3d(0,0,0) skewY(0deg) rotateX(0deg)'}
   ],compact?670:820,delay,'cubic-bezier(.18,.82,.16,1)',opening)
  });
  lift(one('.bio p'),330,18,690,opening);lift(one('.availability'),426,15,640,opening);
  const mask=document.createElement('div');mask.className='reel-mask';mask.setAttribute('aria-hidden','true');
  reel.append(mask);
  for(let i=0;i<3;i++){
   const stripe=document.createElement('i');mask.append(stripe);
   const a=move(stripe,[{transform:'scaleY(1.02)'},{transform:'scaleY(0)'}],compact?660:870,115+i*86,cut,opening);
   if(a){
    a.onfinish=()=>{opening.delete(a);stripe.style.visibility='hidden';if(i===2)mask.remove()}
   }
  }
  lift(one('.controls'),650,16,560,opening)
 }
 // Direct links, back navigation and restored scroll positions should feel immediate.
 const fromTop=!location.hash||location.hash==='#top';
 const first=fromTop&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward';
 if(first&&canMove()&&scrollY<35)enter();
 if(first&&document.hidden)document.addEventListener('visibilitychange',()=>{if(!played&&canMove())enter()},{once:true});
 brand.title='Back to top · Replay intro';
 brand.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0)return;
  e.preventDefault();
  history.replaceState(null,'',location.pathname+location.search);
  if(scrollY<=35){scrollTo({top:0,behavior:'instant'});enter();return}
  scrollTo({top:0,behavior:prefer.matches?'instant':'smooth'});
  const start=performance.now();
  function atTop(){
   if(scrollY<1){enter();return}
   if(performance.now()-start<2100)requestAnimationFrame(atTop)
  }
  requestAnimationFrame(atTop)
 });
 brand.addEventListener('pointerenter',()=>{if(!opening.size)printMark()});
 reel.addEventListener('pointerdown',stopIntro);
 reel.addEventListener('focusin',stopIntro);
 addEventListener('scroll',()=>{if(scrollY>90&&opening.size)stopIntro()},{passive:true});
 function showCard(card,delay,fast=false){
  if(works.classList.contains('index')){
   // Only animate text here. The floating preview is fixed to the viewport.
   [...card.children].forEach(el=>{if(!el.classList.contains('cover'))lift(el,delay,12,460,tiles)});
   return
  }
  const cover=card.querySelector('.cover'),image=cover.querySelector('img');
  move(cover,[{clipPath:'inset(0 0 '+(fast?'24':'56')+'% 0)',opacity:.05,translate:'0 22px'},
    {clipPath:'inset(0 0 0% 0)',opacity:1,translate:'0 0'}],fast?490:780,delay,smooth,tiles);
  move(image,[{scale:1.085},{scale:1}],fast?720:1080,delay,smooth,tiles);
  [...card.children].slice(1).forEach((el,i)=>lift(el,delay+100+i*36,13,500,tiles))
 }
 function reveal(el,wait){
  if(el.matches('.card')){showCard(el,wait);return}
  if(el.matches('.sectionHead')){
   lift(el.querySelector('h2'),wait,32,710);
   lift(el.querySelector('.switch'),wait+86,13,550);
   move(el.querySelector('sup'),[{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'scale(1)'}],420,wait+295);
   return
  }
  if(el.matches('.split,.line,.end'))el.classList.add('trace');
  const elements=[...el.children];
  elements.forEach((node,i)=>lift(node,wait+60*i,el.matches('.enquiry')?35:18,740));
 }
 const targets=many('.sectionHead,.works .card,.split,footer>.line,.enquiry,.end');
 const observer=new IntersectionObserver(items=>{
  let order=0;
  for(const item of items){
   if(!item.isIntersecting)continue;
   const el=item.target;observer.unobserve(el);
   if(!canMove()||el.contains(document.activeElement)||item.boundingClientRect.top<0)continue;
   const wait=Math.max(0,introEnd-performance.now()-280)+Math.min(3,order++)*65;
   reveal(el,wait)
  }
 },{rootMargin:'0px 0px -3% 0px',threshold:0});
 for(const el of targets)observer.observe(el);
 for(const btn of many('[data-view]')){
  btn.addEventListener('click',()=>{
   finish(tiles);
   let i=0;
   for(const card of cards){
    const r=card.getBoundingClientRect();
    if(r.bottom<0||r.top>innerHeight)continue;
    observer.unobserve(card);
    showCard(card,i++*44,true)
   }
  })
 }
 works.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))finish(tiles)});
 function reset(){stopIntro();finish(tiles);finish(active)}
 prefer.addEventListener('change',reset);
 addEventListener('pagehide',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
})();
