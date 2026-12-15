# Kirk za Milion

Denní hra pro ajťáky. Každý den 7 otázek z IT, na každou 25 sekund. Čím vzácnější (ale správná) odpověď, tím víc bodů a tím hlouběji tvoje sonda klesne stackem – od UI přes API, databázi a kernel až ke křemíku. Dno je 700 bodů.

Inspirováno žánrem „najdi vzácnou odpověď“ (Krillion, PONOR). Vlastní téma, grafika, texty i otázky.

## Spuštění

```bash
npm install
npm run dev          # vývojový server
npm run build        # produkční build do dist/
npm run data:sync    # převzetí otázek ze soukromého repozitáře se slovníky (viz níže)
npm test             # testy (normalizace, rozpis, slovníky, serverové funkce nad PGlite)
```

## Co hra umí

- **Denní ponor**: 7 otázek × 25 s, jeden pokus denně, série dní. Obnovení stránky uprostřed kola se počítá jako timeout.
- **Bodování podle vzácnosti**: Intern 10 · Copy-paste 15 (chytrácká / napůl sedící odpověď) · Junior 30 · Senior 60 · Architekt 85 · 10x engineer 100.
- **Tolerantní porovnání na serveru**: bez diakritiky, aliasy, drobné překlepy, čísla (porty, HTTP kódy) a klávesové zkratky.
- **Výsledky**: rozložení skóre („hlouběji než X % hráčů“), graf ponoru po kolech, všechny odpovědi ke každé otázce, kopírování výsledku, obrázek do stories, nepovinné hodnocení (1–5 hvězdiček, komentář, odkud ses o hře dozvěděl) a návrh otázky.
- **„Včera“** na úvodu: nejčastější odpověď a perla ke včerejším otázkám.
- **Nekonečný režim** a **archiv** starších dní (nepočítají se do série).
- **Profil**: deník, typ hráče, sondy odemykané sérií, sbírka tvorů (bugů) za úspěchy, odznaky, statistiky podle témat.
- **Měsíční Wrapped** v kartách s obrázkem ke sdílení.
- **Zvuky a hudba** syntetizované přes Web Audio.

## Backend (Supabase)

Hra potřebuje server: slovníky odpovědí jsou jen v databázi, takže odpovědi kontroluje Supabase. K tomu:

- skutečné podíly odpovědí a „hlouběji než X % hráčů“ (od 20 hráčů za den, do té doby odhad),
- denní a měsíční žebříček s přezdívkami,
- hlášení chybějících odpovědí, návrhy otázek a hodnocení dní na server + stránka `#/admin`,
- anonymní hráč bez registrace, volitelně s e-mailem (záloha postupu a přenos mezi zařízeními).

Nastavení:

1. Založ projekt na [supabase.com](https://supabase.com).
2. **Authentication → Sign In / Providers**: zapni *Allow anonymous sign-ins* a e-mail (magic link). Doporučuji zapnout i CAPTCHA proti hromadnému zakládání anonymních účtů.
3. **Authentication → URL Configuration**: přidej adresu hry (a `http://localhost:5173/`) do *Redirect URLs*.
4. Spusť v **SQL Editoru** postupně migrace ze `supabase/migrations/` a pak `seed.sql` ze soukromého repozitáře se slovníky (vytvoří ho `npm run data:sync`).
5. Zkopíruj `.env.example` do `.env` a doplň URL a anon key z **Project Settings → API**.
6. Admin: v profilu hry najdi „ID hráče“ a v SQL Editoru spusť `insert into public.admins values ('<ID>');`

Bezpečnost: všechny tabulky mají RLS. Prohlížeč pošle jen normalizovanou odpověď a `check_answer` ji porovná se slovníkem; u denní hry si server sám zapíše uznanou odpověď a hlídá 25 s na kolo. `submit_daily` pak počítá skóre jen z toho, co server ověřil. Celý slovník otázky (`question_answers`) a odpovědi dne (`day_stats`) dostane hráč až po odehrání, nekonečný režim bere jen otázky z uplynulých dní.

## Otázky a slovníky

Slovníky odpovědí jsou v **soukromém** repozitáři `Kirk-za-Milion-data`, naklonovaném vedle hry (`../Kirk-za-Milion-data`, nebo cesta v `KIRK_DATA`). Ve veřejném repozitáři jsou jen texty otázek a rozpis dnů.

Po změně otázek:

1. uprav otázky v datovém repozitáři,
2. spusť `npm run data:sync` – zkontroluje slovníky, přepíše `src/data/questions.ts` a `src/data/schedule.json` a do datového repozitáře zapíše `seed.sql`,
3. `seed.sql` spusť v SQL Editoru Supabase a pak commitni oba repozitáře.

Odpovědi nahlášené hráči jde na `#/admin` rovnou přidat do slovníku (nová odpověď, nebo jiný zápis existující). Platí hned, ale příští seed by je smazal, takže je převezmi do datového repozitáře: na `#/admin` dej **Stáhnout přírůstky**, ulož soubor jako `additions.json` do `../Kirk-za-Milion-data/`, spusť `npm run data:sync` a commitni datový repozitář. Přírůstky se připojí ke slovníkům; co už tam je, se přeskočí. Admin stránka ukazuje i kvalitu otázek: kolik kol skončilo bez odpovědi, skutečné podíly odpovědí proti odhadu a nejčastější netrefené vstupy.

Nové otázky jde přidávat i z mobilu: na `#/admin` v panelu **Nové otázky** ulož text, téma a případně poznámku (návrhy hráčů jde převzít tlačítkem **Beru…**). Pak dej **Kopírovat pro Claude** a seznam vlož do chatu s Claude Code v tomhle repozitáři. Claude dopíše odpovědi do `../Kirk-za-Milion-data/` a spustí `npm run data:sync`. Ty nahraješ `seed.sql`, commitne se a pushnou oba repozitáře a koncept označíš **Hotovo** (otázky, které už ve hře jsou, mají štítek „ve hře“).

Rozpis (`src/data/schedule.json`) je pevný: uplynulé dny, dnešek a zítřek se nikdy nemění, nové otázky se dostanou jen do budoucích dní. Nikdy nepoužité otázky jdou v rozpisu první.

## Struktura

- `src/data/questions.ts` – texty otázek (vygenerované, bez odpovědí)
- `src/data/schedule.json` – pevný rozpis dnů
- `src/data/world.ts` – úrovně, vrstvy stacku, zajímavosti, hlášky
- `src/data/collect.ts` – sondy a tvorové (pixel sprity)
- `src/game/` – normalizace odpovědí, denní rozpis, odhad statistik, úložiště, profil, zvuk, `online.ts` (Supabase)
- `supabase/` – migrace databáze
- `scripts/data-sync.ts` – převezme otázky ze soukromého repozitáře, rozpis a seed (logika v `scripts/data-lib.ts`)
- `tests/` – testovací sada otázek a testy serverových funkcí; GitHub Actions (`.github/workflows/ci.yml`) pouští build a testy u každého pushe. Cloudflare nasazuje nezávisle, CI je jen upozornění.
- `src/components/` – scéna (canvas), obrazovky
