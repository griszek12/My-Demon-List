export function parseLevel(raw:string,gdId:number) {
 const [levels,users='']=raw.trim().split('#');
 for(const entry of levels.split('|')){
  const parts=entry.split(':'), f:Record<string,string>={};
  for(let i=0;i+1<parts.length;i+=2) f[parts[i]]=parts[i+1];
  if(Number(f[1])!==gdId||!f[2])continue;
  const demon=f[17]==='1',auto=f[25]==='1';
  const base=auto?0:Math.floor(Number(f[9])/Number(f[8]));
  const tier=demon?({3:6,4:7,5:9,6:10}[Number(f[43])]??8):auto?0:base>=1&&base<=5?base:-1;
  const face=['normal-auto','normal-easy','normal-normal','normal-hard','normal-harder','normal-insane','easy','medium','hard','insane','extreme'][tier]||'unrated';
  const difficulty=['Auto','Easy','Normal','Hard','Harder','Insane','Easy Demon','Medium Demon','Hard Demon','Insane Demon','Extreme Demon'][tier]||'N/A';
  const award=['','Epic','Legendary','Mythic'][Number(f[42])] || (Number(f[19])>0?'Featured':'');
  const author=users.split('|').map(x=>x.split(':')).find(x=>x[0]===f[6])?.[1]||'';
  return {gdId,name:f[2],author,face,difficulty,tier,award,stars:Number(f[18])||0,platformer:f[15]==='5'};
 }
 return null;
}
