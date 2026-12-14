# Kirk za Milion

Denní hra pro ajťáky. Každý den 7 otázek z IT, na každou 25 sekund. Čím vzácnější (ale správná) odpověď, tím víc bodů a tím hlouběji tvoje sonda klesne stackem – od UI přes API, databázi a kernel až ke křemíku. Dno je 700 bodů.

Inspirováno žánrem „najdi vzácnou odpověď“ (Krillion, PONOR). Vlastní téma, grafika, texty i otázky.

## Spuštění

```bash
npm install
npm run dev          # vývojový server
npm run build        # produkční build do dist/
npm run check-data   # kontrola slovníků odpovědí
```

## Co hra umí

- **Denní ponor**: 7 otázek × 25 s, jeden pokus denně, série dní. Obnovení stránky uprostřed kola se počítá jako timeout.
- **Bodování podle vzácnosti**: Intern 10 · Copy-paste 15 (chytrácká / napůl sedící odpověď) · Junior 30 · Senior 60 · Architekt 85 · 10x engineer 100.
- **Tolerantní porovnání**: bez diakritiky, aliasy, drobné překlepy, čísla (porty, HTTP kódy) a klávesové zkratky.
- **Výsledky**: rozložení skóre („hlouběji než X % hráčů“), graf ponoru po kolech, všechny odpovědi ke každé otázce, kopírování výsledku, obrázek do stories, hodnocení 1–5 a návrh otázky.
- **„Včera“** na úvodu: nejčastější odpověď a perla ke včerejším otázkám.
- **Nekonečný režim** a **archiv** starších dní (nepočítají se do série).
- **Profil**: deník, typ hráče, sondy odemykané sérií, sbírka tvorů (bugů) za úspěchy, odznaky, statistiky podle témat.
- **Měsíční Wrapped** v kartách s obrázkem ke sdílení.
- **Zvuky a hudba** syntetizované přes Web Audio.

## Backend (Supabase)

Bez nastavení hra běží offline a statistiky jen odhaduje. Se serverem přibude:

- skutečné podíly odpovědí a „hlouběji než X % hráčů“ (od 20 hráčů za den, do té doby odhad),
- denní a měsíční žebříček s přezdívkami,
- hlášení chybějících odpovědí, návrhy otázek a hodnocení dní na server + stránka `#/admin`,
- anonymní hráč bez registrace, volitelně s e-mailem (záloha postupu a přenos mezi zařízeními).

Nastavení:

1. Založ projekt na [supabase.com](https://supabase.com).
2. **Authentication → Sign In / Providers**: zapni *Allow anonymous sign-ins* a e-mail (magic link). Doporučuji zapnout i CAPTCHA proti hromadnému zakládání anonymních účtů.
3. **Authentication → URL Configuration**: přidej adresu hry (a `http://localhost:5173/`) do *Redirect URLs*.
4. Spusť v **SQL Editoru** `supabase/migrations/20261214000000_init.sql` a pak `supabase/seed.sql`.
5. Zkopíruj `.env.example` do `.env` a doplň URL a anon key z **Project Settings → API**.
6. Admin: v profilu hry najdi „ID hráče“ a v SQL Editoru spusť `insert into public.admins values ('<ID>');`

Po každé změně otázek spusť `npm run db:seed` a nový `supabase/seed.sql` nahraj znovu. Seed nic nemaže a rozpis už existujících dnů nepřepisuje.

Bezpečnost: všechny tabulky mají RLS. Hry se zapisují jen funkcí `submit_daily`, která bere otázky z rozpisu a body ze slovníku na serveru. Kompletní odpovědi dne (`day_stats`) dostane hráč až po odehrání, ať se nedá opisovat.

## Struktura

- `src/data/questions.ts` – otázky a slovníky (úrovně, aliasy `|`, pořadí = četnost)
- `src/data/world.ts` – úrovně, vrstvy stacku, zajímavosti, hlášky
- `src/data/collect.ts` – sondy a tvorové (pixel sprity)
- `src/game/` – porovnání odpovědí, denní rozpis, odhad statistik, úložiště, profil, zvuk, `online.ts` (Supabase)
- `supabase/` – migrace databáze a vygenerovaný seed
- `scripts/gen-seed.ts` – generuje seed z otázek
- `src/components/` – scéna (canvas), obrazovky

Nové otázky: přidej položku do `QUESTIONS` a spusť `npm run check-data`. Každých 7 otázek = 1 den bez opakování.
