# Architektura i dane

## Dystrybucja

Od wersji 0.1 katalog `docs/` zawiera aplikację, statyczny podgląd makiet i dokumentację. GitHub Pages udostępnia aplikację pod ścieżką `/cele/`. Projekt zakłada HTML, CSS i JavaScript z lokalnymi zasobami, bez kont, serwera danych i zewnętrznych skryptów. Przeglądarka pobiera statyczne pliki. Dane użytkownika nie trafiają do repozytorium.

Manifest, adres startowy i zakres service workera muszą pozostać wewnątrz `/cele/`. Ścieżki zasobów są względne. Nowa pamięć podręczna otrzymuje nazwę `cele-assets-<wersja>`. Aktywujemy ją po pobraniu kompletu plików. Proponujemy przeładowanie po zapisie formularza. Przy błędzie zachowujemy poprzednią działającą wersję. Usuwamy tylko własne stare pamięci podręczne.

**Granica prywatności.** Pod wspólnym adresem kloosekdev001.github.io aplikacje Cele i Fiszka mają ten sam origin. Osobne nazwy magazynów zapobiegają kolizjom, ale nie odcinają dostępu innym skryptom tej domeny. W 0.4 zachowujemy dotychczasowy adres, aby umożliwić aktualizację i migrację ustawień. Przed pierwszym zapisem informujemy o granicach prywatności. Dla pełnej izolacji od pozostałych aplikacji zalecana jest osobna domena. Zmiana domeny po wydaniu wymaga eksportu i importu. Profil przeglądarki i plik kopii nie zapewniają szyfrowania aplikacyjnego.

## Wspólny wygląd z Fiszką

Wzorem dla 0.4.1 jest [wydanie telefoniczne Fiszki](https://github.com/kloosekdev001/fiszka/blob/ed779d592a519ac777ba3316d86e2ac9db85b9ae/telefon/index.html). W kolejnych modułach korzystamy ze stylów w `cele.css` i lokalnego kroju Inter. Pięć stałych motywów ustala kolory przez zmienne CSS. Wybór motywu w menu i w ustawieniach zmienia tę samą preferencję Cele. Fiszka zachowuje własne ustawienia.

- Karty `.paper` mają delikatną ramkę i zaokrąglenie 20 px. Na telefonie przyciski modułu trafiają pod opis i miniaturę.
- Główne działanie ma klasę `.primary`, pomocnicze `.secondary`, czytanie i nauka `.study`, przykłady `.explore`. Linki w tekście są podkreślone. Kolory pochodzą z aktywnego motywu.
- Przyciski dotykowe mają co najmniej 44 px wysokości. Ikony pochodzą z symboli SVG w `index.html`. Przy dynamicznym tworzeniu elementów używamy `icon()` z `icon.js`. Przycisk z samą ikoną wymaga nazwy dostępnej dla czytników ekranu.
- Miniatury szlaku i rejsu powstały dla Cele. Zachowujemy znak wschodzącego słońca i własne ilustracje krajobrazowe. Wszystkie grafiki interfejsu przechowujemy lokalnie i uwzględniamy w `sw.js`.
- Samouczek przechowuje tylko numer bieżącego kroku w pamięci strony. Ćwiczenie nie otwiera bazy ani nie zapisuje sesji. Zrzuty do przewodnika można odtworzyć poleceniem `GUIDE_PREVIEW=/tmp/cele node tests/cele.cjs --guide --webkit`.

W trybie systemowym w bazie oraz w kopii zapisujemy `settings.theme` o wartości `system`. W atrybucie `data-theme` dokumentu ustawiamy aktualny wariant `light` lub `dark` zgodnie z `prefers-color-scheme`. Zmiana wyglądu urządzenia aktualizuje tylko kolory strony i metadane `theme-color`. Nie zmienia rewizji danych. Wersje sprzed 0.4.3 nie rozpoznają wartości `system`.

## Porządkowanie notatek i zakupów od 0.11

W schemacie 9 notatka może wskazywać listę przez `shoppingId`, a lista cel lub zadanie przez `goalId` lub `taskId`. Każdy wpis ma najwyżej jedno bezpośrednie powiązanie. Widok celu uwzględnia też listy powiązane przez zadania. Migracja ze schematu 8 sprawdza poprzednią strukturę, uzupełnia nowe pola wartością `null` i ponownie sprawdza powiązania. Tak samo działa import kopii.

Moduł `organize.js` przygotowuje zmiany na podstawie aktualnego tekstu w edytorze. Zapis wyniku i aktualizacja albo usunięcie notatki odbywają się w jednej transakcji. Przy dopisywaniu produktów zachowujemy identyfikatory i stan istniejących pozycji. Usunięcie listy odpina notatki. Trwałe usunięcie celu lub zadania oraz zamiana sprawy w projekt odpinają bezpośrednio powiązane notatki i listy.

## Notatki i zakupy od 0.10

Schemat 8 dodaje do rekordu `goals` tablice `notes` i `shopping`. Przy aktualizacji obie zaczynają jako puste. Elementy mają własne identyfikatory oraz daty utworzenia i ostatniej zmiany. Notatka zawiera tekst oraz opcjonalne powiązanie przez `goalId` lub `taskId`. Co najwyżej jedno z tych pól może być wypełnione. Wpis przeniesiony do kosza zachowuje powiązanie. Trwałe usunięcie lub zamiana sprawy w projekt odpina notatki w tej samej transakcji.

Lista zawiera nazwę, flagę `later` i uporządkowaną tablicę `items`. Produkt ma odrębny identyfikator, tekst oraz flagę `bought`. Przy braku nazwy listy widok pokazuje jej pierwszy produkt. Przy imporcie odrzucamy powtórzone identyfikatory, nieprawidłowe typy i nieistniejące powiązania. Pełne kopie w schematach 2–7 tworzą puste zbiory notatek i zakupów. Podsumowanie importu ostrzega przed zastąpieniem obecnych danych.

Moduł `dictation.js` dopuszcza rozpoznawanie w przeglądarce tylko po potwierdzeniu dostępności lokalnego pakietu dla języka interfejsu i ustawieniu `processLocally` na `true`. Brak pakietu lub obsługi pozostawia wprowadzanie z klawiatury. Cele nie pobierają pakietów, nie wysyłają dźwięku i nie zapisują nagrań. Dyktowanie klawiatury systemowej podlega ustawieniom urządzenia i dostawcy klawiatury.

## Komunikaty po zapisie od 0.9.2

Potwierdzenie operacji wywołujemy przez `feedback()` po pomyślnym zakończeniu transakcji. Przy dłuższym oczekiwaniu `saving()` sygnalizuje trwający zapis. Komunikat ma rolę `status`, pozostawia fokus na kontrolce i trafia do aktywnego okna. Jednocześnie widoczny jest jeden pasek z wynikiem lub akcją, np. „Cofnij”.

Błąd zapisu pozostawia formularz otwarty. Widoczny komunikat z rolą `alert` otrzymuje fokus. Po zatwierdzeniu transakcji błąd odświeżenia widoku ma osobny komunikat, żeby użytkownik mógł uniknąć powtórnego wpisu. Przy imporcie tylko `DataError` zawiera tekst przeznaczony dla użytkownika. Nie wysyłamy raportów o błędach.

## Język interfejsu od 0.9.1

Językiem domyślnym jest polski. W menu wybieramy `pl` lub `en`. Preferencja `cele-ui-language` w localStorage jest osobna dla Cele i niezależna od ustawień Fiszki. Nie wchodzi do kopii JSON. Brak zapisu preferencji nie blokuje przełączania języka. Karta ćwiczeń nie zapisuje wyboru.

Moduł `i18n.js` wiąże teksty i atrybuty szablonu przed pierwszym odczytem bazy. Słownik `en.js` zawiera odpowiedniki polskich napisów. Przy zmianie języka odświeżamy teksty, atrybut `lang`, daty i widoki bez przeładowywania dokumentu. Przy dodawaniu komunikatu przekaż jego stałą część do `msg()`. Treści wpisów, notatek i kontekstów użytkownika przekazuj do widoku bezpośrednio. Wartości identyfikatorów, stanów w bazie oraz adresy ekranów nie zależą od języka.

Parametr `lang=en` otwiera angielski widok. W pustym profilu wybór zostaje zapamiętany. Osoba z zapisaną preferencją może zmienić ją w menu. Dwa manifesty zachowują ten sam identyfikator aplikacji i zakres. Angielski manifest wskazuje `?defaultLang=en` jako język startowy dla nowego profilu po instalacji. Wcześniejszy ręczny wybór ma przed nim pierwszeństwo. Oba manifesty, słownik i oba kody QR są dostępne offline.

## Zaproszenie do aplikacji

Moduł `share.js` pobiera adres z publicznego pola `og:url` w `index.html`. Wiadomość składa się wyłącznie ze stałej treści i adresu. W wariancie bez opisu do Web Share API przekazujemy jedynie pole `url`. Otwarcie okna niczego nie wysyła. Schowek i udostępnianie uruchamiają się tylko po wybraniu odpowiedniego przycisku.

Kod w `art/instalacja.png` powstał lokalnie z adresu `https://kloosekdev001.github.io/cele/?instalacja=1` przy użyciu biblioteki Python qrcode. Obraz ma 410 × 410 px, poziom korekcji M i margines czterech modułów. Jest częścią pamięci offline. Angielski odpowiednik `art/instalacja-en.png` prowadzi do tego samego adresu z dodatkowym parametrem `&lang=en`. Po zmianie adresu wygeneruj odpowiedni kod ponownie i sprawdź odczyt ze zrzutu ekranu. Sprawdź również adres ikony w `og:image` oraz odnośniki w dokumentacji.

## Wyświetlanie długich list w wersji 0.8

Moduł `pages.js` dzieli przefiltrowane i posortowane wpisy na strony po 50. Zachowuje bieżący zakres przy ponownym rysowaniu i ogranicza go do ostatniej istniejącej strony po usunięciu wpisów. Po edycji może przejść do strony wpisu według identyfikatora. Zmiana filtra ustawia początek wyników. Pozycja celu i operacje przesuwania używają numeru z pełnej listy. Przegląd tygodnia tworzy wiersze po rozwinięciu danej grupy. Tryb czytania tworzy pełną listę po otwarciu.

Numery stron i zapytania pozostają w pamięci widoku. Baza nadal przechowuje całą kolekcję w jednym rekordzie. Podział na strony ogranicza liczbę elementów interfejsu. Odczyt, walidacja i zapis nadal zależą od rozmiaru danych.

## Tryb próbny w wersji 0.9

Strona `proba.html` ładuje interfejs z `index.html`. Gdy w pamięci podręcznej jest starsza wersja bez obsługi ćwiczenia, pokazuje komunikat o aktualizacji i przerywa start. Moduł `proba.js` dołącza instrukcję przed uruchomieniem aplikacji. Obecność panelu próby wyznacza wybór magazynu w `app.js`. Zmiana fragmentu adresu nie przełącza magazynu. Od wersji 0.11.2 wyjście z próby ładuje zwykły dokument aplikacji przez `location.replace`. Wariant `practice=organize` pobiera kroki z samouczka i otwiera standardowy edytor notatki oraz kartę przykładowego celu.

Moduł `trial-store.js` udostępnia ten sam odczyt i zapis z kontrolą rewizji i walidacją co zwykły magazyn. Trzyma fikcyjne dane tylko w pamięci dokumentu. Nie otwiera IndexedDB, nie importuje ani nie eksportuje plików. Próba nie rejestruje własnego service workera i nie zbiera odpowiedzi. Zwykła aplikacja buforuje pliki próby w ramach własnej instalacji offline. Oddzielenie widoków nie zmienia granicy prywatności wspólnej domeny.

## Zapis w wersji 0.9.0

Wersje 0.8 i 0.9 korzystają ze schematu 7 wprowadzonego w 0.7. Po błędzie pierwszego odczytu można ponowić otwarcie i walidację bazy. Zapis pozostaje zablokowany do udanego odczytu. Błąd limitu pamięci ma osobny komunikat. Szkic pozostaje w otwartym formularzu do ponowienia lub anulowania. Odświeżenie aplikacji może usunąć niezapisany tekst.

Po nieoczekiwanym zamknięciu połączenia następna operacja otwiera bazę ponownie. Po zgłoszeniu konfliktu ponownie odczytujemy stan. Jeśli rewizja i pełne dane są identyczne jak przed zapisem, dopuszczamy jedną ponowną próbę z pierwotną rewizją. Wykrycie zmiany blokuje zapis. Błędy braku miejsca nie powodują ponowienia. Zmiana wersji bazy w innej karcie blokuje zapis do czasu odświeżenia. Po powrocie z tła odczytujemy aktualną rewizję i odświeżamy widok, jeśli nie trwa zapis, przeciąganie ani edycja. Zmiana w innej karcie podczas edycji nadal wywołuje kontrolę konfliktu.

Baza IndexedDB `cele` w wersji 9 zachowuje magazyn `preferences` z rekordem `current` i magazyn `lists` z rekordem `goals`. Zmiana wersji odbywa się w jednej transakcji. Przy aktualizacji z 0.1 lub 0.2 do ustawień dochodzi widoczny domyślnie licznik. Każdy cel z 0.2 dostaje puste tablice komentarzy i historii. Kolejność, pozycje w koszu i daty osiągnięć z 0.2 pozostają bez zmian. Przy aktualizacji z 0.3–0.4.4 dodajemy do rekordu `goals` pustą tablicę `tasks`, zachowując ustawienia, kolejność, pełną historię, komentarze i sesje. Przy aktualizacji z 0.4.5 sprawdzamy stare zadania i dodajemy do każdego pola planowania. Lista przyjmuje wartość `next`, znacznik zmiany pochodzi z daty wykonania lub utworzenia. Zachowujemy identyfikatory, stan, notatki, powiązania i kolejność. Przy konflikcie między kartami zapis jest odrzucany, a wpisany tekst pozostaje w otwartym edytorze.

Kopia JSON w schemacie 9 zawiera `app` o wartości `cele`, numer `schema`, czas `exportedAt` w ISO UTC, ustawienia `settings` z polami `theme`, `size` i `counter`, tablicę `goals`, kolejność `order`, zakończone przeglądy `sessions` oraz notatki `notes`, zakupy `shopping`, zadania `tasks`, projekty `projects`, przeglądy tygodnia `weekly` i powiązania do przywrócenia `recovery`.

- Cel zawiera treść, opis, kryterium, datę docelową, stan, daty utworzenia i zmian, daty osiągnięć, metadane kosza, komentarze i historię. Pozycję w koszu liczymy od zera.
- `comments` przechowuje identyfikator, treść, wybrany temat oraz daty dodania i edycji. Oś czasu łączy aktualne komentarze z `history`, datą utworzenia i dawnymi osiągnięciami. W historii zapisujemy poprzednie pola celu, zmiany stanu, przeniesienie do kosza i przywrócenie. Nie kopiujemy komentarzy ani nie zapisujemy przesunięć na liście.
- Każda sesja ma identyfikator, czas rozpoczęcia i zakończenia w UTC oraz lokalny dzień zakończenia. Ukrycie licznika zmienia tylko widok. Ponowne potwierdzenie tego samego identyfikatora nie dopisuje sesji.
- Zadanie ma unikalny identyfikator `id`, treść `title`, notatkę `note`, czas utworzenia `created`, czas wykonania `completed` lub `null` oraz `goalId` wskazujące istniejący cel lub `null`. Oba widoki korzystają z jednego rekordu zadania. Liczniki wynikają z listy zadań.
- `list` określa położenie sprawy. `next`, `calendar` i `waiting` to działania. `inbox`, `someday` i `reference` służą do zbierania spraw, pomysłów i materiałów. Daty `completed` i `cancelled` wykluczają się i dotyczą wyłącznie działań. Zamknięcie zachowuje listę. Znaczniki `modified` i `trashed` przechowują ostatnią zmianę i ewentualne przeniesienie do kosza. `contexts` to tablica nazw bez duplikatów.
- Daty kalendarzowe przechowujemy lokalnie w formacie `RRRR-MM-DD`, godziny jako `GG:MM`. Kalendarz wymaga daty `day`, opcjonalnie godziny `time`. Oczekiwanie wymaga opisu `waiting`, opcjonalnie daty przeglądu `review`. Termin `due` jest niezależny. Nieustawione pola planu mają wartość pustego tekstu.
- Moduł `planner.js` wylicza „Dzisiaj” z otwartych działań w kolejności zaległości, plan, termin, przegląd. Pierwsze spełnione kryterium wyznacza sekcję, a widok zachowuje pozostałe informacje. Wczorajsza data przeglądu sama w sobie nie powoduje zaległości. Aktualizujemy widok po lokalnej północy i powrocie z tła.
- W koszu zachowujemy identyfikator celu w zadaniu. Przypisanie zadania do innego celu zastępuje ten identyfikator. Trwałe usunięcie celu zeruje pozostałe odwołania do niego w tej samej transakcji.

### Projekty i przegląd tygodnia

Aktualizacja z 0.5 oraz odtwarzanie kopii w schemacie 5 zachowują dotychczasowe listy i powiązania. Każde zadanie otrzymuje `projectId: null`. Nowe zbiory projektów i przeglądów tygodnia są puste. Migracja bazy, zamiana sprawy w projekt z pierwszym krokiem i zamknięcie projektu z decyzją o zadaniach odbywają się każdorazowo w jednej transakcji.

- Projekt ma `id`, wynik `title`, notatkę `note`, opcjonalny `goalId`, daty `created`, `modified` oraz daty zamknięcia `closed` i przeniesienia do kosza `trashed`. Brak daty oznacza `null`. Wskaźniki „Brak kroku”, „Czekam” i „W toku” są obliczane na podstawie otwartych działań i oczekiwań poza koszem.
- Tylko działanie lub oczekiwanie może mieć `projectId`. Zadanie powiązane z projektem ma `goalId: null` i dziedziczy cel przez projekt. Zamknięty projekt nie może zawierać otwartych zadań. Odłączenie zadania przy zamykaniu projektu przenosi cel projektu na zadanie.
- `weekly.current` to `null` albo rozpoczęty przegląd z datą `started`, numerem etapu `step` od 0 do 2 i listą pominiętych etapów `skipped`. Powrót do etapu usuwa informację o jego pominięciu. Po potwierdzeniu do `weekly.history` trafiają `started`, `finished`, lokalny dzień `day` i `skipped`. Po siedmiu dniach kalendarzowych od ostatniego zakończenia pojawia się skrót na ekranie głównym. Przeglądy tygodnia są niezależne od sesji czytania celów.

### Powiązania i wyszukiwanie

Przy migracji z wersji 6 projekty otrzymują `trashed: null`. Dla celów już w koszu odtwarzamy wykaz istniejących powiązań. Zapisujemy go w tym samym rekordzie co pozostałe dane. Każdy element `recovery` wskazuje rodzica w koszu (`kind`, `id`) i zależny wpis (`child`, `childId`). Dopuszczalne pary to cel i projekt, cel i zadanie oraz projekt i zadanie. Odrzucamy duplikaty oraz brakujące identyfikatory.

Cel w koszu pozostaje widoczny jako odnośnik przy zadaniu i projekcie. Przeniesienie projektu do kosza zeruje `projectId` jego zadań. Przywrócenie odtwarza tylko wolne, nadal dozwolone powiązania. Otwarte działanie nie wróci do zamkniętego projektu. Po przywróceniu usuwamy wykaz dla danego rodzica. Trwałe usunięcie wpisu usuwa wszystkie jego odwołania w obu kierunkach. Każda z tych operacji odbywa się w jednej transakcji.

Analiza korzysta z tej samej listy działań co karta celu. Do ostatniego kroku używamy daty wykonania. Wyszukiwanie obejmuje lokalny stan bez dodatkowej bazy. Tekst zapytania pozostaje w polu formularza i nie trafia do adresu ani kopii.

### Odtwarzanie danych

Przed importem sprawdzamy strukturę, typy, daty, unikalność identyfikatorów, zgodność kolejności i istnienie powiązanych celów i projektów. Pełny import po potwierdzeniu zastępuje notatki, listy zakupów, cele, zadania, projekty, kosz, dziennik, przeglądy i ustawienia. Import schematu 4 używa tej samej migracji co aktualizacja z 0.4.5. Schematy 2 i 3 dają pustą listę zadań. Przed zastąpieniem obecnych zadań pustą listą wyświetlamy ostrzeżenie. Schemat 2 przechodzi tę samą migrację co dane aplikacji 0.2. Import schematu 1 zmienia tylko motyw i rozmiar tekstu. Data ostatnio wygenerowanej kopii dotyczy danego urządzenia.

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
- Po przeniesieniu celu do kosza zadania pozostają aktywne. Przywrócenie celu nie nadpisuje późniejszych zmian przypisania.
- Widoki „Dzisiaj”, „Brak kroku” i statystyki wynikają z danych źródłowych. Nie zapisujemy duplikatów. Zamknięcie projektu nie oznacza osiągnięcia celu.

## Kopia, migracja i awarie

1. Eksport zapisuje wersję schematu, czas, wszystkie zbiory i ustawienia w jednym pliku JSON. Informujemy o jawnej treści i ryzyku utraty jedynej kopii po wyczyszczeniu przeglądarki.
2. Przed importem sprawdzamy typ pliku, wersję, strukturę, daty, stany, unikalność id, kolejność i spójność relacji. Starszą obsługiwaną wersję migrujemy w pamięci. Przyszłą wersję odrzucamy bez zapisu.
3. Pokazujemy liczbę wpisów i możliwość pobrania poprzedniej kopii. Po potwierdzeniu zastępujemy całość w jednej transakcji. Po sukcesie odświeżamy preferencje. Anulowanie lub błąd nie zmienia danych.
4. Aktualizacja schematu odbywa się w transakcji zmiany wersji. Inne otwarte karty prosimy o zamknięcie po zapisaniu formularzy. Przy konflikcie edycji zachowujemy szkic i pokazujemy aktualny zapis.
5. Przy braku miejsca lub niedostępnej bazie nie potwierdzamy zapisu. Użytkownik może skopiować tekst i ponowić próbę. Pola i importowane treści renderujemy wyłącznie jako tekst.

Przy odbiorze odtwarzamy kopię w czystym profilu. Sprawdzamy także przerwany zapis, plik z brakującym projektem, powtórzonym id, nowszym schematem i tekstem zawierającym znaczniki HTML. Przed wydaniem sprawdzamy, czy aktualizacja Cele pozostawia zasoby oraz dane Fiszki bez zmian.
