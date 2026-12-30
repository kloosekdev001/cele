# Plan rozwoju Cele

Numery wersji oznaczają planowane wydania. Faktycznie opublikowane zmiany opisuje [historia](CHANGELOG.md). Identyfikatory prowadzą do [wymagań P0](docs/wymagania.md). P0 określa zakres wersji 1.0, więc poszczególne wydania próbne obsługują tylko część funkcji.

| Etap | Zakres | Jak sprawdzimy rezultat |
| --- | --- | --- |
| 0 | Specyfikacja, architektura, makiety, licencja i GitHub Pages | Z repozytorium można dotrzeć do projektu ekranów i zasad zapisu. Publiczny podgląd pokazuje wyłącznie przykłady. |
| 1 · 0.1 | Podstawa PWA, dwa wejścia, motywy, dane i kopia. T01–T06, W01 | Po pierwszym pobraniu otwieram aplikację bez sieci. Mogę wyeksportować i odtworzyć ustawienia. Widać, które funkcje są jeszcze w przygotowaniu. |
| 2 · 0.2 | Dodawanie, edycja, zmiana kolejności i stanu. C01–C03, C07, lokalna część W05–W06 | Tworzę trzy cele, zmieniam ich układ bez myszy, odkładam i przywracam jeden z nich. Po restarcie i imporcie na drugim urządzeniu widzę ten sam porządek. |
| 3 · 0.3 | Czytanie, komentarze i refleksje. C04–C06 | Kończę sesję, wracam do poprzedniego brzmienia na osi czasu i znajduję komentarz. Powiązane zadania pojawią się w 0.7. |
| 4 · 0.4 | Próba samodzielnego modułu przez kilka dni | Na telefonie sprawdzamy siedem scenariuszy z projektu modułu. Rozwiązujemy błędy zapisu i ergonomii przed pracą nad GTD. |
| 5 · 0.5 | Skrzynka, decyzje, kalendarz i konteksty. Z01–Z06 | Każdy wariant jednoetapowy trafia na właściwą listę. „Dzisiaj” nie powiela pozycji. |
| 6 · 0.6 | Projekty i przegląd tygodnia. Z07–Z08 oraz wariant projektu w Z02 | Znajduję projekt bez kroku. Wznawiam przerwany przegląd i dopisuję działanie. |
| 7 · 0.7 | Połączenie modułów. W01–W06, uzupełnienie C06 | Tworzę zadanie z celu, odpinam projekt i odtwarzam usunięty cel. Zakończenie zadania nie zamyka celu. |
| 8 · 0.8 | Wydajność, dostępność, obsługa błędów | Testujemy długie listy, duży tekst, klawiaturę, brak miejsca i utratę połączenia. |
| 9 · 0.9 | Pełny odbiór P0 | Sprawdzamy wszystkie 27 wymagań, aktualizację ze starszej wersji, import oraz próbę z pięcioma użytkownikami. |
| 10 · 1.0 | Pierwsze stabilne wydanie | Działa instalacja na iPhonie i Androidzie, instrukcja, link i kod QR. Udostępnianie aplikacji nie ujawnia wpisów. |

## Najbliższa kolejność prac w 0.1

1. Zbudować nagłówek, nawigację, wspólne kontrolki i motywy Fiszki. Sprawdzić 360 px, klawiaturę i powiększenie.
2. Dodać zapis ustawień, otwieranie bazy, wersjonowanie oraz próbę eksportu i odtworzenia fikcyjnych danych.
3. Dodać manifest, ikony, działanie offline i bezpieczną aktualizację. Sprawdzić połączenie z niezależną instalacją Fiszki na tym samym urządzeniu.
4. Zastąpić stronę makiet wersją próbną dopiero po sprawdzeniu instalacji i ponownego otwarcia offline. Zachować makiety w dokumentacji.

Po 1.0 rozważymy funkcje P1, zaczynając od przypomnień i cykliczności. Decyzję podejmiemy na podstawie prób użytkowych.
