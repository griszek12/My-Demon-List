import {API} from './config.js';
let token='';
const el=id=>document.getElementById(id);
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
const orders=['Od najtrudniejszych','Od najłatwiejszych','Od najstarszych','Od najnowszych'];
let levels=[], order=Number(localStorage.getItem('gd-sort'))||0, filtered=false;
if(!orders[order])order=0;
function openVideo(level){
  const v=level.video, box=el('media');box.replaceChildren();el('title').textContent=level.name;
  if(v.youtube){
    const frame=node('iframe');frame.title=level.name;frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(v.youtube);
    const a=node('a','Otwórz na YouTube ↗');a.className='ytlink';a.target='_blank';a.rel='noopener noreferrer';a.href='https://www.youtube.com/watch?v='+encodeURIComponent(v.youtube);box.append(frame,a);
  }else{
    const player=node('video');player.src='./videos/'+encodeURIComponent(v.file);player.controls=true;player.playsInline=true;box.append(player);
  }
  el('player').showModal();
}
function render(){
  el('sort').textContent='↻ '+orders[order];el('filter').setAttribute('aria-pressed',String(filtered));
  const sorted=[...levels].sort((a,b)=>{
    if(order>=2)return (a.gdId-b.gdId)*(order===2?1:-1);
    return Number(a.tier<0)-Number(b.tier<0)||(a.tier-b.tier)*(order===0?-1:1);
  });
  const list=el('list');list.replaceChildren();
  sorted.forEach((l,i)=>{
    if(filtered&&!l.video)return;
    const li=node('li'),info=node('div');info.className='leveltext';
    li.className='level-card';
    if(/^[1-9]\d{0,9}$/.test(String(l.gdId))){
      const thumbnail=node('img');
      thumbnail.alt='';thumbnail.className='level-thumbnail';thumbnail.loading='lazy';thumbnail.decoding='async';
      thumbnail.referrerPolicy='no-referrer';
      thumbnail.onerror=()=>thumbnail.remove();
      thumbnail.src='https://levelthumbs.prevter.me/thumbnail/'+l.gdId;
      li.append(thumbnail);
    }
    info.append(node('h3',l.name),node('span',[l.difficulty,l.stars?l.stars+(l.platformer?' ☾':' ★'):'Bez rate’a',l.award].filter(Boolean).join(' · ')),node('small',l.author+' · ID '+l.gdId));
    li.append(node('strong','#'+(i+1)),info);
    if(l.video){const b=node('button','▷ Odtwórz');b.className='play';b.onclick=()=>openVideo(l);li.append(b)}
    else li.append(node('span','Brak filmu'));
    if(token){
      const remove=node('button','Usuń');remove.className='outline';
      remove.onclick=async()=>{
        if(!confirm('Usunąć „'+l.name+'” z listy?'))return;
        remove.disabled=true;
        try{await request('remove',{id:l.gdId});await refresh()}catch(e){alert(e.message)}finally{remove.disabled=false}
      };li.append(remove);
    }
    list.append(li);
  });
  el('status').hidden=!!list.children.length;el('status').textContent=filtered?'Brak leveli z filmem.':'Ranking jest pusty.';
}
el('sort').onclick=()=>{order=(order+1)%4;localStorage.setItem('gd-sort',String(order));render()};
el('filter').onclick=()=>{filtered=!filtered;render()};
el('close').onclick=()=>el('player').close();el('player').onclose=()=>el('media').replaceChildren();
function controls(){el('admin').textContent=token?'Wyloguj':'Admin';el('add').hidden=!token;render()}
async function request(path,data){
  if(!API || !API.startsWith('https://'))throw Error('Panel wymaga adresu HTTPS API w site/config.js.');
  const res=await fetch(API.replace(/\/$/,'')+'/'+path,data===undefined?{cache:'no-store'}:{
    method:'POST',headers:{'Content-Type':'application/json',...(token?{'Authorization':'Bearer '+token}:{})},body:JSON.stringify(data)
  });
  const result=await res.json();
  if(!res.ok){if(res.status===401&&token){token='';controls()}throw Error(result.error||'Błąd połączenia.')}
  return result;
}
async function refresh(){
  if(API)levels=await request('levels');
  else{const r=await fetch('./levels.json',{cache:'no-store'});if(!r.ok)throw Error();levels=await r.json()}
  render();
}
function panel(login){
  el('heading').textContent=login?'Logowanie administratora':'Dodaj level';
  el('message').textContent='';el('login').hidden=!login;el('entry').hidden=login;
  el('panel').showModal();
}
el('dismiss').onclick=()=>el('panel').close();
el('panel').onclose=()=>el('login').reset();
el('admin').onclick=async()=>{
  if(!API){
    try{
      const response=await fetch('./repo.json');
      const repo=await response.json();
      if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo))throw Error();
      location.assign('https://github.com/'+repo+'/actions/workflows/demon-list.yml');
    }catch{alert('Opublikuj stronę przez dołączony workflow GitHub Pages, aby otworzyć panel.')}
    return;
  }
  if(!token){panel(true);return}
  try{await request('logout',{});token='';controls()}catch(e){alert(e.message)}
};
el('add').onclick=()=>panel(false);
for(const form of [el('entry'),el('login')]){
  form.onsubmit=async e=>{
    e.preventDefault();const button=form.querySelector('button');button.disabled=true;el('message').textContent='';
    try{
      const data=Object.fromEntries(new FormData(form));
      if(form===el('login')){token=(await request('login',data)).token;controls()}
      else{await request('add',data);form.reset();await refresh()}
      el('panel').close();
    }catch(err){el('message').textContent=err.message}finally{button.disabled=false}
  };
}
try{await refresh()}catch{el('status').textContent='Nie udało się wczytać rankingu. Sprawdź adres i dostępność API.'}
