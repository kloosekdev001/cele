# Cele

Bezpłatna aplikacja do prywatnego planowania. W **Marzeniach i celach** układasz własną listę według ważności. W **Zadaniach i projektach** wybierasz najbliższy krok. Możesz korzystać z obu modułów osobno.

## Wersja próbna 0.1

Obejrzyj przykładową listę marzeń, rozwiń cel albo przejdź do czytania. W drugim module możesz filtrować i odznaczać przykładowe zadania. Te przykłady resetują się po odświeżeniu. Dodawanie własnych celów zaplanowano na wersję 0.2.

![Widok główny Cele w wersji 0.1](docs/ekran.webp)

W menu znajdziesz pięć motywów, zmianę rozmiaru tekstu, kopię zapasową ustawień i instrukcję instalacji. Przed odłączeniem sieci poczekaj na komunikat „Gotowa do pracy offline”. Do działania aplikacji potrzebna jest przeglądarka z obsługą JavaScript.

### Instalacja i uruchomienie

Po aktywacji GitHub Pages w ustawieniach repozytorium (gałąź `main`, katalog `/docs`) aplikacja będzie dostępna pod adresem `https://kloosekdev001.github.io/cele/`. Otwórz ją w Chrome na Androidzie lub Safari na iPhonie i wybierz „Zainstaluj”, aby zobaczyć instrukcję dla swojego telefonu.

Do sprawdzenia lokalnego można użyć `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs` z katalogu repozytorium i otworzyć `http://127.0.0.1:8080/`. Bezpośrednie otwarcie pliku HTML z dysku nie obsługuje instalacji PWA.

[Plan wydań](ROADMAP.md) · [Historia zmian](CHANGELOG.md) · [Makiety z etapu 0](docs/makiety.png)

## Od marzenia do działania

„Chcę swobodnie mówić po włosku” może pozostać na liście tak długo, jak chcesz. Gdy zechcesz zacząć, utworzysz projekt „Umówić pierwszą rozmowę” i dodasz czynność „Napisz do lektorki”. Tylko Ty zdecydujesz, kiedy uznać cel za osiągnięty.

## Dokumentacja

- [Jak działają listy, karta celu i codzienne czytanie](docs/marzenia.md)
- [27 wymagań, kryteria odbioru i źródła metod](docs/wymagania.md)
- [Architektura, dane lokalne i kopie zapasowe](docs/architektura.md)
- [Zasady pracy w repozytorium](AGENTS.md)

## Testy

Uruchom `node tests/cele.cjs` z katalogu głównego w środowisku z Node.js, pakietem `playwright` oraz Chromium. Domyślna ścieżka to `/usr/bin/chromium`. Można ją zmienić zmienną `CHROMIUM`. Test korzysta z tymczasowego profilu i lokalnego serwera pod ścieżką `/cele/`. Obejmuje kryteria instalowalności w Chromium, ustawienia, kopie, awarie, przykładowe widoki, odłączenie sieci i aktualizacje. Faktyczna instalacja i uruchomienie z ikony wymagają oddzielnej próby na urządzeniach.

## Prywatność i warunki korzystania

Aplikacja działa bez konta. Ustawienia są zapisywane lokalnie w profilu przeglądarki. Plik JSON do przenoszenia ustawień między urządzeniami nie jest szyfrowany. Nigdy nie załączaj prywatnych wpisów ani kopii danych do publicznych zgłoszeń.

[Licencja](LICENSE) przewiduje bezpłatne korzystanie do prywatnego, niekomercyjnego planowania. Zachowujesz prawa do swoich wpisów. Krój [Inter](https://github.com/rsms/inter) pochodzi z dystrybucji [Fiszki](https://github.com/kloosekdev001/fiszka/blob/main/telefon/index.html) i podlega [SIL OFL 1.1](docs/font/OFL.txt).

Autor projektu — [Kloosek](https://github.com/kloosekdev001).
