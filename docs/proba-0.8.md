# Próba wersji 0.8

## Długie listy

Test `node tests/cele.cjs --large` uruchamia lokalny serwer i czysty profil Chromium. Wariant `node tests/cele.cjs --large --webkit` uruchamia WebKit. Potrzebne są Node.js, Playwright i odpowiednie przeglądarki. Dane są fikcyjne. W profilu powstaje 500 celów, 100 projektów i 3000 zadań oraz przegląd tygodnia w toku. Po przygotowaniu zasobów serwer przestaje odpowiadać. Test ponownie otwiera aplikację i wyszukuje słowo wspólne dla wszystkich 3600 tytułów.

| Pomiar dla tego zestawu | 0.7.0 | 0.8.0 |
| --- | ---: | ---: |
| Elementy HTML i SVG po uruchomieniu | 90 630 | 3 115 |
| Wyniki wyświetlane jednocześnie | 3600 | 50 |
| Wyniki dostępne w wyszukiwarce | 3600 | 3600 |

Liczba elementów obejmuje także ukryte sekcje. Test wypisuje czas od początku nawigacji do sprawdzenia gotowości przycisku skrzynki i czas obsługi zapytania wraz z obliczeniem układu strony. Pomiary zależą od sprzętu i obciążenia. Sprawdzamy ograniczenie liczby elementów i dostępność wszystkich wpisów. Nie ustalamy limitu czasu na podstawie pojedynczego pomiaru.

## Sprawdzone scenariusze

- W Chromium i WebKit można otworzyć ostatnią stronę, znaleźć pojedynczą pozycję z końca zbioru, przejść do projektu i rozwinąć grupę „Następne działania” w przeglądzie tygodnia.
- Próba nadania pozycji 501 na liście 500 celów pozostawia formularz otwarty. Enter przenosi cel z pozycji 51 na 500. Opcja „Na początek” wraca na pierwszą stronę. Czytanie pokazuje wszystkie 500 celów we właściwej kolejności.
- Brak miejsca w trakcie edycji zadania 2951 pozostawia poprzedni zapis i szkic w formularzu. Po ponownej próbie fokus wraca do zadania. Zmiana pozostaje po restarcie offline.
- Układ list sprawdzono przy szerokościach 320, 360 i 1280 pikseli z tekstem 200%. Sprawdzono klawiaturę, przejście do treści oraz widoczność komunikatu po błędzie zapisu.
- Po symulowanym błędzie otwierania IndexedDB zapis jest zablokowany. Powtórzenie odczytu przywraca wcześniej zapisane dane i odblokowuje formularze. Test symuluje także zgłoszenie przez przeglądarkę utraty i odzyskania sieci.
- Główny zestaw testów Chromium dodatkowo wymusza błąd zapisu list podczas importu kopii. Po odświeżeniu pozostają wcześniejsze ustawienia.

## Do sprawdzenia na urządzeniach

Na fizycznym iPhonie i telefonie z Androidem pozostają do sprawdzenia instalacja, powrót z uśpienia, duża klawiatura ekranowa oraz czytniki VoiceOver i TalkBack. Na obu urządzeniach warto sprawdzić, czy po wyborze zakresu czytnik odczytuje pierwszy wpis, a po przeniesieniu celu podaje nową pozycję. Przed próbami z danymi użytkownika należy utworzyć kopię. Do symulowanych awarii używamy osobnych profili z fikcyjnymi wpisami.
