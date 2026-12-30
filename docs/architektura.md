# Architektura i dane

## Dystrybucja

Od wersji 0.1 katalog `docs/` zawiera aplikację, statyczny podgląd makiet i dokumentację. Docelowo GitHub Pages ma udostępnić aplikację pod ścieżką `/cele/`. Projekt zakłada HTML, CSS i JavaScript z lokalnymi zasobami, bez kont, serwera danych i zewnętrznych skryptów. Przeglądarka pobiera statyczne pliki. Dane użytkownika nie trafiają do repozytorium.

Manifest, adres startowy i zakres service workera muszą pozostać wewnątrz `/cele/`. Ścieżki zasobów są względne. Nowa pamięć podręczna otrzymuje nazwę `cele-assets-<wersja>`. Aktywujemy ją po pobraniu kompletu plików. Proponujemy przeładowanie po zapisie formularza. Przy błędzie zachowujemy poprzednią działającą wersję. Usuwamy tylko własne stare pamięci podręczne.

**Granica prywatności.** Pod wspólnym adresem kloosekdev001.github.io aplikacje Cele i Fiszka mają ten sam origin. Osobne nazwy magazynów zapobiegają kolizjom, ale nie odcinają dostępu innym skryptom tej domeny. Przed przyjęciem prywatnych danych zalecana jest osobna domena. Zmiana domeny po wydaniu wymaga eksportu i importu. Profil przeglądarki i plik kopii nie zapewniają szyfrowania aplikacyjnego.

## Zapis w wersji 0.1

Baza IndexedDB `cele` w wersji 1 zawiera magazyn `preferences`. Rekord `current` przechowuje motyw, rozmiar, lokalny czas ostatniego wygenerowania kopii w formacie ISO UTC oraz licznik zmian. Pierwsze ustawienia domyślne nie wymagają zapisu. Zmiana numeru rewizji w innej karcie powoduje odrzucenie zapisu i ponowne wczytanie ustawień. Wersja 0.1 nie wymaga localStorage.

Kopia JSON w schemacie 1 zawiera wyłącznie `app` o wartości `cele`, numer `schema`, czas `exportedAt` i obiekt `settings` z kluczami `theme` i `size`. Wczytujemy pliki z rozszerzeniem JSON do 64 KB. Nieznane pola i wersje są odrzucane, aby nie pominąć danych przy imporcie. Przykładowe cele i zadania są częścią interfejsu.

Przy każdej zmianie zasobów należy podnieść identyfikator pamięci podręcznej w `sw.js` i sprawdzić kompletność listy plików. Publiczne makiety i zrzut dla README nie są częścią pakietu offline.

## Model do wdrożenia w kolejnych wersjach

IndexedDB `cele` przechowuje treść i relacje. Identyfikatory są trwałe i niezależne od pozycji. Czas zdarzeń zapisujemy w UTC, daty bez godziny jako lokalne YYYY-MM-DD. Daty z godziną zachowują informację o strefie. localStorage z prefiksem `cele-` może zawierać odtwarzalne preferencje wyglądu.

| Zbiór | Najważniejsze pola i zasady |
| --- | --- |
| Cele | Id, treść, opis, kryterium, wymarzona data, stan, data osiągnięcia, daty utworzenia i zmiany, oznaczenie kosza. |
| Kolejność | Tablica identyfikatorów aktywnych celów, każdy dokładnie raz. Pozycja wynika z indeksu. Zmiana stanu i tablicy w jednej transakcji. |
| Komentarze | Id, id celu, treść, czas utworzenia i ostatniej poprawki. Usunięcie kasuje tekst. |
| Historia | Id celu, czas, rodzaj zdarzenia, poprzednie pola celu lub zmiana stanu. Bez kopii treści komentarzy. |
| Sesje | Id, rodzaj przeglądu, rozpoczęcie, etap, pominięcia, koniec i lokalny dzień zakończenia. Kolejne potwierdzenie tego samego id nie zwiększa licznika. |
| Projekty | Id, rezultat, notatka, stan, opcjonalne id celu. Brak kroku wyliczamy z otwartych działań i oczekiwań. |
| Sprawy | Id, rodzaj, tekst, notatka, lista, stan, poprzednia lista, konteksty, wykonanie, termin graniczny, oczekiwanie, data sprawdzenia, opcjonalne id projektu lub celu. |
| Ustawienia | Motyw, licznik czytań i preferencje. Trwała kopia ustawień w bazie ułatwia atomowy import. |

## Reguły powiązań

- Jeden cel może mieć wiele projektów i zadań. Zadanie należące do projektu dziedziczy cel przez projekt. Nie zapisujemy drugiego łącza.
- Samodzielne zadanie może wskazywać jeden cel. Przy przeniesieniu do projektu pokazujemy wynik zmiany powiązania przed zapisem.
- Po przeniesieniu rodzica do kosza dzieci pozostają aktywne. Dawne relacje zapisujemy przy pozycji w koszu. Przywracamy tylko wolne powiązania po sprawdzeniu istnienia obu stron. Konflikty pokazujemy użytkownikowi.
- Widoki „Dzisiaj”, „Brak kroku” i statystyki wynikają z danych źródłowych. Nie zapisujemy duplikatów. Zamknięcie projektu nie oznacza osiągnięcia celu.

## Kopia, migracja i awarie

1. Eksport zapisuje wersję schematu, czas, wszystkie zbiory i ustawienia w jednym pliku JSON. Informujemy o jawnej treści i ryzyku utraty jedynej kopii po wyczyszczeniu przeglądarki.
2. Przed importem sprawdzamy typ pliku, wersję, strukturę, daty, stany, unikalność id, kolejność i spójność relacji. Starszą obsługiwaną wersję migrujemy w pamięci. Przyszłą wersję odrzucamy bez zapisu.
3. Pokazujemy liczbę wpisów i możliwość pobrania poprzedniej kopii. Po potwierdzeniu zastępujemy całość w jednej transakcji. Po sukcesie odświeżamy preferencje. Anulowanie lub błąd nie zmienia danych.
4. Aktualizacja schematu odbywa się w transakcji zmiany wersji. Inne otwarte karty prosimy o zamknięcie po zapisaniu formularzy. Przy konflikcie edycji zachowujemy szkic i pokazujemy aktualny zapis.
5. Przy braku miejsca lub niedostępnej bazie nie potwierdzamy zapisu. Użytkownik może skopiować tekst i ponowić próbę. Pola i importowane treści renderujemy wyłącznie jako tekst.

Przy odbiorze odtwarzamy kopię w czystym profilu. Sprawdzamy także przerwany zapis, plik z brakującym projektem, powtórzonym id, nowszym schematem i tekstem zawierającym znaczniki HTML. Przed wydaniem sprawdzamy, czy aktualizacja Cele pozostawia zasoby oraz dane Fiszki bez zmian.
