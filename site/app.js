const repo='griszek12/My-Demon-List';
const base='https://api.github.com/repos/'+repo;
const path='/contents/site/levels.json';
let revision='',editing=null,pending=false;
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
      const edit=node('button','Edytuj');edit.className='outline';edit.onclick=()=>panel('edit',l);
      const remove=node('button','Usuń');remove.className='outline';
      remove.onclick=async()=>{
        if(pending||!confirm('Usunąć „'+l.name+'” z rankingu?'))return;
        pending=true;
        try{await persist(levels.filter(x=>x.gdId!==l.gdId),'Usuń level '+l.gdId)}
        catch(e){alert(e.message)}finally{pending=false}
      };
      li.append(edit,remove);
    }
    list.append(li);
  });
  el('status').hidden=!!list.children.length;el('status').textContent=filtered?'Brak leveli z filmem.':'Ranking jest pusty.';
}
el('sort').onclick=()=>{order=(order+1)%4;localStorage.setItem('gd-sort',String(order));render()};
el('filter').onclick=()=>{filtered=!filtered;render()};
el('close').onclick=()=>el('player').close();el('player').onclose=()=>el('media').replaceChildren();
const login=el('login'), entry=el('entry');
const userField=login.elements.user, secret=login.elements.password;
userField.value='Griszek12';userField.readOnly=true;
secret.parentNode.firstChild.textContent='Token GitHuba do tego repozytorium';
secret.autocomplete='off';
const label=node('label','Nazwa wyświetlana');
const nameField=node('input');nameField.maxLength=100;label.append(nameField);
entry.elements.video.parentNode.before(label);
const banner=node('p');banner.hidden=true;banner.setAttribute('role','status');el('list').before(banner);
function note(text){banner.hidden=!text;banner.textContent=text}
function controls(){el('admin').textContent=token?'Wyloguj':'Admin';el('add').hidden=!token;render()}
async function github(url,method='GET',data){
  const headers={Accept:'application/vnd.github+json'};
  if(token)headers.Authorization='Bearer '+token;
  if(data)headers['Content-Type']='application/json';
  const response=await fetch(url,{method,headers,cache:'no-store',body:data?JSON.stringify(data):undefined});
  if(!response.ok){
    if(response.status===401){token='';controls();throw Error('Token jest nieprawidłowy lub wygasł.')}
    if(response.status===409){await readList();throw Error('Lista zmieniła się. Zamknij okno, otwórz wpis ponownie i powtórz zmianę.')}
    if(response.status===403)throw Error('GitHub odmówił dostępu. Sprawdź uprawnienia tokena do My-Demon-List.');
    throw Error('GitHub zwrócił błąd '+response.status+'.');
  }
  const text=await response.text();return text?JSON.parse(text):null;
}
async function readList(){
  const data=await github(base+path+'?ref=main');
  const parsed=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(data.content),x=>x.charCodeAt(0))));
  levels=parsed;revision=data.sha;render();
}
async function persist(next,message){
  const bytes=new TextEncoder().encode(JSON.stringify(next,null,2)+'\n');
  const content=btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''));
  const result=await github(base+path,'PUT',{message,branch:'main',sha:revision,content});
  levels=next;revision=result.content.sha;render();note('Zmiany zapisane.');
}
function parseVideo(value){
  const v=value.trim();if(!v)return null;
  if(/^[\p{L}\p{N}_ .-]+\.mp4$/iu.test(v))return {file:v};
  let url;try{url=new URL(v)}catch{}
  if(url && ['http:','https:'].includes(url.protocol)){
    const parts=url.pathname.split('/').filter(Boolean);
    let id=null;
    if(url.hostname==='youtu.be'&&parts.length===1)id=parts[0];
    if(['www.youtube.com','m.youtube.com','youtube.com'].includes(url.hostname)){
      if(url.pathname==='/watch')id=url.searchParams.get('v');
      else if(parts.length===2&&['shorts','live','embed'].includes(parts[0]))id=parts[1];
    }
    if(id&&/^[A-Za-z0-9_-]{11}$/.test(id))return {youtube:id};
  }
  throw Error('Wklej link YouTube albo nazwę MP4 wgranego do site/videos/.');
}
function panel(mode,level=null){
  editing=level;entry.reset();el('message').textContent='';
  login.hidden=mode!=='login';entry.hidden=mode==='login';label.hidden=!level;
  entry.elements.id.readOnly=!!level;nameField.required=!!level;
  el('heading').textContent={login:'Panel administratora',edit:'Edytuj level',add:'Dodaj level'}[mode];
  if(level){entry.elements.id.value=level.gdId;nameField.value=level.name;entry.elements.video.value=level.video?.youtube?'https://youtu.be/'+level.video.youtube:level.video?.file||''}
  entry.querySelector('button').textContent=level?'Zapisz zmiany':'Dodaj level';el('panel').showModal();
}
el('dismiss').onclick=()=>{if(!pending)el('panel').close()};
el('panel').onclose=()=>{secret.value='';editing=null};
el('panel').oncancel=e=>{if(pending)e.preventDefault()};
el('admin').onclick=()=>{if(pending)return;if(token){token='';controls();note('Wylogowano.')}else panel('login')};
el('add').onclick=()=>{if(!pending)panel('add')};
for(const form of [login,entry]){
  form.onsubmit=async e=>{
    e.preventDefault();if(pending)return;pending=true;
    const button=form.querySelector('button');button.disabled=true;el('message').textContent='';
    try{
      if(form===login){
        token=secret.value.trim();secret.value='';
        if(!token)throw Error('Wpisz token GitHuba.');
        try{
          const account=await github('https://api.github.com/user');
          if(account.login.toLowerCase()!=='griszek12')throw Error('Ten panel jest dla konta Griszek12.');
          await readList();
        }catch(e){token='';throw e}controls();note('Panel administratora jest aktywny.');
      }else if(editing){
        const name=nameField.value.trim();if(!name)throw Error('Podaj nazwę levelu.');
        const video=parseVideo(entry.elements.video.value);
        await persist(levels.map(l=>l.gdId===editing.gdId?{...l,name,video}:l),'Edytuj level '+editing.gdId);
      }else{
        const id=entry.elements.id.value.trim(),video=entry.elements.video.value.trim();
        if(levels.some(l=>String(l.gdId)===id))throw Error('Ten level już jest na liście. Kliknij Edytuj.');
        parseVideo(video);
        await github(base+'/actions/workflows/demon-list.yml/dispatches','POST',{ref:'main',inputs:{operation:'dodaj',level_id:id,video}});
        note('GitHub pobiera level z GD…');
        watchAddition(id);
      }
      el('panel').close();
    }catch(e){el('message').textContent=e.message}finally{pending=false;button.disabled=false}
  };
}
async function watchAddition(id){
  for(let i=0;i<24;i++){
    await new Promise(resolve=>setTimeout(resolve,5000));
    if(el('panel').open||pending)continue;
    try{await readList();if(levels.some(l=>String(l.gdId)===id)){note('Dodano level do rankingu.');return}}catch{break}
  }
  note('Dodanie levelu nie zostało jeszcze potwierdzone. Odśwież stronę lub sprawdź wynik zadania Demon List.');
}
try{await readList()}catch{
  try{const r=await fetch('./levels.json',{cache:'no-store'});if(!r.ok)throw Error();levels=await r.json();render()}
  catch{el('status').textContent='Nie udało się wczytać listy.'}
}
