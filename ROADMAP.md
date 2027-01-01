# Plan rozwoju Cele

Numery wersji oznaczają planowane wydania. Faktycznie opublikowane zmiany opisuje [historia](CHANGELOG.md). Identyfikatory prowadzą do [wymagań P0](docs/wymagania.md). P0 określa zakres wersji 1.0, więc poszczególne wydania próbne obsługują tylko część funkcji.

| Etap | Zakres | Jak sprawdzimy rezultat |
| --- | --- | --- |
| 0 | Specyfikacja, architektura, makiety, licencja i GitHub Pages | Z repozytorium można dotrzeć do projektu ekranów i zasad zapisu. Publiczny podgląd pokazuje wyłącznie przykłady. |
| 1 · 0.1 | Podstawa PWA, dwa wejścia, motywy, dane i kopia. T01–T06, W01 | Po pierwszym pobraniu otwieram aplikację bez sieci. Mogę wyeksportować i odtworzyć ustawienia. Widać, które funkcje są jeszcze w przygotowaniu. |
| 2 · 0.2 | Dodawanie, edycja, zmiana kolejności i stanu. C01–C03, C07, lokalna część W05–W06 | Tworzę trzy cele, zmieniam ich układ bez myszy, odkładam i przywracam jeden z nich. Po restarcie i imporcie na drugim urządzeniu widzę ten sam porządek. |
| 3 · 0.3 | Czytanie, komentarze i refleksje. C04–C06 | Kończę sesję, wracam do poprzedniego brzmienia na osi czasu i znajduję komentarz. |
| 4 · 0.4 | Próba samodzielnego modułu przez kilka dni | Na telefonie sprawdzamy siedem scenariuszy z projektu modułu. Rozwiązujemy błędy zapisu i ergonomii przed pracą nad GTD. |
| 4 · 0.4.5 | Moje zadania i część W02–W05 | Dodaję zadanie na karcie celu, przypinam istniejące lub wybieram „Bez celu”. Widzę zmiany z obu stron. |
| 5 · 0.5 | Skrzynka, decyzje, kalendarz i konteksty. Z01–Z06 | Każdy wariant jednoetapowy trafia na właściwą listę. „Dzisiaj” nie powiela pozycji. |
| 6 · 0.6 | Projekty i przegląd tygodnia. Z07–Z08, wariant projektu w Z02 i filtr projektu w Z06 | Znajduję projekt bez kroku. Wznawiam przerwany przegląd i dopisuję działanie. |
| 7 · 0.7 | Powiązania projektów i analiza celu. Uzupełnienie W01–W06 i C06 | Przypinam i odpinam projekt i odtwarzam usunięty cel. Zakończenie zadania nie zamyka celu. |
| 8 · 0.8 | Wydajność, dostępność, obsługa błędów | Testujemy długie listy, duży tekst, klawiaturę, brak miejsca i utratę połączenia. |
| 9 · 0.9 | Pełny odbiór P0 | Sprawdzamy wszystkie 27 wymagań, aktualizację ze starszej wersji, import oraz próbę z pięcioma użytkownikami. |
| 10 · 1.0 | Pierwsze stabilne wydanie | Działa instalacja na iPhonie i Androidzie, instrukcja, link i kod QR. Udostępnianie aplikacji nie ujawnia wpisów. |

## Stan wersji 0.14.0

[Ustawianie kolejności](docs/przewodnik.md#jak-zmienić-kolejność-zadań) działa osobno dla każdego widoku w **Moich zadaniach**. **Do zrobienia** to lista gotowych działań. **Wszystkie otwarte** obejmuje też otwarte zadania z kalendarza i listy **Czekam**.

[Grupowe przenoszenie](docs/przewodnik.md#jak-przenieść-kilka-zadań-naraz) obejmuje wybrane wpisy na jednej stronie. Podgląd pokazuje skutki zmiany przed zapisem, a przycisk **Cofnij** przywraca poprzedni plan. Pomoc wyjaśnia, [kiedy wystarczy zadanie, a kiedy warto dodać projekt](docs/przewodnik.md#cel-projekt-czy-zadanie).

Nowe sprawy bez wybranej listy trafiają do skrzynki. Można je od razu zaplanować na dziś, wskazać inny dzień lub zapisać oczekiwanie. [Od skrzynki do wykonania](docs/przewodnik.md#od-skrzynki-do-wykonania) opisuje ten przepływ na przykładzie notatki.

„Zrobię od razu” pozwala zapisać otwarte zadanie lub potwierdzić jego wykonanie. [Lista notatek](docs/przewodnik.md#co-oznaczają-ikony-przy-notatkach) pokazuje powiązania i pozwala zmieniać stan zadania.

[Notatki można układać ręcznie](docs/przewodnik.md#jak-zmienić-kolejność-notatek) przez przeciąganie lub wybór pozycji. Edycja zachowuje miejsce wpisu.

Na długich stronach [powrót na górę](docs/przewodnik.md#jak-poruszać-się-po-aplikacji) znajduje się pod stopką, dzięki czemu nie zasłania dzwonka aktualizacji.

[Ćwiczenie z szybką notatką](docs/przewodnik.md#od-szybkiej-notatki-do-celu) pozwala przejść od zapisu myśli do zadań lub zakupów widocznych na karcie celu. Z każdej próby można wrócić do zwykłej aplikacji.

[Szybka notatka](docs/przewodnik.md#jak-zamienić-notatkę-w-zadania-lub-zakupy) może stać się zadaniem, kilkoma zadaniami lub produktami na nowej albo istniejącej liście. Zakupy można powiązać z celem lub zadaniem, a notatkę także z listą zakupów.

Samouczek w aplikacji zawiera osobny temat **Notatki i zakupy** z interaktywną listą, opisem dyktowania i ćwiczeniem na fikcyjnych danych.

Przed pierwszym wydaniem stabilnym dodaliśmy [szybkie notatki, zakupy i dyktowanie](docs/przewodnik.md#notatki-zakupy-i-dyktowanie). Pozostaje sprawdzenie mikrofonu i wprowadzania głosowego z klawiatury na fizycznych urządzeniach.

Dodaliśmy [potwierdzenia i komunikaty o błędach](docs/przewodnik.md#skąd-wiem-czy-zmiana-się-zapisała) w obu językach, także podczas pracy bez internetu.

Przed rozszerzeniem zakresu modułów dodaliśmy [polski i angielski interfejs](docs/przewodnik.md#jak-zmienić-język), pomoc, samouczek i zaproszenia w obu językach. Wybór znajduje się w menu pod motywami, tak jak w Fiszce.

W etapie 9 przeprowadziliśmy [przegląd techniczny 27 wymagań](docs/odbior-0.9.md). Działa [ćwiczenie na fikcyjnych danych](https://kloosekdev001.github.io/cele/proba.html). Przed zamknięciem odbioru pozostają [próba z pięcioma osobami](docs/proba-0.9.md) i sprawdzenie aplikacji na fizycznych telefonach, w tym obsługi czytników ekranu.

### Wcześniejsze etapy

Działają własne listy, czytanie z opcjonalnym licznikiem, komentarze, historia zmian i refleksje. Wersja 0.4.1 wprowadziła [samouczek i przewodnik](docs/przewodnik.md) oraz nawigację w stylu Fiszki. W 0.4.4 uprościliśmy przechodzenie między krokami samouczka. Od 0.4.2 można udostępnić aplikację przez wiadomość, link lub kod QR. Od 0.4.3 wygląd może dostosowywać się do ustawień urządzenia. W 0.4.5 przyspieszyliśmy połączenie celów z pojedynczymi zadaniami. Działają trwała lista zadań, wyszukiwanie, filtry, przypinanie i odpinanie. W 0.5.0 dodaliśmy [skrzynkę i listy GTD](docs/przewodnik.md#jak-uporządkować-skrzynkę), widok „Dzisiaj”, kalendarz i konteksty. W 0.6.0 działają projekty tworzone bezpośrednio lub ze skrzynki, filtr projektu w „Następnych” oraz [przegląd tygodnia](docs/przewodnik.md#jak-zrobić-przegląd-tygodnia) z możliwością wznowienia. Projekt może wskazywać cel ze swojego formularza. Zadania dziedziczą ten cel. W 0.7.0 z karty celu można zakładać i przypinać projekty, przeglądać działania i oczekiwania oraz sprawdzać ostatni wykonany krok. Działają też [wspólne wyszukiwanie i kosz](docs/przewodnik.md#jak-znaleźć-wpis-w-obu-modułach) z ochroną nowszych przypisań. W 0.8.0 długie listy mają wybór zakresu, można podać numer pozycji celu i ponowić otwieranie bazy. [Testy etapu 8](docs/proba-0.8.md) obejmują 3600 wpisów, klawiaturę, powiększenie i awarie. Makiety z etapu 0 są dostępne w [osobnym pliku](docs/makiety.html).

## Etap 4 · Próba na telefonach

C01–C07 przeszły w WebKit i Chromium na ekranie 360 × 640 z zegarem ustawionym na trzy kolejne dni. Sprawdziliśmy przeglądy przez północ, uruchomienie bez serwera, eksport, odtworzenie w drugim profilu i powrót po zamknięciu połączenia z bazą. W 0.4.0 poprawiliśmy też dostęp do czytania i zamykania karty celu.

**Pozostaje otwarte** sprawdzenie na fizycznym iPhonie i telefonie z Androidem według [planu próby](docs/proba-0.4.md). Na obu urządzeniach trzeba zweryfikować start z ikony, działanie po uśpieniu, obsługę klawiaturą ekranową i pliki kopii oraz rozwiązać wykryte problemy z zapisem i ergonomią.

Po 1.0 rozważymy funkcje P1, zaczynając od przypomnień i cykliczności. Decyzję podejmiemy na podstawie prób użytkowych.
