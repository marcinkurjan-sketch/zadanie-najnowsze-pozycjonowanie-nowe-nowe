/**
 * Artykuły blogowe o druku 3D — Druk3D Studio
 * Każdy wpis ma unikalny slug, metadane SEO, kategorię oraz treść HTML.
 */

const blogPosts = [
  {
    slug: 'pla-petg-abs-tpu-jaki-material-wybrac',
    title: 'PLA, PETG, ABS czy TPU – jaki materiał do druku 3D wybrać?',
    metaDescription: 'Porównanie najpopularniejszych filamentów do druku 3D FDM: PLA, PETG, ABS i TPU. Sprawdź wytrzymałość, odporność na temperaturę i zastosowanie każdego materiału.',
    category: 'Materiały',
    icon: 'science',
    image: '/images/materials-3d.jpg',
    imageAlt: 'Szpule filamentów PLA, PETG, ABS i TPU oraz wydruki 3D',
    publishedAt: '2026-12-18',
    readTime: '5 min czytania',
    excerpt: 'Wybór odpowiedniego filamentu decyduje o trwałości, wyglądzie i cenie wydruku 3D. Zestawiamy właściwości PLA, PETG, ABS oraz elastycznego TPU.',
    content: `
      <p>Jednym z pierwszych pytań przy zamawianiu wydruku 3D jest wybór filamentu. Choć wszystkie cztery materiały drukujemy w technologii FDM (osadzanie topionego tworzywa warstwa po warstwie), każdy z nich zachowuje się zupełnie inaczej w codziennym użytkowaniu.</p>

      <h2>1. PLA – uniwersalny standard (100 zł / 100 g)</h2>
      <p><strong>PLA (polilaktyd)</strong> to tworzywo pochodzenia roślinnego i najpopularniejszy filament na świecie. Zapewnia bardzo wysoką precyzję detali, ostre krawędzie i gładką powierzchnię bez skurczu podczas chłodzenia.</p>
      <ul>
        <li><strong>Zalety:</strong> wysoka estetyka, szeroka paleta kolorów, brak odkształceń, najniższa cena.</li>
        <li><strong>Ograniczenia:</strong> mięknie powyżej 55–60°C (nie nadaje się do wnętrza rozgrzanego samochodu latem).</li>
        <li><strong>Zastosowanie:</strong> prototypy, obudowy elektroniki domowej, figurki, makiety architektoniczne, organizery.</li>
      </ul>

      <h2>2. PETG – odporny na wodę i codzienne obciążenia (115 zł / 100 g)</h2>
      <p><strong>PETG</strong> łączy łatwość druku PLA z dużo większą udarnością oraz odpornością na wilgoć i chemię. Jest lekko sprężysty, dzięki czemu nie pęka tak gwałtownie jak PLA.</p>
      <ul>
        <li><strong>Zalety:</strong> odporność na wilgoć i promieniowanie UV (lepsza niż PLA), temperatura pracy do ok. 75–80°C, dobra wytrzymałość mechaniczna.</li>
        <li><strong>Zastosowanie:</strong> uchwyty warsztatowe, części użytkowe, akcesoria ogrodowe i rowerowe, obudowy narażone na zachlapanie.</li>
      </ul>

      <h2>3. ABS – techniczny materiał na wysokie temperatury (130 zł / 100 g)</h2>
      <p><strong>ABS</strong> to to samo tworzywo, z którego powstają klocki LEGO i elementy desek rozdzielczych w autach. Wymaga druku w zamkniętej, ogrzewanej komorze, ale odwdzięcza się wysoką odpornością termiczną.</p>
      <ul>
        <li><strong>Zalety:</strong> wytrzymałość termiczna do ok. 95°C, wysoka sztywność, możliwość wygładzania oparami acetonu i łatwej obróbki mechanicznej (wiercenie, szlifowanie).</li>
        <li><strong>Zastosowanie:</strong> części motoryzacyjne, uchwyty do auta, obudowy pracujące blisko źródeł ciepła, elementy maszyn.</li>
      </ul>

      <h2>4. TPU – elastyczny jak guma (160 zł / 100 g)</h2>
      <p><strong>TPU (termoplastyczny poliuretan)</strong> pozwala drukować części giętkie, odporne na ścieranie, rozciąganie i uderzenia. Drukuje się wolniej niż sztywne filamenty, ale jest niezastąpiony w zadaniach wymagających amortyzacji.</p>
      <ul>
        <li><strong>Zalety:</strong> elastyczność, odporność na oleje i ścieranie, praktycznie niezniszczalny przy upadku.</li>
        <li><strong>Zastosowanie:</strong> uszczelki, odbojniki, stópki antywibracyjne, elastyczne etui, paski i osłony kabli.</li>
      </ul>

      <h2>Szybkie porównanie materiałów</h2>
      <div class="blog-table-wrap">
        <table class="blog-table">
          <thead>
            <tr>
              <th>Materiał</th>
              <th>Cena / 100 g</th>
              <th>Odporność temp.</th>
              <th>Elastyczność</th>
              <th>Najlepsze użycie</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>PLA</strong></td><td>100 zł</td><td>do 55°C</td><td>Sztywny</td><td>Prototypy, dekoracje, obudowy</td></tr>
            <tr><td><strong>PETG</strong></td><td>115 zł</td><td>do 80°C</td><td>Lekko sprężysty</td><td>Części użytkowe, na zewnątrz</td></tr>
            <tr><td><strong>ABS</strong></td><td>130 zł</td><td>do 95°C</td><td>Sztywny / udarny</td><td>Motoryzacja, wysoka temp.</td></tr>
            <tr><td><strong>TPU</strong></td><td>160 zł</td><td>do 80°C</td><td>Bardzo elastyczny</td><td>Uszczelki, amortyzatory, etui</td></tr>
          </tbody>
        </table>
      </div>
    `
  },
  {
    slug: 'jak-przygotowac-plik-stl-do-druku-3d',
    title: 'Jak przygotować poprawny plik STL do druku 3D? Poradnik krok po kroku',
    metaDescription: 'Dowiedz się, jak wyeksportować plik STL bez błędów siatki, w odpowiednich jednostkach i ze ściankami gotowymi do druku 3D FDM.',
    category: 'Poradniki',
    icon: 'build',
    image: '/images/blog-cad-3d.jpg',
    imageAlt: 'Siatka trójkątów STL przechodząca w gotowy wydruk 3D',
    publishedAt: '2026-12-14',
    readTime: '4 min czytania',
    excerpt: 'Zanim wyślesz model do drukarki 3D, sprawdź 5 kluczowych rzeczy: jednostki w milimetrach, szczelność siatki, grubość ścianek oraz orientację bryły.',
    content: `
      <p>Format <strong>STL</strong> (Stereolithography) to uniwersalny standard wymiany modeli 3D, opisujący powierzchnię bryły za pomocą siatki trójkątów. Dobrze wyeksportowany plik gwarantuje dokładną automatyczną wycenę i bezproblemowy wydruk.</p>

      <h2>1. Eksportuj zawsze w milimetrach (mm)</h2>
      <p>Plik STL nie przechowuje informacji o jednostkach — zawiera wyłącznie surowe współrzędne liczbowe. Slicery i nasz kalkulator online zakładają, że <strong>1 jednostka = 1 mm</strong>. Jeśli model zaprojektujesz w centymetrach lub metrach, po wgraniu pojawi się jako 10-krotnie lub 1000-krotnie mniejszy.</p>

      <h2>2. Zadbaj o szczelną bryłę (watertight / manifold)</h2>
      <p>Drukarka 3D musi wiedzieć, gdzie kończy się wnętrze obiektu, a gdzie zaczyna powietrze. Unikaj:</p>
      <ul>
        <li>otwartych krawędzi i dziur w siatce,</li>
        <li>powierzchni o zerowej grubości (np. pojedyncza płaszczyzna w Blenderze),</li>
        <li>odwróconych wektorów normalnych (ścianek skierowanych „do środka”).</li>
      </ul>
      <p>W Blenderze sprawdź model darmowym dodatkiem <em>3D-Print Toolbox</em>, a w Fusion 360 lub SolidWorks eksportuj gotową bryłę (Solid Body) jako binarny STL.</p>

      <h2>3. Minimalna grubość ścianek i detali</h2>
      <p>Standardowa dysza w druku FDM ma średnicę <strong>0,4 mm</strong>. Aby element był trwały i nie łamał się w dłoniach:</p>
      <ul>
        <li>projektuj ścianki o grubości co najmniej <strong>1,2–1,6 mm</strong> (3–4 ścieżki obrysu),</li>
        <li>drobne napisy wypukłe lub wklęsłe powinny mieć linię o szerokości minimum <strong>0,8 mm</strong>,</li>
        <li>dla elementów pasowanych (np. nakrętka, wieczko) zostaw luz montażowy <strong>0,2–0,3 mm</strong> na stronę.</li>
      </ul>

      <h2>4. Wybierz odpowiednią rozdzielczość siatki</h2>
      <p>Zbyt mała liczba trójkątów sprawi, że okręgi staną się wielokątami. Z kolei plik z kilkoma milionami trójkątów będzie ważył ponad 100 MB bez widocznej poprawy jakości. Optymalne ustawienie w programach CAD to tolerancja odchylenia cięciwy <strong>0,02–0,05 mm</strong> oraz eksport w formacie <strong>STL Binary</strong> (zajmuje ok. 4× mniej miejsca niż ASCII).</p>

      <h2>5. Sprawdź gabaryty przed wysłaniem</h2>
      <p>Nasze standardowe pole robocze to <strong>250 × 250 × 250 mm</strong>. Po wgraniu pliku w kalkulatorze Druk3D Studio od razu zobaczysz wymiary X, Y i Z oraz podgląd 3D na siatce stołu — jeśli model przekracza limit, podziel go w CAD na łączone moduły.</p>
    `
  },
  {
    slug: 'wypelnienie-infill-i-wysokosc-warstwy-jak-wplywaja-na-wytrzymalosc',
    title: 'Wypełnienie (infill) i wysokość warstwy – jak wpływają na wytrzymałość i cenę?',
    metaDescription: 'Jak dobrać procent wypełnienia (10%, 20%, 50%, 100%) oraz wysokość warstwy (0.1, 0.2, 0.3 mm), żeby nie przepłacać i uzyskać mocny wydruk 3D.',
    category: 'Technologia FDM',
    icon: 'layers',
    image: '/images/hero-3dprint.jpg',
    imageAlt: 'Drukarka 3D FDM nakładająca warstwy filamentu',
    publishedAt: '2026-12-10',
    readTime: '5 min czytania',
    excerpt: 'Większe wypełnienie nie zawsze oznacza proporcjonalnie mocniejszą część. Wyjaśniamy, kiedy wystarczy 20% infillu i którą wysokość warstwy wybrać.',
    content: `
      <p>Podczas konfiguracji wydruku w naszym sklepie wybierasz m.in. <strong>procent wypełnienia (infill)</strong> oraz <strong>wysokość warstwy</strong>. To dwa parametry, które najmocniej wpływają na wygląd, wytrzymałość i ostateczną wagę (a więc i cenę) detalu.</p>

      <h2>Czym jest wypełnienie (infill)?</h2>
      <p>Wydruki 3D w technologii FDM rzadko są w pełni lite w środku. Zewnętrzną powłokę tworzą obrysy (ścianki), a wnętrze wypełnia lekka kratownica (np. gyroid lub siatka). Im większy procent wypełnienia, tym więcej zużytego filamentu i wyższa waga:</p>
      <ul>
        <li><strong>10% (Lekki):</strong> najlepszy wybór do figurek, makiet, dekoracji i modeli pokazowych. Minimalny koszt i masa.</li>
        <li><strong>20% (Standardowy):</strong> złoty środek dla 90% zastosowań. Zapewnia dobrą sztywność ścianek i podparcie dla górnych warstw bez niepotrzebnego podnoszenia ceny.</li>
        <li><strong>50% (Mocny):</strong> polecany do uchwytów, zawiasów, zębatek i elementów przykręcanych śrubami.</li>
        <li><strong>100% (Pełny):</strong> lita bryła — stosuj ją tylko tam, gdzie wymagana jest maksymalna odporność na zgniatanie lub duża masa własna elementu.</li>
      </ul>

      <h2>Wysokość warstwy: 0,1 mm vs 0,2 mm vs 0,3 mm</h2>
      <p>Drukarka układa plastik poziomymi plastrami. Wysokość pojedynczej warstwy decyduje o tym, jak bardzo widoczne będą charakterystyczne „prążki”:</p>
      <ul>
        <li><strong>0,1 mm (Ultra Detail):</strong> bardzo gładka powierzchnia, idealna do małych figurek, biżuterii technicznej i drobnych gwintów. Druk trwa znacznie dłużej.</li>
        <li><strong>0,2 mm (Standard):</strong> uniwersalny kompromis — powierzchnia jest równa, detale wyraźne, a wiązanie między warstwami bardzo solidne.</li>
        <li><strong>0,3 mm (Draft):</strong> wyraźniejsze warstwy, ale świetne do szybkich prototypów geometrycznych, dużych pudełek i sprawdzania wymiarów przed finalną wersją.</li>
      </ul>

      <h2>Praktyczna wskazówka</h2>
      <p>Jeśli nie masz pewności, jakie ustawienia dobrać, wybierz w Kroku 2 przycisk <strong>„Ustawienia zalecane (Standard)”</strong> — ustawi on PLA, 20% wypełnienia i warstwę 0,2 mm, czyli konfigurację sprawdzoną w większości projektów.</p>
    `
  },
  {
    slug: 'ile-kosztuje-wydruk-3d-i-od-czego-zalezy-cena',
    title: 'Ile kosztuje wydruk 3D na zamówienie i od czego zależy wycena?',
    metaDescription: 'Przejrzyste zasady wyceny druku 3D online. Zobacz, jak obliczamy wagę modelu STL, ile kosztuje 100 g filamentu PLA/PETG/ABS/TPU i ile wynosi wysyłka InPost.',
    category: 'Wycena i zamówienia',
    icon: 'payments',
    image: '/images/materials-3d.jpg',
    imageAlt: 'Filamenty i gotowe detale do wyceny druku 3D online',
    publishedAt: '2026-12-05',
    readTime: '3 min czytania',
    excerpt: 'Bez ukrytych opłat i czekania na ofertę mailową. Zobacz, jak nasz kalkulator z pliku STL wylicza wagę oraz dokładną cenę wydruku.',
    content: `
      <p>W wielu drukarniach 3D na wycenę trzeba czekać od kilku godzin do nawet dwóch dni roboczych. W Druk3D Studio cenę widzisz <strong>natychmiast po wrzuceniu pliku STL</strong> w przeglądarce.</p>

      <h2>Jak działa nasz kalkulator wyceny?</h2>
      <p>Po załadowaniu pliku STL przeglądarka analizuje geometrię wszystkich trójkątów modelu i w ułamku sekundy oblicza:</p>
      <ol>
        <li><strong>Objętość bryły (cm³)</strong> oraz pole powierzchni zewnętrznej.</li>
        <li><strong>Szacowaną wagę wydruku (g)</strong> z uwzględnieniem obrysów ścianek, wybranego wypełnienia (10–100%), gęstości materiału oraz kalibracji pod rzeczywisty slicer FDM.</li>
        <li><strong>Koszt wydruku</strong> na podstawie stawki za 100 g wybranego materiału plus stały koszt wysyłki do Paczkomatu InPost (<strong>16,00 zł</strong>).</li>
      </ol>

      <h2>Przykładowe koszty wydruku (PLA, 20% wypełnienia)</h2>
      <ul>
        <li>Mały uchwyt / brelok (~15 g): ok. <strong>15 zł</strong> + 16 zł wysyłka.</li>
        <li>Obudowa elektroniki / adapter (~32 g): ok. <strong>32 zł</strong> + 16 zł wysyłka.</li>
        <li>Większy organizer / stojak (~85 g): ok. <strong>85 zł</strong> + 16 zł wysyłka.</li>
      </ul>

      <h2>Jak obniżyć koszt wydruku 3D?</h2>
      <p>Jeśli chcesz zoptymalizować budżet projektu, nie rezygnując z funkcjonalności:</p>
      <ul>
        <li>zmniejsz wypełnienie z 50% do <strong>20%</strong> (często daje 30–40% oszczędności na wadze),</li>
        <li>wybierz <strong>PLA</strong> zamiast droższych materiałów technicznych, jeśli element nie będzie pracował w wysokiej temperaturze,</li>
        <li>wydrąż grube, masywne bryły od spodu w programie CAD, zostawiając ścianki 2–3 mm.</li>
      </ul>
    `
  },
  {
    slug: 'najczestsze-bledy-w-projektowaniu-modeli-do-druku-3d',
    title: '7 najczęstszych błędów w projektowaniu modeli 3D (i jak ich uniknąć)',
    metaDescription: 'Zbyt cienkie ścianki, brak fazowań, ostre nawisy bez podpór i zerowe luzy montażowe – poznaj 7 najczęstszych błędów w modelach pod druk 3D FDM.',
    category: 'Projektowanie CAD',
    icon: 'architecture',
    image: '/images/blog-cad-3d.jpg',
    imageAlt: 'Model 3D CAD i gotowy element mechaniczny na stole drukarki',
    publishedAt: '2026-11-28',
    readTime: '6 min czytania',
    excerpt: 'Projektowanie pod druk 3D rządzi się własnymi prawami. Sprawdź listę najczęstszych błędów CAD, które psują jakość wydruku i zwiększają zużycie materiału.',
    content: `
      <p>Nawet świetnie wyglądający model 3D na ekranie monitora może sprawiać problemy na stole drukarki, jeśli nie uwzględnia fizyki procesu FDM. Oto 7 najczęstszych błędów, które widzimy w przesyłanych plikach — oraz proste sposoby, by ich uniknąć.</p>

      <h2>1. Nawisy powyżej 45° bez przemyślanej orientacji</h2>
      <p>Drukarka nie potrafi drukować „w powietrzu”. Kąty zwisu większe niż 45–50° wymagają podpór (supportów), które zostawiają ślady po oderwaniu. Projektuj skosy pod kątem 45° zamiast poziomych półek lub obróć model tak, aby największa płaska powierzchnia leżała na stole.</p>

      <h2>2. Zerowy luz między pasowanymi częściami</h2>
      <p>Jeśli bolec ma średnicę dokładnie 10,0 mm, a otwór również 10,0 mm, w rzeczywistości części się nie złożą. Zawsze dodawaj tolerancję <strong>0,2 mm</strong> (ciasne pasowanie) lub <strong>0,3–0,4 mm</strong> (swobodny ruch).</p>

      <h2>3. Za cienkie ścianki i żebra</h2>
      <p>Ścianka o grubości 0,3 mm może zostać całkowicie pominięta przez slicer przy dyszy 0,4 mm. Trzymaj się zasady minimum <strong>1,2 mm</strong> dla ścianek konstrukcyjnych.</p>

      <h2>4. Brak zaokrągleń (fillet) w narożnikach wewnętrznych</h2>
      <p>Ostre kąty 90° koncentrują naprężenia i są pierwszym miejscem, w którym wydruk pęka. Dodanie nawet małego promienia zaokrąglenia <strong>R1–R2 mm</strong> znacząco wzmacnia element.</p>

      <h2>5. Zapominanie o kierunku warstw (anizotropia)</h2>
      <p>Wydruk 3D jest najsilniejszy wzdłuż warstw (płaszczyzna XY), a najsłabszy na rozrywanie między warstwami (oś Z). Jeśli projektujesz hak lub uchwyt, zorientuj go tak, aby siła działała wzdłuż linii filamentu, a nie prostopadle do nich.</p>

      <h2>6. Zbyt drobne napisy i tekstury</h2>
      <p>Litery o wysokości 2 mm z linią 0,2 mm wyjdą nieczytelnie. Dla wyraźnego tekstu na płaszczyźnie poziomej stosuj czcionki bezszeryfowe o wysokości min. <strong>6–8 mm</strong> i głębokości wytłoczenia <strong>0,6–1,0 mm</strong>.</p>

      <h2>7. Brak płaskiej podstawy</h2>
      <p>Zaokrąglony spód obiektu oznacza minimalny styk ze stołem roboczym i konieczność stosowania podpór na całej dolnej powierzchni. Tam, gdzie to możliwe, zetnij spód modelu na płasko — wydruk będzie stabilniejszy i tańszy.</p>
    `
  }
];

module.exports = { blogPosts };
