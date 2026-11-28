# Demon List — wersja z miniaturami
## Najprościej: tylko GitHub
1. Rozpakuj ZIP i wgraj zawartość na main publicznego repo, razem z .github/workflows/demon-list.yml. Jeżeli masz już wpisy, zachowaj własne site/levels.json i site/videos/. Jeżeli masz skonfigurowany backend, zachowaj też swój site/config.js.
2. W Settings → Pages → Source wybierz GitHub Actions. Pierwszą publikację możesz uruchomić w Actions → Demon List → Run workflow, pozostawiając ID puste.
3. Z pustym adresem API w site/config.js przycisk **Admin** otwiera formularz GitHub Actions. Kliknij Run workflow, wybierz dodaj albo usun i podaj ID. Przy dodawaniu możesz podać link YouTube lub nazwę pliku MP4 w site/videos/. Do zapisu potrzebne jest konto z uprawnieniami do zapisu w repo. Widzowie oglądają bez logowania.
4. Obraz karty pochodzi z Level Thumbnails i jest dobierany według ID. Miniatura ma 50% krycia na czerni. Gdy obraz jest niedostępny, zostaje czarna karta. Rating jest widoczny jako tekst.

## Opcjonalny dotychczasowy panel Griszek12
Jeżeli chcesz formularz nick + hasło i usuwanie na stronie, skorzystaj z poniższej konfiguracji. W tym trybie dane pochodzą z bazy API i zmian dokonujesz w panelu strony. Formularz Actions edytuje wyłącznie statyczny plik rankingu. Jeżeli przenosisz wpisy z bazy na GitHub, najpierw zapisz odpowiedź publicznego endpointu /levels jako site/levels.json i dopiero wtedy wyczyść adres API.

## 1. Backend na alwaysdata
- Przez SFTP wgraj folder server do ~/demon-admin/server, poza katalog publiczny. Na koncie hostingowym utwórz osobną stronę typu Python WSGI, wskaż plik ~/demon-admin/server/app.py (pełna ścieżka po rozwinięciu ~), callable application. Użyj osobnego adresu HTTPS, działającego od ścieżki głównej. Można go dodać obok innych aplikacji na koncie.
- W zmiennych środowiskowych tej aplikacji ustaw DEMON_ORIGIN na dokładny origin Twojej strony, np. https://twoj-login.github.io (bez nazwy repo). Przy własnej domenie podaj adres tej domeny. Zapisz i uruchom ponownie aplikację.
- Po SSH wpisz:
```sh
cd ~/demon-admin/server
python3 setup_admin.py
```
Wpisz swoje hasło dwukrotnie. Terminal ukrywa znaki. Uruchomienie tego polecenia ponownie zmienia hasło i unieważnia sesje, zachowując levele.
- **Jeżeli masz już wpisy**: przed pierwszą konfiguracją skopiuj dotychczasowy site/levels.json na serwer jako ~/levels.json i zamiast ostatniego polecenia wykonaj `python3 setup_admin.py ~/levels.json`. Import następuje przy pierwszej konfiguracji. Istniejące filmy z site/videos/ pozostaw w repo.

## 2. GitHub
- W site/config.js wpisz publiczny adres HTTPS nowego API. Żaden sekret nie trafia do tego pliku.
- Rozpakowaną zawartość wgraj na main, **w tym .github/workflows/demon-list.yml**. Przy aktualizacji zachowaj własne levels.json i videos/. 
- Settings → Pages → Source → GitHub Actions. Zapisz zmiany i uruchom Actions → Demon List → Run workflow, jeśli publikacja nie wystartowała.
- Sprawdzenie: adres API zakończony /levels zwraca listę JSON. Na stronie kliknij Admin, wpisz Griszek12 i ustawione hasło. Po zalogowaniu zobaczysz Dodaj level i Usuń przy każdym wpisie. Usunięcie wymaga potwierdzenia. Wylogowanie unieważnia sesję na serwerze. Po odświeżeniu strony logujesz się ponownie.

Podaj ID GD i opcjonalny link YouTube lub nazwę pliku wcześniej wgranego do site/videos/. Sortowanie i nagrania działają jak w poprzedniej wersji. Usuwanie dotyczy wpisu w rankingu; pliki MP4 możesz osobno usunąć w repo. Dane do kopii zapasowej są w prywatnej bazie na hostingu. Nie dodawaj jej do repo.
