# Cele – wymagania aplikacji

## Zakres bezpłatnej aplikacji

[Publiczne repozytorium Cele](https://github.com/kloosekdev001/cele) zawiera projekt aplikacji. Aplikację będzie można zainstalować na telefonie bezpośrednio ze strony GitHub Pages.

**Rekomendacja.** Dwa moduły ze wspólnym przyciskiem „Dodaj”. W „Marzeniach i celach” użytkownik ustala, czego chce. W „Zadaniach i projektach” wybiera, co może zrobić teraz. Łączy je polecenie „Zaplanuj krok”. Każdy moduł działa również samodzielnie.

**Zakres wersji 1.0.** Aplikacja ma być bezpłatna i zgodna z wyglądem oraz architekturą Fiszki. Nazwy ekranów, model danych, priorytety i scenariusze poniżej są propozycją do wdrożenia. Dokument nie obejmuje implementacji.

### Jak będzie wyglądać zwykły dzień

**Rano.** Czytam listę. Przy celu „Chcę swobodnie rozmawiać po włosku” dopisuję, że zależy mi na piętnastominutowej rozmowie bez przechodzenia na polski. Przesuwam cel wyżej. Pozostałe marzenia zostawiam bez planu.

**W ciągu dnia.** Zakładam projekt „Umówić pierwszą rozmowę z lektorem”. Na liście „Do zrobienia” zapisuję „Wyślij wiadomość do szkoły”. Po wysłaniu kończę zadanie i dodaję „Czekam na odpowiedź szkoły” z datą sprawdzenia w piątek.

**Podczas przeglądu tygodnia.** Widzę, że lekcja jest umówiona. Zamykam projekt, a termin rozmowy wpisuję do kalendarza. Cel językowy pozostaje aktywny. Mogę wybrać kolejny krok lub poprzestać na komentarzu.

### Co powinno wejść do pierwszego wydania

**P0 oznacza warunek wydania.** Najpierw szybki zapis, uporządkowana lista celów, przeglądy i podstawowe decyzje GTD. Następnie powiązania, wyszukiwanie i test odtworzenia danych offline. Wszystkie wymagania z identyfikatorami należą do P0.

**P1 oznacza rozszerzenie po testach.** Powiadomienia, cykliczność zadań, dodatkowe filtry i statystyki. Poza zakresem pierwszej wersji pozostają konta, synchronizacja w chmurze, współpraca, płatności, automatyczna analiza AI i integracje z zewnętrznymi kalendarzami.

## Co wynika z metod i istniejących aplikacji

### „It Works!” R.H.J. [1]

W części „The Plan” autor proponuje spisać rzeczy i warunki życia, których naprawdę się chce, w kolejności ważności. Zachęca do codziennej korekty, dodawania i usuwania pozycji. W dalszej części pokazuje, jak uściślić ogólne pragnienie przez opis cech, ilości, kosztu lub pożądanego terminu.

Trzy reguły dotyczą czytania listy rano, w południe i wieczorem, częstego wracania myślami do pragnień oraz zachowania planu dla siebie. Stąd prywatna lista, szybki powrót do czytania i opcjonalny rytm trzech sesji. Zmiana zdania jest zwykłą czynnością, więc odłożenie celu nie obniża żadnej oceny.

Komentarze, historia, analiza przeszkód i połączenie z GTD są rozszerzeniami produktu. Tekst ma charakter motywacyjny. Nie daje podstaw do obiecywania, że samo czytanie zapewni realizację marzeń.

### Getting Things Done Davida Allena [2–4]

Metoda obejmuje pięć etapów. Zbieram sprawy, wyjaśniam ich znaczenie, organizuję wyniki decyzji, regularnie przeglądam system i wybieram działanie. Wpis „Dentysta” wystarczy w skrzynce. Przy porządkowaniu warto zmienić go w „Zadzwoń do gabinetu i ustal wizytę”.

Projekt opisuje wynik wymagający więcej niż jednego działania. Lista „Do zrobienia” odpowiada na pytanie, co można już zrobić. Kalendarz służy zobowiązaniom przypisanym do dnia lub godziny. Przegląd tygodniowy pozwala znaleźć przeoczone zobowiązania i ponownie rozważyć odłożone sprawy.

### Które funkcje mają największą wartość

**Todoist [5].** Konteksty jako etykiety pozwalają wybrać zadania możliwe do wykonania np. przez telefon. W P0 wystarczy prosty filtr. Gotowe zestawy rozbudowanych filtrów mogą poczekać.

**Things [6].** Rozróżnienie rozpoczęcia, przypomnienia i terminu pomaga uniknąć sztucznych zaległości. W P0 osobno zapisujemy dzień wykonania, termin graniczny i datę sprawdzenia oczekiwania. To rekomendacje z analizy źródeł i produktów, wymagające sprawdzenia z użytkownikami.

## Moduł 1. Marzenia i cele

Użytkownik może zapisać nawet luźny pomysł. Dopiero gdy uzna go za ważny, włącza go do uporządkowanej listy, którą będzie regularnie czytać. Wszystkie wymagania w tym module mają priorytet P0.

### Od pomysłu do listy

**C01. Szybki zapis.** Wystarczy treść. Formularz oferuje „Zapisz jako pomysł” oraz „Dodaj do mojej listy”. Puste znaki nie wystarczą. Nowy cel trafia na koniec aktywnej listy. Po ponownym otwarciu widzę wpis dokładnie raz.

**C02. Doprecyzowanie i edycja.** Na karcie zmieniam treść, opis oraz opcjonalne pola „Kiedy chcę to osiągnąć?” i „Po czym poznam, że to się udało?”. Zapis zachowuje identyfikator, pozycję i powiązania. Anulowanie pozostawia poprzednią treść.

**C03. Kolejność.** Przeciągam cel albo wybieram „W górę”, „W dół” lub „Na początek”. Po odświeżeniu i w trybie czytania widzę ten sam porządek. Przy aktywnym wyszukiwaniu zmiana kolejności jest wyłączona z wyjaśnieniem.

### Czytanie, analiza i decyzje

**C04. Przegląd.** „Przeczytaj listę” pokazuje aktywne cele w ustalonej kolejności, bez pól edycji i list zadań. Mogę otworzyć szczegóły i wrócić w to samo miejsce. Dopiero „Kończę przegląd” zapisuje sesję. Opcjonalny licznik pokazuje np. „Dziś 2 z 3”. Nowy dzień lokalny zeruje licznik. Pusta lista pozwala dodać cel.

**C05. Komentarze i historia.** Dodaję prywatny komentarz z datą, poprawiam go lub usuwam. Na osi czasu widzę komentarze, poprzednie brzmienia celu i zmianę stanu. Usunięty komentarz znika również z osi. Zmiana kolejności nie zaśmieca historii.

**C06. Analiza celu.** Karta odpowiada na trzy pytania. Co się zmieniło? Co mi przeszkadza? Jaki krok mogę podjąć? Widzę ostatnią notatkę, otwarte działania, oczekiwania i ostatni zakończony krok. Mogę dopisać refleksję bez zakładania zadania.

**C07. Zmiana stanu.** Z dowolnego stanu przechodzę do „Pomysłu”, „Na liście”, „Odłożone” lub „Osiągnięte”. Osiągnięcie zapisuje datę. Powrót na listę umieszcza cel na końcu. Tylko „Na liście” uczestniczy w czytaniu.

## Moduł 2. Zadania i projekty

### Od skrzynki do decyzji

**Z01. Skrzynka.** Z dowolnego ekranu wybieram „Dodaj” i „Do skrzynki”. Wystarczy jedna linia tekstu. Zapis przywraca poprzedni widok. W skrzynce widzę liczbę spraw i najstarsze na początku. Przerwanie porządkowania nie usuwa sprawy.

**Z02. Porządkowanie.** Pytanie „Czy wymaga działania?” prowadzi do jednej z poniższych decyzji. Po zatwierdzeniu wpis znika ze skrzynki. Zachowuje treść i notatki. Każdy wiersz jest osobnym scenariuszem odbioru P0.

| Decyzja | Wynik w aplikacji |
| --- | --- |
| Niepotrzebne | Przenoszę do kosza z możliwością przywrócenia. |
| Przyda się jako informacja | Zapisuję w przeszukiwalnych materiałach, bez statusu zadania. |
| Może kiedyś | Odkładam do „Kiedyś / może”. Podczas przeglądu mogę uaktywnić sprawę. |
| Zrobię od razu | Przy drobnej czynności aplikacja podpowiada regułę dwóch minut. Sam potwierdzam wykonanie. |
| Ktoś inny ma zadziałać | Wybieram „Czekam”, zapisuję na kogo lub na co i opcjonalną datę sprawdzenia. |
| Muszę działać konkretnego dnia | Wybieram „Kalendarz” i datę, opcjonalnie godzinę. Wpis pojawia się w planie dnia. |
| Mogę działać przy najbliższej okazji | Zapisuję konkretną czynność na liście „Do zrobienia”. Mogę dodać kontekst, np. „Telefon”. |
| Wynik wymaga kilku działań | Tworzę projekt z opisem rezultatu i wskazuję pierwszy krok lub oczekiwanie. Brak kroku jest widoczny w przeglądzie. |

**Z03. Edycja i zakończenie.** Mogę poprawić treść, zmienić listę, dopisać notatkę, oznaczyć wykonanie lub anulować zadanie. Cofnięcie wykonania przywraca poprzednią listę i relacje. „Czekam” po nadejściu odpowiedzi mogę zakończyć lub przenieść na listę „Do zrobienia”.

## Jak wybrać działanie i utrzymać porządek

**Z04. Dzisiaj.** W układzie automatycznym najpierw widzę zaległości, dalej plan dnia z godzinami, terminy upływające dziś oraz oczekiwania do sprawdzenia. Pozycja spełniająca dwa kryteria pojawia się raz, z obiema informacjami. Mogę otworzyć listę „Do zrobienia”, gdy mam wolny czas. Data przeglądu oczekiwania nie staje się terminem wykonania.

**Z05. Kalendarz.** Widok listy według dni pozwala przejść do przeszłości i przyszłości. Wpis bez godziny pozostaje przy wybranej dacie. Minione, otwarte zobowiązanie pozostaje widoczne jako zaległe do czasu decyzji. Aplikacja nie przesuwa dat samodzielnie.

**Z06. Do zrobienia.** Na tej liście widzę zadania, które mogę już wykonać. Widok „Wszystkie otwarte” łączy je z otwartymi zadaniami z kalendarza i listy „Czekam”. Nie obejmuje spraw ze skrzynki. Na liście „Do zrobienia” filtruję po kontekście i projekcie. Mogę wybrać również „Bez kontekstu”. Po wyczyszczeniu filtrów wracają wszystkie dostępne działania. Zmiana pozycji marzenia nie przestawia zadań. O wyborze decyduję samodzielnie.

**Kolejność zadań.** Na liście bez dodatkowych filtrów i wyszukiwania mogę przeciągnąć uchwyt albo wybrać kierunek lub pozycję na całej liście. Każdy widok zapamiętuje układ niezależnie, również offline i w kopii. W „Dzisiaj” układ obowiązuje do końca dnia. Przesunięcie nie zmienia dat, godzin, statusów ani powiązań. Mogę cofnąć zmianę i przywrócić układ automatyczny. Po błędzie zapisu widzę komunikat i poprzedni układ.

**Z07. Projekty.** Karta zawiera oczekiwany wynik, notatki oraz powiązane działania i oczekiwania. Projekt aktywny bez zadania na liście „Do zrobienia”, daty w kalendarzu ani oczekiwania otrzymuje oznaczenie „Brak kroku”. Projekt wyłącznie z oczekiwaniem pokazuje „Czekam”. Przy zamknięciu projektu z otwartymi sprawami trzeba je zakończyć, anulować lub odłączyć. Można zrezygnować z zamykania.

### Z08. Przegląd tygodniowy

**1. Zbierz.** Dopisz niezapisane sprawy i uporządkuj skrzynkę. Pokaż liczbę pozostałych pozycji. Pozwól świadomie pominąć etap.

**2. Zaktualizuj.** Przejrzyj działania, minione i nadchodzące daty, oczekiwania, projekty bez kroku, pozostałe projekty i własne listy kontrolne w materiałach. Pozwól dokonywać zmian bez opuszczania przeglądu.

**3. Wybierz.** Przejrzyj „Kiedyś / może”, zapisz nowe pomysły i opcjonalnie zajrzyj do celów. Po przerwaniu wróć do ostatniego etapu. Po potwierdzeniu pokaż datę zakończenia i pominięte etapy. Po siedmiu dniach zaproponuj kolejny przegląd w aplikacji.

## Powiązania między modułami

**W01. Nawigacja.** Ekran startowy zawiera dwie karty. „Marzenia i cele” pokazują liczbę aktywnych celów i skrót do czytania. „Zadania i projekty” pokazują liczbę spraw w skrzynce i skrót do „Dzisiaj”. Powrót zachowuje moduł, filtr i miejsce na liście.

**W02. Zaplanuj krok.** Z celu mogę utworzyć albo wskazać istniejący projekt lub pojedyncze zadanie. Formularz pyta o konkretny rezultat lub czynność. Anulowanie nie zostawia pustego obiektu. Ponowne połączenie tej samej pary nie tworzy duplikatu.

**W03. Przejście w obie strony.** Na karcie celu widzę powiązane projekty i działania, a w zadaniu lub projekcie przechodzę do celu. Jeden cel może mieć wiele projektów i zadań. W P0 projekt ma najwyżej jeden cel, zadanie najwyżej jeden projekt. Zadanie w projekcie dziedziczy jego cel. Zadanie samodzielne może mieć własne powiązanie z jednym celem.

**W04. Niezależność decyzji.** Zakończenie wszystkich działań pozwala zaproponować zamknięcie projektu. Tylko użytkownik potwierdza osiągnięcie celu. Po odłożeniu lub osiągnięciu celu otwarte zadania nadal są widoczne. Aplikacja pokazuje ich liczbę i skrót do przeglądu.

**W05. Odłączanie i kosz.** Odpięcie celu zachowuje projekt i zadania. Przy zmianie projektu widzę podgląd zmiany celu. Przeniesienie celu lub projektu do kosza pozostawia zależne elementy aktywne. Przywrócenie odtwarza wolne powiązania, a konflikty zgłasza. Trwałe usunięcie wymaga potwierdzenia i usuwa historię oraz komentarze danego wpisu.

**W06. Wyszukiwanie.** Jedno pole przeszukuje treści, opisy, komentarze i materiały. Wyniki zawierają typ i stan. Zakończone i odłożone wpisy można dołączyć filtrem, kosz ma osobny widok. Wyszukiwanie działa bez sieci.

### Dwa podobne przypadki

„Chcę zamieszkać nad morzem” to możliwe marzenie. „Sprawdzić oferty mieszkań w Gdyni” może trafić do „Kiedyś / może”. Samo odłożenie tej czynności nie zmienia ważności marzenia.

## Zgodność z Fiszką i ochrona danych

### Co potwierdza repozytorium [7–9]

Publiczna wersja Fiszki na GitHub Pages korzysta z HTML, CSS i JavaScript. Ma manifest aplikacji, service workera z wersjonowaną pamięcią podręczną, zapis w localStorage oraz użycie IndexedDB. Działa w przeglądarce bez logowania. Po przygotowaniu zasobów działa offline. W tym modelu dane użytkownika nie wymagają serwerowego API.

### Wymagania techniczne pierwszej wersji

**T01. Dystrybucja.** Osobna, bezpłatna, instalowalna aplikacja PWA na statycznym hostingu HTTPS. Zachować architekturę Fiszki po stronie klienta, bez kont i serwera danych użytkowników. Własny manifest, zakres service workera, klucze i pamięć podręczna. Zalecana osobna domena lub subdomena, bo różne ścieżki tej samej domeny współdzielą dostęp do lokalnych danych.

**T02. Wygląd.** Zachować krój Inter, zaokrąglone karty, delikatne obramowania, menu i sposób nawigacji Fiszki. W jasnym motywie tło #eeede9, karta #f9f8f5, tekst #343531, akcent #895b46. Zachować również warianty sage, sepia, dark i oled. Porównać obok siebie nagłówek, kartę, przyciski i menu obu aplikacji na telefonie i komputerze.

**T03. Dostępność.** Polski interfejs. Przy szerokości 360 px i powiększeniu tekstu do 200% wszystkie działania pozostają dostępne. Widoczny fokus, etykiety dla czytnika ekranu, stany opisane tekstem. Wszystkie operacje, włącznie ze zmianą kolejności, można wykonać klawiaturą.

**T04. Zapis.** Proponowany podział to IndexedDB na wpisy, relacje i historię oraz localStorage na ustawienia wyglądu. Zapisy wieloelementowe są atomowe. Po błędzie lub braku miejsca zachowaj tekst w formularzu i pokaż możliwość ponowienia. Aktualizacja aplikacji zachowuje dane i kolejność.

**T05. Prywatność.** Treści pozostają w profilu przeglądarki. Nie trafiają do adresów URL, analityki, zewnętrznych usług ani logów diagnostycznych. Osoba z dostępem do tego samego profilu może je odczytać. Aplikacja wyjaśnia to przed pierwszym zapisem.

## Dane, kopia zapasowa i odbiór

### Minimalny model logiczny

Każdy wpis ma trwały identyfikator, daty utworzenia i zmiany oraz opcjonalną datę przeniesienia do kosza. Poniżej podano kluczowe pola. Nazwy tabel pozostają decyzją implementacyjną.

| Obiekt | Dane i reguły |
| --- | --- |
| Cel | Treść, opis, kryterium, wymarzona data, stan, pozycja i data osiągnięcia. |
| Komentarz i zmiana | Identyfikator celu, czas, rodzaj zdarzenia, tekst lub wersja sprzed edycji. |
| Sprawa | Tekst, notatka, rodzaj, projekt lub cel, konteksty, daty, opis oczekiwania. Rodzaje obejmują wpis skrzynki, materiał, możliwość na później i zadanie. |
| Zadanie | Lista robocza „Do zrobienia”, „Czekam” lub „Kalendarz”. Stan otwarte, wykonane lub anulowane. Data zakończenia zapisywana osobno. „Dzisiaj” jest widokiem. |
| Projekt | Rezultat, notatki, opcjonalny cel, stan aktywny lub zakończony. |
| Przegląd | Rodzaj, start, etap, pominięcia i zakończenie. Licznik czytania uwzględnia tylko zakończone sesje. |

### T06. Przenoszenie danych

Eksport do wersjonowanego JSON obejmuje obydwa moduły, historię, kolejność, relacje, kosz, przeglądy i ustawienia. Widoczne ostrzeżenie informuje, że plik zawiera prywatne dane w postaci jawnej. Wyczyszczenie danych przeglądarki może usunąć jedyną lokalną kopię. W ustawieniach widać datę ostatniego wygenerowania pliku.

Import sprawdza wersję, strukturę, unikalność identyfikatorów i relacje. Wyświetla liczby wpisów i proponuje eksport bieżącego stanu. W P0 po potwierdzeniu zastępuje całość. Anulowanie, uszkodzony plik lub błąd zapisu pozostawia poprzednie dane bez zmian. Tekst importowany jest wyświetlany jako zwykły tekst.

**Test odbioru.** Wyeksportuj cel z komentarzem, projektem i dwoma zadaniami. Odtwórz w pustym profilu. Sprawdź treść, kolejność, stan, przejścia w obie strony i historię. Powtórz import z brakującym projektem. Aplikacja powinna odrzucić wadliwy plik.

## Plan weryfikacji i źródła

### Warunki odbioru P0

**Próba offline.** Po komunikacie o gotowości zamknąć aplikację, wyłączyć sieć i uruchomić ją ponownie. Dodać cel, zmienić kolejność, przeprowadzić przegląd, uporządkować skrzynkę i wykonać eksport. Po restarcie i aktualizacji wszystkie zmiany pozostają. Powtórzyć na Androidzie w Chrome, iPhonie w Safari i komputerze.

**Próba z użytkownikami.** Zaprosić pięć osób do samodzielnego zapisania pomysłu, zmiany jego ważności, dodania działania i odnalezienia oczekiwania. Proponowany próg to cztery osoby wykonujące cały scenariusz bez podpowiedzi. Sprawdzić, czy rozumieją różnicę między terminem, dniem wykonania i datą sprawdzenia. Badanie jest planowane.

### Kolejność rozszerzeń P1

Najpierw sprawdzić potrzebę powtarzalnych zadań i przypomnień o czytaniu. Powiadomienia powinny być dobrowolne i ukrywać treść celu. Następnie przetestować filtry czasu i energii oraz zestawienie zmian celów. Pomiar liczby zadań nie wyznacza procentu realizacji marzenia.

### Materiały wykorzystane w analizie

[1] [R.H.J., „It Works!”, tekst w Internet Archive](https://archive.org/details/RHJarrett) — rozdziały „The Plan” i „Three Positive Rules of Accomplishment”, druk z 1973 r. [Zapis OCR](https://archive.org/download/RHJarrett/R_H_Jarrett_djvu.txt).

[2] [David Allen Company, What is GTD?](https://gettingthingsdone.com/what-is-gtd/) — pięć etapów metody.

[3] [GTD Workflow Map](https://gettingthingsdone.com/wp-content/uploads/2014/10/workflow_map.pdf) — decyzje podczas porządkowania skrzynki.

[4] [GTD Weekly Review](https://gettingthingsdone.com/wp-content/uploads/2014/10/Weekly_Review_Checklist.pdf) — zakres i kolejność cotygodniowego przeglądu.

[5] [Todoist, Getting Things Done](https://www.todoist.com/productivity-methods/getting-things-done) — listy, etykiety, konteksty i terminy.

[6] [Things, Use Natural Language to Set Dates](https://culturedcode.com/things/support/articles/9780167/) — rodzaje dat i przypomnienia.

[7] [Fiszka, README](https://github.com/kloosekdev001/fiszka#readme) — dystrybucja, dane lokalne i warunki korzystania.

[8] [Fiszka, interfejs aplikacji](https://github.com/kloosekdev001/fiszka/blob/main/telefon/index.html) — style, motywy i zapis danych.

[9] [Fiszka, service worker](https://github.com/kloosekdev001/fiszka/blob/main/sw.js) — zasoby offline i wersjonowanie.

Przed bezpośrednim wykorzystaniem kodu lub grafik Fiszki należy potwierdzić prawa do ich ponownego użycia. Nazwy metod służą tu do wskazania inspiracji. Proponowane etykiety w aplikacji są opisowe.
