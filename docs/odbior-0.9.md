# Cele 0.9.0 · Odbiór techniczny

[27 wymagań P0](wymagania.md) · [Próba z pięcioma osobami](proba-0.9.md) · [Instrukcja aplikacji](przewodnik.md)

**Stan odbioru** — sprawdzono zakres techniczny wszystkich 27 wymagań. Do decyzji o wersji stabilnej potrzebne są jeszcze wyniki od pięciu osób oraz próby na telefonach. Poniższe obserwacje pochodzą z przeglądu kodu, testów w przeglądarkach i porównania widoków. Nie są wynikami badania użyteczności.

## Co sprawdziliśmy

Nazwy w ostatniej kolumnie odpowiadają plikom w [tests](../tests). Zestaw `cele` obejmuje również `goals` i `journal`.

| ID | Obserwacja w wersji 0.9 | Zestaw lub źródło |
| --- | --- | --- |
| C01 | Zapis samej treści jako pomysłu lub aktywnego celu, odrzucenie pustego wpisu i ponowne otwarcie listy. | goals, mobile |
| C02 | Edycja i anulowanie. Zmiana tytułu zachowuje identyfikator, pozycję, projekt i zadania. | goals, acceptance |
| C03 | Przeciąganie, pole pozycji i przyciski. Po zmianie kolejności taki sam układ w czytaniu i po restarcie. Blokada w wyszukiwaniu. | goals, large, acceptance |
| C04 | Czytanie aktywnej listy, powrót z karty, zakończenie sesji i zmiana lokalnego dnia. | journal, mobile |
| C05 | Poprawienie i usunięcie komentarza, poprzednie wersje i zmiany stanu w historii. | journal, mobile |
| C06 | Trzy pytania, refleksja bez zadania, oczekiwania, otwarte i zakończone działania. | journal, links |
| C07 | Wszystkie 12 przejść między czterema stanami. Powrót na końcu aktywnej listy, data osiągnięcia i skład czytania. | acceptance, goals, mobile |
| Z01 | Szybki zapis ze wskazanego ekranu, licznik i kolejność skrzynki, przerwanie decyzji. | planner, acceptance |
| Z02 | Osiem decyzji ze skrzynki. Kosz, materiały, kiedyś, wykonanie od razu, czekam, kalendarz, następne i projekt. | planner, projects |
| Z03 | Zmiana treści, notatki i listy, wykonanie, cofnięcie i anulowanie zadania. | tasks, planner |
| Z04 | Widok dnia grupuje zaległości, plan, terminy i oczekiwania. Przy zbiegu terminu i dnia sprawdzenia jest jeden wiersz z dwiema informacjami. | planner, acceptance |
| Z05 | Zmiana dnia w kalendarzu, pozycje z godziną i bez, zaległości i zmiana czasu w Polsce. | planner |
| Z06 | Łączenie i czyszczenie filtrów projektu i kontekstu. Osobny wybór „Bez kontekstu”. | planner, projects |
| Z07 | Karta projektu, „Brak kroku”, „Czekam” oraz decyzja o otwartych sprawach przy zamykaniu. | projects, acceptance |
| Z08 | Trzy etapy przeglądu, zmiany bez wychodzenia, pominięcie, wznowienie offline i przypomnienie po tygodniu. | projects |
| W01 | Dwie karty, liczniki i skróty. Powrót z kopii przez ustawienia zachowuje widok „Dzisiaj” i zapytanie. | guide, large, acceptance |
| W02 | Tworzenie i przypinanie zadania lub projektu na karcie celu. Zmiana przypisania bez kopiowania wpisu. | tasks, links |
| W03 | Przejścia w obu kierunkach, dziedziczenie celu projektu i osobne zadania. Działają też po imporcie. | tasks, projects, links, acceptance |
| W04 | Po ostatnim kroku można otworzyć projekt. Projekt i cel pozostają otwarte. Odłożenie celu pozostawia dostęp do jego zadań. | links, acceptance |
| W05 | Odpięcie, kosz, przywracanie z ochroną nowszych przypisań i potwierdzanie usunięcia. | goals, tasks, links |
| W06 | Wspólne wyszukiwanie offline, komentarze i materiały, filtry stanu i osobny kosz. | links |
| T01 | Manifest, zakres /cele/, kryteria instalacji Chromium, pamięć offline i aktualizacja. Otwarte uruchomienie z ikony na urządzeniach. | cele, updates |
| T02 | Porównanie z Fiszką przy 360 i 1280 px. Pięć motywów i reakcja na zmianę wyglądu systemu. | porównanie poniżej, theme |
| T03 | Klawiatura, fokus, etykiety, szerokość 360 px i tekst 200%. Otwarte próby z czytnikami ekranu. | cele, large, mobile, links, acceptance |
| T04 | Migracja starszych baz, brak miejsca, ponowienie zapisu, zachowanie szkicu i restart offline. | cele, large, mobile, updates |
| T05 | Ostrzeżenie o prywatności, kontrola adresu, żądań i konsoli z fikcyjnym znacznikiem. Zaproszenie zawiera stały adres. Próba nie otwiera IndexedDB. | acceptance, share |
| T06 | Data kopii w ustawieniach, pełny import do pustego profilu, odrzucenie zerwanej relacji bez zmiany bazy i tekst z tagami wyświetlony dosłownie. | cele, acceptance, projects, links |

## Jak powtórzyć testy

Zainstaluj Playwright z Chromium i WebKit zgodnie z [instrukcją testów](../README.md#testy). W katalogu repozytorium wykonaj `node tests/p0.cjs`. Skrypt porównuje identyfikatory wymagań z tabelą, uruchamia zestaw podstawowy w Chromium i 16 zestawów w obu silnikach, w tym testy układu ekranów, języków, komunikatów po zapisie, notatek i zakupów. Każdy pracuje w tymczasowym profilu. Samo pokrycie identyfikatorów sprawdza kompletność tabeli.

Aby powtórzyć tylko scenariusz łączący oba moduły, wykonaj `node tests/cele.cjs --acceptance` oraz `node tests/cele.cjs --acceptance --webkit`.

1. Po przygotowaniu aplikacji odłącz serwer. Zapisz dwa cele, zmień kolejność, zakończ czytanie i dopisz komentarz. Załóż projekt z działaniem i oczekiwaniem. Wykonaj pierwsze działanie.
2. Zmień tytuł celu i uporządkuj wpis ze skrzynki. Sprawdź oczekiwanie z terminem i datą sprawdzenia tego samego dnia. Z ustawień pobierz pełną kopię JSON.
3. W pustym profilu zaimportuj plik. Porównaj wszystkie zbiory i ustawienia. Powtórz import po zastąpieniu listy projektów pustą tablicą. Sprawdź, że stan pozostał bez zmian. Po restarcie przejdź w obu kierunkach między wpisami.
4. W profilu z zapisanymi danymi otwórz drugą kartę z próbą offline. Zablokuj otwieranie IndexedDB. Wykonaj ćwiczenie, odśwież i porównaj stan pierwszej karty. Sprawdź też odmowę uruchomienia przy starszym interfejsie.

## Porównanie interfejsu

Na zrzutach [Fiszki](https://github.com/kloosekdev001/fiszka/blob/ed779d592a519ac777ba3316d86e2ac9db85b9ae/telefon/index.html) i Cele z obu szerokości porównano nagłówek, kartę z ilustracją, przyciski i otwarte menu. Obie aplikacje mają jasne, ciepłe tło, Inter, cienkie ramki, zaokrąglone karty, brązowe wyróżnienie i ten sam układ wyboru motywu. Cele mają własny znak, przycisk szybkiego dodawania oraz skróty do dwóch modułów. Na telefonie działania mieszczą się pod opisem, na komputerze są obok niego.

## Obserwacja z testu dużej listy

Podczas dwóch uruchomień WebKit na 3600 fikcyjnych wpisach wystąpiły różne objawy. Raz aplikacja zgłosiła konflikt przed symulowanym błędem braku miejsca, a raz karta pozostała otwarta po próbie zmiany pozycji. W pięciu kolejnych pełnych powtórzeniach tego zestawu oba kroki przeszły. Nie ustalono przyczyny. Na iPhonie warto powtórzyć przenoszenie między stronami i ponowienie zapisu po błędzie.

## Co sprawdzić przed 1.0

- [Pięć osób](proba-0.9.md) wykonuje ćwiczenie bez instruktażu. Wynik pozostaje otwarty do zebrania pięciu prób.
- W Safari na iPhonie i Chrome na Androidzie zainstaluj Cele. Użyj profilu z fikcyjnymi wpisami. Po przygotowaniu trybu offline zamknij aplikację, odłącz sieć i uruchom z ikony. Powtórz kroki 1–3, także po uśpieniu. Przenieś plik między urządzeniami. Test drugiego profilu w Playwright nie obejmuje systemowego wyboru pliku na telefonie.
- Sprawdź aktualizację z 0.8.0 w tym samym profilu. Wróć do sieci, wybierz **Instalacja i aktualizacje → Sprawdź aktualizacje → Zaktualizuj teraz**. Po restarcie offline porównaj kolejność, komentarz, zadania, projekt, historię i ustawienia. Zachowaj kopię przed testem.
- Z VoiceOver i TalkBack sprawdź nazwy przycisków, komunikaty, obsługę edycji i powrót fokusu. Zapisz napotkane przeszkody według [planu dostępności](proba-0.8.md).
- Uwzględnij [granice prywatności](architektura.md). Cele i Fiszka współdzielą domenę. Plik JSON jest jawny. Do zgłoszeń używaj tylko odtworzonych, fikcyjnych danych.
