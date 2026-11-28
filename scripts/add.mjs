import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {parseLevel} from './level.ts';
import {youtubeKey,youtubeId} from './youtube.ts';
const rawId=(process.env.LEVEL_ID||'').trim(), input=(process.env.VIDEO||'').trim();
if(!rawId&&!input)process.exit(0);
if(!/^[1-9]\d{0,9}$/.test(rawId))throw Error('Podaj numeryczne ID levelu.');
if(process.env.OPERATION==='usun'){
  const file='site/levels.json';
  const levels=JSON.parse(fs.readFileSync(file,'utf8'));
  const remaining=levels.filter(level=>level.gdId!==Number(rawId));
  if(remaining.length===levels.length)throw Error('Tego ID nie ma na liście.');
  fs.writeFileSync(file,JSON.stringify(remaining,null,2)+'\n');
  process.exit(0);
}
let video=null;
if(input){
  const id=youtubeId(youtubeKey(input));
  if(id)video={youtube:id};
  else if(/^[\p{L}\p{N}_ .-]+\.mp4$/iu.test(input) && fs.existsSync('site/videos/'+input))video={file:input};
  else throw Error('Wklej link YouTube lub podaj dokładną nazwę MP4 w site/videos/.');
}
const raw=execFileSync('curl',['--silent','--show-error','--fail','--retry','2','--max-time','25','-A','','-d','secret=Wmfd2893gb7&gameVersion=22&binaryVersion=45&type=0&str='+rawId,'https://www.boomlings.com/database/getGJLevels21.php'],{encoding:'utf8'});
const level=parseLevel(raw,Number(rawId));
if(!level)throw Error(raw.trim()==='-1'?'Nie znaleziono levelu.':'Nie udało się odczytać odpowiedzi serwera GD.');
const file='site/levels.json',levels=JSON.parse(fs.readFileSync(file,'utf8'));
const existing=levels.find(x=>x.gdId===level.gdId);
if(existing)Object.assign(existing,level,video?{video}:{});
else levels.push({...level,video});
fs.writeFileSync(file,JSON.stringify(levels,null,2)+'\n');
console.log('Zapisano:',level.name,level.difficulty);
