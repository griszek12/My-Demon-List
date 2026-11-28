const idPattern = /^[a-zA-Z0-9_-]{11}$/;
export function youtubeKey(input:string) {
  try {
    const url = new URL(input.trim());
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    const parts = url.pathname.split('/').filter(Boolean);
    let id:string|null=null;
    if (url.hostname === 'youtu.be' && parts.length === 1) id = parts[0];
    if (['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v');
      if (parts.length===2 && ['shorts','live','embed'].includes(parts[0])) id = parts[1];
    }
    return id && idPattern.test(id) ? 'yt:'+id : null;
  } catch {return null}
}
export function youtubeId(key:unknown) {
  return typeof key==='string' && /^yt:[a-zA-Z0-9_-]{11}$/.test(key) ? key.slice(3) : null;
}
