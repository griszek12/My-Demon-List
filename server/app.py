import hashlib
import hmac
import json
import os
import re
import secrets
import sys
import time
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request, urlopen
from contextlib import closing

sys.path.insert(0,str(Path(__file__).resolve().parent))
from store import connect, digest

class Failure(Exception):
    def __init__(self,status,message):
        self.status,self.message=status,message

def lookup(i):
    params=urlencode(dict(secret='Wmfd2893gb7',gameVersion=22,binaryVersion=45,type=0,str=i))
    req=Request('https://www.boomlings.com/database/getGJLevels21.php',data=params.encode(),headers={'User-Agent':''})
    try:
        with urlopen(req,timeout=12) as res:
            raw=res.read(1000000).decode()
    except Exception:
        raise Failure('502 Bad Gateway','Serwer GD nie odpowiedział.')
    if raw.strip()=='-1': raise Failure('404 Not Found','Nie znaleziono levelu.')
    sections=raw.split('#')
    if len(sections)<2: raise Failure('502 Bad Gateway','Niepoprawna odpowiedź GD.')
    for item in sections[0].split('|'):
        parts=item.split(':'); f=dict(zip(parts[::2],parts[1::2]))
        if f.get('1')!=str(i): continue
        num=lambda k:int(f.get(k) or 0)
        tier=num('9')//max(1,num('8'))
        tier=tier if 1<=tier<=5 else -1
        if num('25'):tier=0
        if num('17'):tier={3:6,4:7,5:9,6:10}.get(num('43'),8)
        faces='normal-auto normal-easy normal-normal normal-hard normal-harder normal-insane easy medium hard insane extreme unrated'.split()
        names=['Auto','Easy','Normal','Hard','Harder','Insane','Easy Demon','Medium Demon','Hard Demon','Insane Demon','Extreme Demon','N/A']
        author=next((a[1] for row in sections[1].split('|') if len(a:=row.split(':'))>=2 and a[0]==f.get('6')),'')
        return dict(gdId=i,name=f['2'],tier=tier,face=faces[tier],difficulty=names[tier],author=author,award={1:'Epic',2:'Legendary',3:'Mythic'}.get(num('42'),'Featured' if num('19') else ''),stars=num('18'),platformer=num('15')==5)
    raise Failure('404 Not Found','Nie znaleziono levelu.')

def video(value):
    if not value:return None
    if re.fullmatch(r'[\w .-]+\.mp4',value,re.I):return {'file':value}
    u=urlsplit(value); parts=u.path.strip('/').split('/'); ident=''
    if u.scheme in ('https','http'):
        if u.hostname=='youtu.be' and len(parts)==1:ident=parts[0]
        if u.hostname in ('youtube.com','www.youtube.com','m.youtube.com'):
            if parts==['watch']:ident=parse_qs(u.query).get('v',[''])[0]
            elif len(parts)==2 and parts[0] in ('shorts','embed','live'):ident=parts[1]
    if not re.fullmatch(r'[\w-]{11}',ident,re.ASCII):raise Failure('400 Bad Request','Podaj link YouTube lub nazwę MP4.')
    return {'youtube':ident}

def handle(env,db):
    route=env['PATH_INFO'].strip('/');method=env['REQUEST_METHOD'];now=int(time.time())
    if route=='levels' and method=='GET':
        return [json.loads(row[0]) for row in db.execute('SELECT data FROM levels ORDER BY rowid')]
    if method!='POST' or route not in ('login','logout','add','remove'):raise Failure('404 Not Found','Brak operacji.')
    n=int(env.get('CONTENT_LENGTH') or 0)
    if not 0<n<=4096:raise Failure('400 Bad Request','Nieprawidłowe dane.')
    data=json.loads(env['wsgi.input'].read(n))
    if not isinstance(data,dict):raise ValueError()
    if route=='login':
        ip=env.get('REMOTE_ADDR','unknown')
        with db:
            db.execute('DELETE FROM attempts WHERE until<=?',(now,))
            db.execute('INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET count=count+1',(ip,now+300))
            count=db.execute('SELECT count FROM attempts WHERE ip=?',(ip,)).fetchone()[0]
        if count>8:raise Failure('429 Too Many Requests','Za dużo prób. Spróbuj za 5 minut.')
        salt,verifier=db.execute('SELECT salt,verifier FROM admin WHERE id=1').fetchone()
        if not hmac.compare_digest(digest(str(data.get('password','')),salt),verifier) or data.get('user')!='Griszek12':
            raise Failure('401 Unauthorized','Błędny nick lub hasło.')
        token=secrets.token_urlsafe(32)
        with db:
            db.execute('DELETE FROM sessions WHERE expiry<=?',(now,))
            db.execute('DELETE FROM attempts WHERE ip=?',(ip,))
            db.execute('INSERT INTO sessions VALUES (?,?)',(hashlib.sha256(token.encode()).hexdigest(),now+3600))
        return {'token':token}
    key=hashlib.sha256(env.get('HTTP_AUTHORIZATION','').removeprefix('Bearer ').encode()).hexdigest()
    if not db.execute('SELECT 1 FROM sessions WHERE token=? AND expiry>?',(key,now)).fetchone():
        raise Failure('401 Unauthorized','Zaloguj się do panelu.')
    with db:
        if route=='logout':db.execute('DELETE FROM sessions WHERE token=?',(key,))
        else:
            if not re.fullmatch('[1-9][0-9]{0,9}',str(data.get('id',''))):raise ValueError()
            i=int(data['id'])
            if route=='remove':
                if not db.execute('DELETE FROM levels WHERE id=?',(i,)).rowcount:raise Failure('404 Not Found','Tego levelu już nie ma.')
            else:
                v=video(str(data.get('video','')).strip())
                level=lookup(i);level['video']=v
                if not db.execute('INSERT OR IGNORE INTO levels VALUES (?,?)',(i,json.dumps(level))).rowcount:raise Failure('409 Conflict','Ten level już jest na liście.')
    return {'ok':True}

def application(env,start_response):
    origin=os.getenv('DEMON_ORIGIN','').rstrip('/')
    headers=[('Content-Type','application/json'),('Cache-Control','no-store'),('Vary','Origin')]
    allowed=bool(origin and env.get('HTTP_ORIGIN')==origin)
    if allowed:headers.extend([('Access-Control-Allow-Origin',origin),('Access-Control-Allow-Headers','Content-Type, Authorization'),('Access-Control-Allow-Methods','GET, POST, OPTIONS')])
    try:
        if env['REQUEST_METHOD']!='GET' and not allowed:raise Failure('403 Forbidden','Sprawdź ustawienie DEMON_ORIGIN.')
        if env['REQUEST_METHOD']=='OPTIONS':result={}
        else:
            with closing(connect()) as db:result=handle(env,db)
        status='200 OK'
    except Failure as e:status,result=e.status,{'error':e.message}
    except (ValueError,TypeError):status,result='400 Bad Request',{'error':'Nieprawidłowe dane.'}
    except Exception:status,result='503 Service Unavailable',{'error':'API niedostępne. Sprawdź konfigurację serwera.'}
    start_response(status,headers);return [json.dumps(result).encode()]
