# Marzenia i cele

W 0.4 działają C01–C05, C07 i część C06 dotycząca refleksji. Od 0.4.5 można łączyć cele z zadaniami. Od 0.6 można wybrać cel w formularzu projektu, a jego zadania dziedziczą ten wybór. W 0.7 można też zacząć projekt na karcie celu lub przypiąć istniejący. Makiety z etapu 0 pokazują pierwotny projekt ekranów.

Najkrótsza ścieżka to „Dodaj”, wpisanie treści i „Dodaj do mojej listy”. Użytkownik może też zostawić pomysł na później. Cel, marzenie i pomysł korzystają z jednego formularza. Decyzja o umieszczeniu na liście określa, co pojawi się podczas czytania.

![Lista, karta celu i czytanie w proponowanym jasnym motywie](makiety.png)

## 1. Moja lista

Nagłówek zawiera powrót, nazwę modułu i wyszukiwanie. Domyślnie otwiera się „Na liście”. W przełączniku list dostępne są też „Pomysły”, „Odłożone”, „Osiągnięte” i „Kosz”. Przy każdej pozycji pokazujemy liczbę wpisów. Na pustym ekranie widnieje zachęta „Co chcesz osiągnąć?” i przycisk „Dodaj pierwszy cel”.

Aktywna lista pokazuje numer, treść, uchwyt do przesuwania i menu. Stuknięcie treści otwiera kartę. Przeciąganie działa tylko za uchwyt, aby nie utrudniać przewijania. Menu udostępnia „W górę”, „W dół”, „Na początek”, „Edytuj”, „Zmień stan” i „Do kosza”. Po przesunięciu fokus zostaje na wpisie. Czytnik ogłasza np. „Pozycja 2 z 5”. Na krańcach listy niedostępne ruchy są wyłączone.

Od wersji 0.8 listy dłuższe niż 50 wpisów mają wybór zakresu. Przeciąganie działa na widocznej stronie. W menu celu można wpisać pozycję z pełnej listy i zatwierdzić przyciskiem „Przenieś” lub klawiszem Enter. Lista przechodzi do nowej pozycji. Czytanie pokazuje wszystkie aktywne cele w ustalonej kolejności.

Wyszukiwanie ignoruje wielkość liter. Pozycja w wynikach zachowuje numer z pełnej listy. Zamiast uchwytu widnieje komunikat „Wyczyść wyszukiwanie, aby zmienić kolejność”. Po zamknięciu karty przywracamy zapytanie, przewinięcie i fokus.

### Dodawanie i edycja

| Pole | Zachowanie |
| --- | --- |
| Co chcesz osiągnąć? | Jedyne wymagane pole. Po usunięciu białych znaków na początku i końcu tekst musi być niepusty. |
| Opis | Opcjonalne rozwinięcie, wielowierszowe. |
| Po czym poznasz, że to się udało? | Opcjonalne, np. „Porozmawiam przez 15 minut bez przechodzenia na polski”. |
| Kiedy chcesz to osiągnąć? | Opcjonalna data aspiracyjna. Nie tworzy zaległości ani pozycji w kalendarzu. |

Po otwarciu widzimy pole treści i „Więcej szczegółów”. Zapis do pomysłów lub na koniec aktywnej listy jest możliwy bez rozwijania szczegółów. Podwójne stuknięcie zapisuje raz. Przy próbie wyjścia z niezapisanymi zmianami są dostępne „Wróć do edycji” i „Odrzuć zmiany”. Błąd zapisu pozostawia formularz z wpisanym tekstem.

### Zmiany stanu

Ze wszystkich czterech stanów można przejść do każdego z pozostałych. Zmiana stanu zachowuje identyfikator, komentarze i powiązania.

| Stan docelowy | Co się zmienia |
| --- | --- |
| Pomysły | Wpis trafia na początek pomysłów. Można go dopracować później. |
| Na liście | Wpis zajmuje ostatnią pozycję i bierze udział w czytaniu. |
| Odłożone | Wpis znika z czytania i trafia do archiwum według daty odłożenia. |
| Osiągnięte | Zapisujemy datę osiągnięcia. Po ponownej aktywacji data pozostaje w historii. |

Kosz jest osobnym oznaczeniem. Po przeniesieniu można wybrać „Cofnij”. Przywrócenie aktywnego celu wstawia go na dawną pozycję lub na koniec krótszej listy. Trwałe usunięcie następuje dopiero po osobnym potwierdzeniu z nazwą celu i liczbą komentarzy. Zadania, również wykonane, pozostają w module „Moje zadania”. Trwałe usunięcie celu odpina jego zadania.

## 2. Karta celu

Na górze widać stan, pozycję, treść i „Edytuj”. Poniżej opis i kryterium osiągnięcia. „Dodaj komentarz” otwiera pole tekstowe z opcjonalnymi podpowiedziami „Co się zmieniło?”, „Co mi przeszkadza?” i „Jaki krok mogę podjąć?”. Zapis wymaga treści. Po poprawce komentarz ma znacznik „Edytowano”. Usunięcie wymaga potwierdzenia.

W „Analizie” można odczytać ostatnią notatkę i najnowszą odpowiedź na każde pytanie. Refleksja jest komentarzem przypisanym do pytania. Nie tworzy zadania.

Oś czasu pokazuje najpierw najnowsze komentarze i zdarzenia. Zapis edycji zachowuje wcześniejszą treść celu. Usuniętych komentarzy nie przechowujemy w historii. Identyczny zapis ani ruch na liście nie tworzą zdarzenia. W „Analizie” znajdziesz otwarte działania, oczekiwania, ostatni wykonany krok, aktywne projekty i ostatnią notatkę. Wybierz wpis, aby go zaktualizować.

### Projekty i zadania na karcie celu

W sekcji „Zaplanuj krok” wybierz „Dodaj projekt” lub „Przypnij projekt”. Zmiana celu projektu obejmuje jego zadania. Na karcie projektu możesz otworzyć cel lub wybrać „Odepnij od celu”. Odłożenie celu lub oznaczenie go jako osiągniętego pozostawia otwarte zadania. Przycisk „Przejrzyj” otwiera analizę.

„Dodaj zadanie” otwiera formularz z wybranym celem. „Przypnij istniejące” pozwala wybrać zadanie z listy, także przypisane do innego celu. Obie listy pokazują te same dane. W edycji zadania wybierz „Bez celu”, aby je odpiąć. Przywrócenie celu z kosza zachowuje późniejsze przypisania.

Licznik na karcie pokazuje liczbę wykonanych zadań. Stan celu zmieniasz samodzielnie. [Przykład w przewodniku](przewodnik.md#jak-połączyć-zadania-z-celem).

## 3. Przeczytaj listę

Przycisk „Przeczytaj listę” z licznikiem znajduje się nad aktywną listą. Przy włączonym wyszukiwaniu trzeba wyczyścić zapytanie, aby wrócić do pełnej listy.

Jedna przewijana strona zawiera pełną treść aktywnych celów w kolejności użytkownika. Nie ma przycisków edycji ani pól wyboru. Stuknięcie celu otwiera szczegóły. Po powrocie odnajdujemy go po identyfikatorze, a po odłożeniu wracamy do kolejnej pozycji.

„Kończę przegląd” zapisuje sesję jeden raz i wraca do listy. Zamknięcie lub wyjście strzałką nie zwiększa licznika. Gdy zabraknie celów, proponujemy dodanie wpisu zamiast zakończenia sesji. Tryb trzech czytań jest opcjonalny. Pory dnia stanowią podpowiedź. Pokazujemy faktyczne godziny zakończenia. W „Wygląd i ustawienia” można ukryć licznik bez wyłączania zapisu sesji. Po trzech sesjach nadal można czytać. Liczymy według lokalnej daty zakończenia, również po północy.

## Próby odbioru pierwszego modułu

| Próba | Oczekiwany wynik |
| --- | --- |
| C01. Wpisz spacje, potem „Przebiec 5 km” i stuknij zapis dwa razy | Spacje nie wystarczą. Zapisuje się jeden cel. |
| C02. Zmień opis, anuluj, potem zapisz nowy | Pierwsza zmiana znika, druga pozostaje po restarcie bez zmiany pozycji. |
| C03. Przenieś ostatni z trzech celów na początek klawiaturą | Kolejność pozostaje w czytaniu, po restarcie i po imporcie. Wyszukiwanie blokuje ruch. |
| C04. Wyjdź z czytania, potem zakończ dwie sesje | Licznik pokazuje 2 z 3. Następny dzień zaczyna od zera. |
| C05. Dodaj, popraw i usuń komentarz | Po usunięciu jego tekst znika z historii, wyszukiwania i nowej kopii. |
| C06. Dodaj refleksję bez zadania | Cel pozostaje aktywny. W 0.7 widać także działania i oczekiwania, jeśli istnieją. |
| C07. Osiągnij cel, przywróć na listę, przenieś do kosza i cofnij | Pozostaje jeden wpis z datą osiągnięcia w historii i zachowanymi komentarzami. |
