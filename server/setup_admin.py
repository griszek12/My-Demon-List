import getpass
import json
import os
import sys
from pathlib import Path
from store import connect, digest

if __name__ == '__main__':
    os.umask(0o077)
    password = getpass.getpass('Nowe hasło dla Griszek12: ')
    if not password or password != getpass.getpass('Powtórz hasło: '):
        sys.exit('Hasła muszą być identyczne i niepuste.')
    with connect() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS admin (id INTEGER PRIMARY KEY, salt BLOB, verifier BLOB);
        CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expiry INTEGER);
        CREATE TABLE IF NOT EXISTS attempts (ip TEXT PRIMARY KEY, count INTEGER, until INTEGER);
        CREATE TABLE IF NOT EXISTS levels (id INTEGER PRIMARY KEY, data TEXT);
        """)
        first = not db.execute('SELECT 1 FROM admin').fetchone()
        salt = os.urandom(16)
        db.execute('REPLACE INTO admin VALUES (1,?,?)',(salt,digest(password,salt)))
        db.execute('DELETE FROM sessions')
        if first and len(sys.argv)>1:
            for entry in json.loads(Path(sys.argv[1]).read_text()):
                db.execute('INSERT INTO levels VALUES (?,?)',(entry['gdId'],json.dumps(entry)))
    print('Panel gotowy.')
