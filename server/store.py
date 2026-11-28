import hashlib
import os
import sqlite3
from pathlib import Path

def connect():
    folder = Path.home() / '.demon-list'
    folder.mkdir(mode=0o700, exist_ok=True)
    db = sqlite3.connect(folder / 'ranking.db', timeout=10)
    return db

def digest(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=32768, r=8, p=1, maxmem=64*1024*1024)
