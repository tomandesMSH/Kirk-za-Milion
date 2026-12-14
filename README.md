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

## Stav: zatím bez serveru

Vše se ukládá do `localStorage`. Podíly hráčů a rozložení skóre jsou **odhad** z pořadí ve slovníku (v UI označeno). Nahlášené chybějící odpovědi a návrhy otázek čekají lokálně na odeslání.

Připraveno na backend:

- celostátní žebříček,
- horký brambor (multiplayer 2–16 hráčů se skrytým časovačem),
- párty na TV (televize + mobily přes QR kód).

## Struktura

- `src/data/questions.ts` – otázky a slovníky (úrovně, aliasy `|`, pořadí = četnost)
- `src/data/world.ts` – úrovně, vrstvy stacku, zajímavosti, hlášky
- `src/data/collect.ts` – sondy a tvorové (pixel sprity)
- `src/game/` – porovnání odpovědí, denní rozpis, odhad statistik, úložiště, profil, zvuk
- `src/components/` – scéna (canvas), obrazovky

Nové otázky: přidej položku do `QUESTIONS` a spusť `npm run check-data`. Každých 7 otázek = 1 den bez opakování.
