'use strict';
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const storage={get(k){try{return sessionStorage.getItem('am-'+k)}catch{}},set(k,v){try{sessionStorage.setItem('am-'+k,v)}catch{}}};
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit'});
const now=()=>{$('time').textContent=fmt.format(new Date())};
now();setInterval(now,15000);
function toggleMenu(on){
 $('.mast').classList.toggle('open',on);
 $('.menu').setAttribute('aria-expanded',on);$('.menu').textContent=on?'Close':'Menu';
}
$('.menu').onclick=()=>toggleMenu(!$('.mast').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))toggleMenu(false)});
all('.dismiss').forEach(b=>b.onclick=()=>b.closest('dialog').close());
const mail=$('#email');
function openEmail(){
 if(!mail.open)mail.showModal();
}
all('a[href="#contact"]').forEach(a=>a.onclick=e=>{e.preventDefault();openEmail()});
if(location.hash==='#contact')openEmail();
mail.onclick=e=>{let r=mail.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)mail.close()};
all('.copy').forEach(b=>b.onclick=async()=>{
 const address=$('a[href^="mailto:"]').getAttribute('href').slice(7);
 try{await navigator.clipboard.writeText(address);b.textContent='Email copied';setTimeout(()=>b.textContent='Copy email',2000)}
 catch{b.textContent=address;const r=document.createRange();r.selectNodeContents(b);const s=getSelection();s.removeAllRanges();s.addRange(r)}
});
function current(){
 const section=$('.research')?'rd':$('#about')?.getBoundingClientRect().top<=innerHeight*.42||location.hash==='#about'&&Math.ceil(innerHeight+scrollY)>=document.body.offsetHeight?'about':$('#work')?.getBoundingClientRect().top<=innerHeight*.42?'work':null;
 for(const a of all('[data-nav]')){
  if(a.dataset.nav===section)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
 }
}
addEventListener('scroll',current,{passive:true});current();
const player=$('.player'), film=$('#film');
if(film){
 const seek=$('.player input'),pb=$('.play'),fit=$('.fit');
 function stamp(s){return [Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':')}
 function update(){
  if(!film.duration)return;
  const ratio=film.currentTime/film.duration;
  seek.value=ratio*1000;seek.style.setProperty('--played',ratio*100+'%');
  $('.duration').textContent=stamp(film.currentTime)+' / '+stamp(Math.round(film.duration));
  seek.setAttribute('aria-valuetext',$('.duration').textContent)
 }
 seek.oninput=()=>{if(film.duration){film.currentTime=film.duration*seek.value/1000;update()}};
 film.ontimeupdate=film.onloadedmetadata=update;update();
 let paused=reduced;
 const play=()=>film.play().catch(()=>{});
 film.onplay=film.onpause=()=>{player.classList.toggle('playing',!film.paused);pb.setAttribute('aria-label',(film.paused?'Play':'Pause')+' showreel')};
 film.onclick=pb.onclick=()=>{paused=!film.paused;if(paused)film.pause();else play()};
 const audioToggle=player.querySelector('.audio-toggle');
 if(audioToggle){
  const state=audioToggle.querySelector('.audio-state');
  function updateAudio(){
   const on=!film.muted && film.volume>0;
   audioToggle.setAttribute('aria-pressed',String(on));
   state.textContent=on?'ON':'OFF';
   audioToggle.title=on?'Mute audio':'Enable audio';
  }
  audioToggle.addEventListener('click',()=>{
   const mute=!film.muted && film.volume>0;
   if(!film.volume)film.volume=1;
   film.muted=mute;
   updateAudio();
  });
  film.addEventListener('volumechange',updateAudio);
  updateAudio();
 }
 const isFull=()=>document.fullscreenElement||player.classList.contains('expanded');
 function sizeLabel(){fit.setAttribute('aria-label',isFull()?'Exit full screen':'Full screen')}
 fit.onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(player.classList.contains('expanded'))player.classList.remove('expanded');
  else {try{await player.requestFullscreen()}catch{player.classList.add('expanded')}}
  sizeLabel()
 };
 document.addEventListener('fullscreenchange',sizeLabel);
 new IntersectionObserver(([e])=>{if(!e.isIntersecting&&!isFull())film.pause();else if(!paused)play()}).observe(film);
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggleMenu(false);if(player?.classList.contains('expanded'))$('.fit').click()}});
const works=$('.works');
if(works){
 const setView=(mode,animate)=>{
  works.classList.toggle('index',mode==='index');
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',mode===b.dataset.view));
  storage.set('mode',mode);
  if(animate){works.classList.remove('reveal');void works.offsetHeight;works.classList.add('reveal')}
 };
 const initialView=works.classList.contains('index')?'index':'grid';
 const returning=location.hash.startsWith('#work-')||performance.getEntriesByType('navigation')[0]?.type==='back_forward';
 setView(returning ? storage.get('mode')||initialView : initialView);
 all('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view,true));
 works.onpointermove=e=>{
  if(!works.classList.contains('index'))return;
  const offset=Math.min(innerWidth*.13,220);
  works.style.setProperty('--mx',Math.min(innerWidth-offset,e.clientX+offset+12)+'px');
  works.style.setProperty('--my',Math.min(innerHeight-offset,Math.max(offset,e.clientY))+'px')
 };
 for(const card of all('.card')){
  const key=card.id.slice(5);
  card.onclick=()=>{
   storage.set('last',JSON.stringify({key,offset:card.getBoundingClientRect().top,width:innerWidth,keyboard:card.matches(':focus-visible')}));
   const r=card.querySelector('.cover').getBoundingClientRect();
   if(!works.classList.contains('index')&&!reduced)storage.set('entry',JSON.stringify({key,x:r.x,y:r.y,w:r.width,time:Date.now()}));
  };
  const vid=card.querySelector('video');
  if(!vid||reduced)continue;
  const play=()=>vid.play().catch(()=>{}),stop=()=>{vid.pause();vid.classList.remove('on')};
  vid.onplaying=()=>{if(!vid.paused)vid.classList.add('on')};
  if(matchMedia('(hover:hover)').matches){
   card.onmouseenter=card.onfocus=play;card.onmouseleave=card.onblur=stop;
  }else new IntersectionObserver(([e])=>e.intersectionRatio>.55&&!works.classList.contains('index')?play():stop(),{threshold:[0,.55]}).observe(card);
 }
 addEventListener('pageshow',()=>{
  let last=JSON.parse(storage.get('last')||'null');
  if(!last)return;
  const card=document.getElementById('work-'+last.key);
  if(!card)return;
  if(location.hash!=='#'+card.id)return;
  requestAnimationFrame(()=>{
    let top=last.width===innerWidth?last.offset:Math.max(90,card.offsetTop-works.closest('section').offsetTop+90);
    window.scrollBy({top:card.getBoundingClientRect().top-top,behavior:'instant'});
    if(last.keyboard)card.focus({preventScroll:true})
  });
 });
}
const viewer=$('#viewer');
if(viewer){
 const last=JSON.parse(storage.get('last')||'null');
 if(last)$('.all').href='index.html#work-'+last.key;
 const id=document.body.dataset.page;
 const entry=JSON.parse(storage.get('entry')||'null');
 storage.set('entry','null');
 if(!reduced&&entry?.key===id&&Date.now()-entry.time<3000){
  const el=$('.lead .frame'),r=el.getBoundingClientRect();
  el.animate([{transformOrigin:'0 0',transform:'translate('+(entry.x-r.x)+'px,'+(entry.y-r.y)+'px) scale('+entry.w/r.width+')',opacity:.45},{transformOrigin:'0 0',transform:'none',opacity:1}],{duration:480,easing:'cubic-bezier(.15,.7,.25,1)'});
 }
 const gallery=all('.zoom');let pos=0;
 function imageAt(i){
  pos=(i+gallery.length)%gallery.length;
  const img=gallery[pos].querySelector('img'),big=$('#viewer img');
  big.src=img.src;big.alt=img.alt;$('#viewer span').textContent=(pos+1)+' / '+gallery.length;
 }
 gallery.forEach((b,i)=>b.onclick=()=>{imageAt(i);viewer.showModal()});
 $('.prev').onclick=()=>imageAt(pos-1);$('.next').onclick=()=>imageAt(pos+1);
 viewer.onkeydown=e=>{if(e.key==='ArrowLeft')imageAt(pos-1);if(e.key==='ArrowRight')imageAt(pos+1)};
 let touch;
 viewer.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null};
 viewer.ontouchend=e=>{if(!touch)return;let x=e.changedTouches[0].clientX-touch.clientX,y=e.changedTouches[0].clientY-touch.clientY;if(Math.abs(x)>55&&Math.abs(x)>Math.abs(y))imageAt(pos+(x>0?-1:1))};
 all('.project video').forEach(v=>v.onplay=()=>all('.project video').forEach(o=>{if(o!==v)o.pause()}));
}
const studies=$('.study video');
if(studies){
 let start=0,end=4;
 const clips=all('.chapters button');
 const select=b=>{start=+b.dataset.in;end=+b.dataset.end;clips.forEach(t=>t.setAttribute('aria-pressed',t===b))};
 clips.forEach(b=>b.onclick=()=>{select(b);studies.currentTime=start;studies.play().catch(()=>{})});
 studies.onseeking=()=>{const t=studies.currentTime;const b=clips.find(c=>+c.dataset.in<=t&&+c.dataset.end>t);if(b)select(b);else if(t>=19){start=0;end=studies.duration;clips.forEach(c=>c.setAttribute('aria-pressed','false'))}};
 studies.ontimeupdate=()=>{if(!studies.paused&&studies.currentTime>=end)studies.currentTime=start}
}
