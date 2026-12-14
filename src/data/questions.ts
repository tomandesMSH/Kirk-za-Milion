// Otázky a slovníky odpovědí.
// Formát: každá úroveň je řetězec odpovědí oddělených ", ".
// Aliasy jedné odpovědi se oddělují "|" (první je kanonický tvar).
// V rámci úrovně jsou odpovědi seřazené od nejčastější.
// 15 = chytrácká / napůl sedící odpověď.

export type TopicId =
  | 'jazyky'
  | 'web'
  | 'systemy'
  | 'site'
  | 'hardware'
  | 'lide'
  | 'kultura'
  | 'data'
  | 'bezpecnost'
  | 'nastroje'

export const TOPICS: Record<TopicId, string> = {
  jazyky: 'Jazyky a kód',
  web: 'Web',
  systemy: 'Systémy',
  site: 'Sítě',
  hardware: 'Hardware',
  lide: 'Firmy a lidé',
  kultura: 'Hry a kultura',
  data: 'Data',
  bezpecnost: 'Bezpečnost',
  nastroje: 'Nástroje',
}

export interface QuestionDef {
  id: string
  q: string
  topic: TopicId
  /** Odpověď je číslo – z textu se vezme první číslo. */
  num?: boolean
  /** Klávesové zkratky – ignoruje se "+", "-" a mezery. */
  keys?: boolean
  t: { 10: string; 15?: string; 30: string; 60: string; 85: string; 100: string }
}

export const QUESTIONS: QuestionDef[] = [
  {
    id: 'jazyk',
    q: 'Napiš programovací jazyk',
    topic: 'jazyky',
    t: {
      10: 'Python|py, JavaScript|js, Java, C++|cpp, C#|csharp|c sharp, C, PHP',
      15: 'HTML, CSS, Markdown|md, JSON, YAML, XML, Excel',
      30: 'TypeScript|ts, Go|golang, Rust, Kotlin, Swift, Ruby, SQL',
      60: 'Scala, Haskell, Lua, Perl, Dart, R, Pascal, Delphi, Assembler|assembly|asm, Bash, MATLAB, Visual Basic|vb|vba, Objective-C|objc, Fortran, COBOL',
      85: 'Elixir, Erlang, Clojure, F#|fsharp, OCaml, Lisp|common lisp, Scheme, Prolog, Julia, Zig, Nim, Crystal, Groovy, Smalltalk, Ada, Racket, Elm, Solidity, Tcl',
      100: 'Brainfuck, Whitespace, Malbolge, Befunge, LOLCODE, Piet, Shakespeare, INTERCAL, APL, Forth, Simula, ALGOL, Karel',
    },
  },
  {
    id: 'linux-prikaz',
    q: 'Napiš linuxový příkaz',
    topic: 'systemy',
    t: {
      10: 'ls, cd, sudo, rm, mkdir, cp, mv, cat',
      15: 'rm -rf|rm -rf /, dir, cls, ipconfig',
      30: 'grep, chmod, pwd, touch, echo, man, apt|apt-get, nano, vim|vi, top, ping, ssh, find, kill, clear, exit',
      60: 'chown, tar, curl, wget, ps, df, du, head, tail, less, sed, awk, htop, history, whoami, systemctl, ln, mount, nohup, which',
      85: 'xargs, tee, rsync, dd, lsof, strace, crontab, journalctl, uname, umask, nc|netcat, tmux, screen, dmesg, iptables, sort, uniq, wc, diff, chroot',
      100: 'tac, yes, cowsay, sl, fortune, rev, factor, shuf, nl, banner, lolcat, cmatrix',
    },
  },
  {
    id: 'prohlizec',
    q: 'Napiš webový prohlížeč',
    topic: 'web',
    t: {
      10: 'Chrome|google chrome, Firefox|mozilla firefox, Safari, Edge|microsoft edge',
      15: 'Google, Bing, Yahoo, Seznam',
      30: 'Opera, Brave, Internet Explorer|ie|explorer, Vivaldi',
      60: 'Opera GX, Chromium, Tor Browser|tor, DuckDuckGo, Samsung Internet, Arc, Yandex Browser|yandex',
      85: 'Netscape|netscape navigator, Mosaic|ncsa mosaic, Lynx, Waterfox, LibreWolf, Pale Moon, Midori, Konqueror, Epiphany|gnome web, Maxthon, SeaMonkey, Zen Browser|zen, Ladybird, UC Browser',
      100: 'WorldWideWeb|nexus, w3m, Links, Dillo, Amaya, ELinks, NetSurf, qutebrowser',
    },
  },
  {
    id: 'http-kod',
    q: 'Napiš HTTP stavový kód (číslem)',
    topic: 'web',
    num: true,
    t: {
      10: '404, 200, 500',
      15: '420, 1337, 69, 666, 999',
      30: '403, 401, 301, 502, 503, 400',
      60: '302, 201, 204, 418, 429, 304, 504, 405, 409',
      85: '100, 101, 202, 206, 307, 308, 410, 413, 415, 422, 451, 501, 505, 511',
      100: '103, 207, 226, 402, 417, 425, 426, 508, 510, 102, 421, 423, 424, 428, 431',
    },
  },
  {
    id: 'procesory',
    q: 'Napiš firmu, která navrhuje nebo vyrábí procesory',
    topic: 'hardware',
    t: {
      10: 'Intel, AMD',
      15: 'Lenovo, Dell, HP, Asus, Acer, Microsoft',
      30: 'Apple, Qualcomm, Nvidia, Samsung, ARM',
      60: 'MediaTek, IBM, TSMC, Texas Instruments, HiSilicon|huawei, Broadcom, Motorola, VIA, Google',
      85: 'Cyrix, Zilog, MOS Technology|mos, Rockchip, Allwinner, SiFive, Loongson, Transmeta, Marvell, Microchip, Atmel, NXP, STMicroelectronics, Fujitsu, Ampere',
      100: 'Tesla, Unisoc|spreadtrum, MCST|elbrus, Hitachi, DEC|digital equipment, Sun Microsystems|sun, Groq, Cerebras',
    },
  },
  {
    id: 'opensource',
    q: 'Napiš open-source projekt',
    topic: 'nastroje',
    t: {
      10: 'Linux, Firefox, VLC, Android, LibreOffice, Git',
      15: 'GitHub, Wikipedie|wikipedia, ChatGPT, Stack Overflow',
      30: 'Python, Blender, GIMP, Ubuntu, WordPress, React, Node.js|node|nodejs, Kubernetes|k8s, VS Code|vscode|visual studio code, Chromium, Apache',
      60: 'PostgreSQL|postgres, Docker, OBS Studio|obs, Audacity, Thunderbird, Vim, Krita, Godot, Inkscape, Signal, Rust, KeePass, 7-Zip|7zip, Nextcloud, Home Assistant',
      85: 'Emacs, FFmpeg, curl, SQLite, Nginx, Redis, OpenSSL, Bitwarden, Jellyfin, Mastodon, Grafana, Arduino, Qt, GNOME, KDE',
      100: 'Doom, BusyBox, Pi-hole, ImageMagick, Gitea, Forgejo, coreutils, NetHack, OpenTTD, 0 A.D., SuperTuxKart',
    },
  },
  {
    id: 'zkratky',
    q: 'Napiš klávesovou zkratku',
    topic: 'nastroje',
    keys: true,
    t: {
      10: 'Ctrl+C|control+c, Ctrl+V|control+v, Ctrl+Z|control+z, Alt+F4, Ctrl+S|control+s',
      15: 'Esc|escape, Enter, Space|mezerník, F1, F5',
      30: 'Ctrl+A, Ctrl+X, Ctrl+Alt+Del|ctrl+alt+delete, Alt+Tab, Ctrl+F, Ctrl+P, Ctrl+Y, Win+D, Ctrl+T, Ctrl+W',
      60: 'Ctrl+Shift+T, Ctrl+Shift+Esc, Win+L, Win+Shift+S, Ctrl+R, Ctrl+N, Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Home, Ctrl+End, Win+E, Win+R, Ctrl+Shift+N, Ctrl+Shift+I, Ctrl+L, Cmd+C, Cmd+V, Cmd+Q',
      85: 'Ctrl+Shift+V, Win+V, Win+., Ctrl+D, Ctrl+K, Ctrl+/, Ctrl+Shift+P, Alt+Shift, Shift+Del|shift+delete, Ctrl+Backspace, Win+Tab, Ctrl+Shift+Del, Ctrl+H, Ctrl+J, Alt+Enter, Ctrl+Alt+T, Cmd+Space',
      100: ':wq|esc :wq, :q!, Ctrl+Alt+Shift+Win+L, Ctrl+Shift+Win+B|win+ctrl+shift+b, Ctrl+Alt+Backspace, Alt+SysRq+REISUB|reisub, Alt+PrintScreen',
    },
  },
  {
    id: 'os',
    q: 'Napiš operační systém',
    topic: 'systemy',
    t: {
      10: 'Windows, Linux, macOS|mac os|osx|os x|mac, Android, iOS',
      15: 'BIOS, UEFI, Emacs, Shell',
      30: 'Ubuntu, ChromeOS|chrome os, Debian, Fedora, Linux Mint|mint, Windows XP|xp, Windows 7, Windows 10, Windows 11, Arch Linux|arch, Kali Linux|kali, MS-DOS|dos',
      60: 'Unix, FreeBSD, Red Hat|rhel, CentOS, Manjaro, openSUSE|suse, Gentoo, HarmonyOS, iPadOS, watchOS, Windows Vista|vista, Windows 95, Windows 98, Pop!_OS|popos, Raspberry Pi OS|raspbian, Solaris, Symbian, elementary OS',
      85: 'OpenBSD, NetBSD, Haiku, BeOS, AmigaOS, OS/2, ReactOS, Plan 9, Alpine, NixOS, Slackware, Tails, Qubes OS|qubes, QNX, Zorin OS|zorin, Windows ME, Windows 2000, Windows NT, tvOS, Tizen, KaiOS, Sailfish OS|sailfish, webOS, BlackBerry OS, Minix, z/OS, AIX, HP-UX',
      100: 'TempleOS, SerenityOS, Redox, KolibriOS, MenuetOS, Inferno, FreeDOS, RISC OS, Multics, CP/M, GEOS, Fuchsia, Hannah Montana Linux',
    },
  },
  {
    id: 'databaze',
    q: 'Napiš databázi',
    topic: 'data',
    t: {
      10: 'MySQL, PostgreSQL|postgres, MongoDB|mongo, Oracle|oracle database, SQL Server|mssql|microsoft sql server',
      15: 'Excel, Google Sheets|tabulky google, Poznámkový blok|notepad, Sešit|papír',
      30: 'SQLite, Redis, MariaDB, Firebase, Access|ms access|microsoft access',
      60: 'Cassandra, DynamoDB, Elasticsearch|elastic, Neo4j, CouchDB, Supabase, Firestore, Db2|ibm db2, Cosmos DB|cosmosdb, BigQuery, Snowflake, InfluxDB, Couchbase',
      85: 'ClickHouse, CockroachDB, Memcached, RocksDB, LevelDB, HBase, Teradata, Sybase, Informix, FoxPro|visual foxpro, dBase, Firebird, TimescaleDB, DuckDB, SurrealDB, ScyllaDB, ArangoDB, Riak, etcd, H2, Realm, Pinecone, Milvus',
      100: 'Paradox, FileMaker, Clipper, Mnesia, Datomic, kdb+|kdb, Berkeley DB|bdb, LMDB, IMS, Adabas, Pick, MUMPS',
    },
  },
  {
    id: 'uvnitr-pc',
    q: 'Napiš něco, co najdeš uvnitř počítače',
    topic: 'hardware',
    t: {
      10: 'Procesor|cpu, RAM|operační paměť|paměť|pamet, Grafická karta|gpu|grafika, Základní deska|motherboard|mainboard|deska, Disk|harddisk|hdd|pevný disk, Zdroj|psu',
      15: 'Myš, Klávesnice, Monitor, Data, Virus|viry, Duch',
      30: 'SSD, Chladič|cooler, Větrák|ventilátor|fan|větráček, Kabely|kabel, Teplovodivá pasta|pasta|thermal paste, Prach',
      60: 'Síťová karta, Zvuková karta, BIOS|bios čip, Baterie|cmos baterie, Chipset, Kondenzátor, NVMe|m.2, DVD mechanika|mechanika|cd mechanika, Wi-Fi karta|wifi karta, Šroubek|šroub|šroubky, Pavouk',
      85: 'Tranzistor, Rezistor|odpor, Krystal|oscilátor, Jumper, Piezo|reproduček|speaker, Vodní chlazení|aio, VRM, Heatpipe|tepelná trubice, LED, RGB, PCIe slot|pcie, SATA kabel|sata',
      100: 'Zlato, Měď, Pájka|cín, Křemík, Šváb, Pavučina',
    },
  },
  {
    id: 'socialni-sit',
    q: 'Napiš sociální síť',
    topic: 'web',
    t: {
      10: 'Facebook|fb, Instagram|ig, TikTok, X|twitter, YouTube|yt',
      15: 'Tinder, Google, Wikipedie|wikipedia, E-mail|email',
      30: 'Snapchat, LinkedIn, Reddit, Pinterest, Discord, WhatsApp, Threads',
      60: 'Twitch, Tumblr, Telegram, BeReal, Mastodon, Bluesky, VK|vkontakte, WeChat, Quora, Messenger, Signal, Viber',
      85: 'MySpace, Lidé.cz|lide.cz|lidé, Spolužáci.cz|spoluzaci, Libimseti.cz|libimseti, Google+|google plus, Vine, Periscope, ICQ, Xchat|xchat.cz, Weibo, Clubhouse, Flickr, DeviantArt, Goodreads, Letterboxd, Strava, Line, Kik, Badoo, Orkut',
      100: 'Pokec|pokec.sk, Friendster, Bebo, Yik Yak, Path, Ello, Diaspora, Ask.fm, Omegle, Hi5',
    },
  },
  {
    id: 'git',
    q: 'Napiš příkaz Gitu (bez slova git)',
    topic: 'nastroje',
    t: {
      10: 'commit, push, pull, clone, add, status',
      15: 'push --force|push -f, commit --amend, reset --hard, yolo',
      30: 'merge, checkout, branch, init, log, fetch, diff, stash, rebase, reset, switch',
      60: 'cherry-pick, revert, tag, remote, restore, show, blame, config, rm, mv, help',
      85: 'bisect, reflog, worktree, submodule, clean, gc, archive, shortlog, describe, grep, notes, am, apply, format-patch, rerere, sparse-checkout, fsck, prune, ls-files',
      100: 'filter-branch, filter-repo, request-pull, instaweb, bundle, fast-import, whatchanged, maintenance, range-diff, mergetool, citool, hash-object, cat-file, update-index',
    },
  },
  {
    id: 'js-framework',
    q: 'Napiš JavaScriptový framework nebo knihovnu',
    topic: 'web',
    t: {
      10: 'React|react.js|reactjs, Angular, Vue|vue.js|vuejs, jQuery, Next.js|next|nextjs',
      15: 'Java, TypeScript|ts, CSS, HTML, JSON',
      30: 'Svelte, Express|express.js, Nuxt, Three.js|threejs, Bootstrap, Redux, Lodash, D3|d3.js, Electron, Vite, Webpack, Tailwind, Node.js|node|nodejs',
      60: 'Ember, Backbone, Remix, Astro, SolidJS|solid, Preact, Alpine.js|alpine, Gatsby, NestJS|nest, Socket.IO, Chart.js, Axios, Moment.js|moment, Mocha, Jest, Vitest, Prisma, Ionic, React Native, Qwik, Deno, Bun',
      85: 'Knockout, Meteor, Mithril, Lit, Stencil, Aurelia, Dojo, MooTools, Prototype|prototype.js, Underscore, RxJS, Ramda, Zod, Hono, Fastify, Koa, hapi, Phaser, Babylon.js, PixiJS, Polymer, Ext JS|extjs|sencha, Riot, Inferno, htmx, Marko',
      100: 'left-pad, is-odd, is-even, Vanilla JS|vanilla, YUI, script.aculo.us|scriptaculous, Hyperapp, Cycle.js, Ractive, Choo',
    },
  },
  {
    id: 'cesky-it',
    q: 'Napiš českou IT firmu nebo český software či web',
    topic: 'lide',
    t: {
      10: 'Seznam|seznam.cz, Avast, Alza|alza.cz, Kiwi.com|kiwi',
      15: 'ESET, Microsoft, Škoda, Kofola',
      30: 'JetBrains, Bohemia Interactive|bohemia, Mapy.cz|mapy, Rohlík|rohlik.cz, Warhorse Studios|warhorse, Productboard, Notino, Mall.cz|mall, AVG, Livesport|flashscore, Socialbakers|emplifi',
      60: 'Apify, Prusa Research|prusa|průša, Kentico, Smartlook, Rossum, Mews, Twisto, Liftago, Ataccama, Slevomat, Heureka, Pilulka, CZ.NIC|cznic, Sreality, Bezrealitky',
      85: 'Amanita Design|amanita, Madfinger Games|madfinger, SCS Software|scs, Keen Software House|keen, Pterodon, Illusion Softworks|illusion, 2K Czech, Altar Games|altar, Unicorn, Y Soft|ysoft, Dateio',
      100: 'TESLA, Zbrojovka Brno|zbrojovka, IQ 151|iq151, Ondra, T602, Atlas.cz|atlas, Centrum.cz|centrum',
    },
  },
  {
    id: 'port',
    q: 'Napiš číslo síťového portu, které znáš',
    topic: 'site',
    num: true,
    t: {
      10: '80, 443, 22, 8080',
      15: '1337, 420, 42, 65535, 65536',
      30: '21, 25, 3306, 3000, 53, 23, 5432',
      60: '110, 143, 3389, 27017, 6379, 8000, 8443, 5000, 1433, 993, 995, 587, 25565, 67, 68, 69, 123',
      85: '161, 389, 636, 445, 139, 1521, 5900, 9200, 11211, 2049, 179, 514, 873, 5672, 9092, 2181, 6443, 5353, 1194, 51820, 3128, 8888, 9000',
      100: '7, 9, 13, 17, 19, 31337, 6667, 194, 70, 79, 113, 666',
    },
  },
  {
    id: 'tla',
    q: 'Napiš třípísmennou zkratku z IT (třeba CPU)',
    topic: 'kultura',
    t: {
      10: 'CPU, GPU, RAM, USB, PDF, SSD, URL, WWW',
      15: 'BIOS, DHCP, RAID, HTTP, HTML, JSON, CRUD, SaaS, VLAN, ICMP, CSRF, RTFM, KISS, ACID, IT, AI, UI, UX, OS, PC',
      30: 'HDD, ROM, LAN, VPN, DNS, API, SQL, CSS, PHP, OOP, LED, FPS, IDE, CLI, GUI, PSU, ISP, FTP, SSH, TCP, UDP, XML, PNG, JPG, GIF, MP3, AWS, NFT, VGA, OCR',
      60: 'DOM, JWT, ORM, SDK, CDN, SSL, TLS, NAT, MAC, ARP, RGB, LCD, SoC, NAS, CRM, ERP, MVC, TDD, DDD, JVM, NPM, SEO, PWA, SPA, SSR, KVM, WAN, IoT, CAD, DRM, BSD, GNU, EOF, ACK, ISO, PID, CSV, EXE, DLL',
      85: 'ABI, BGP, CSP, XSS, DMA, FPU, MMU, TLB, IRQ, ECC, PCB, ALU, NOP, ACL, SMB, NFS, RPC, SOA, TTL, MTU, OSI, LTS, EOL, JIT, AOT, CVE, DoS, MFA, OTP, PKI, SSO, WAF, RFC, POC, MVP, SLA, SRE, BOM, UTF, CRC, LSB, MSB, LRU, DAG, BFS, DFS, AST, LLM, GAN, CNN, RNN, NLP, AGI, IRC',
      100: 'TLA, DRY, BBS, MUD, NaN, RMS',
    },
  },
  {
    id: 'hra-90s',
    q: 'Napiš počítačovou hru, která vyšla před rokem 2000',
    topic: 'kultura',
    t: {
      10: 'Doom, Tetris, Pac-Man|pacman, Super Mario Bros.|super mario|mario, Hledání min|minesweeper|miny, Solitaire|solitér|pasiáns',
      15: 'The Sims|sims, Mafia, Minecraft, Deus Ex, Diablo II|diablo 2, Half-Life 2',
      30: 'Quake, Half-Life, StarCraft, Diablo, Age of Empires|aoe, Pong, Space Invaders, Prince of Persia, Wolfenstein 3D|wolfenstein, Duke Nukem 3D|duke nukem, Warcraft, Heroes of Might and Magic|heroes, Command & Conquer|command and conquer|c&c, Pokémon|pokemon, The Legend of Zelda|zelda, Fallout, Tomb Raider, Snake|had, Lemmings, GTA|grand theft auto, Counter-Strike|cs',
      60: 'Dune II|dune 2, Civilization|civ, SimCity, The Secret of Monkey Island|monkey island, Myst, Unreal, Baldur’s Gate|baldurs gate, Commandos, RollerCoaster Tycoon, Theme Hospital, Dungeon Keeper, The Settlers|settlers, Transport Tycoon, Worms, Carmageddon, Need for Speed|nfs, FIFA, GoldenEye 007|goldeneye, Metal Gear Solid, Final Fantasy VII|ff7, Resident Evil, Silent Hill, Crash Bandicoot, Spyro, Sonic, Street Fighter II|street fighter, Mortal Kombat, Donkey Kong, Asteroids, Space Quest, King’s Quest|kings quest, Leisure Suit Larry|larry, System Shock, Thief',
      85: 'Hidden & Dangerous|hidden and dangerous, Polda, Dračí historie, Tajemství Oslího ostrova, 7 dní a 7 nocí, Fish Fillets, Elite, Lode Runner, Pitfall, Zork, Rogue, Colossal Cave Adventure|adventure, Spacewar!|spacewar, Another World, Flashback, Stunts, Master of Orion, UFO: Enemy Unknown|x-com|xcom, Syndicate, Grim Fandango, Day of the Tentacle, Full Throttle, Sam & Max, Fallout 2, Jagged Alliance, Little Big Adventure, Earthworm Jim, Chip’s Challenge, SkiFree, 3D Pinball|space cadet|pinball, Planescape: Torment|planescape',
      100: 'Tennis for Two, OXO, Computer Space, Manic Miner, Jet Set Willy, Dizzy, Knight Lore, Bertie the Brain',
    },
  },
  {
    id: 'datovy-typ',
    q: 'Napiš datový typ',
    topic: 'jazyky',
    t: {
      10: 'int|integer, string|str|řetězec, bool|boolean, float',
      15: 'NaN, proměnná|variable, třída|class, JSON, CSV',
      30: 'double, char, array|pole, long, list|seznam, object|objekt, null',
      60: 'byte, short, void, tuple, dict|dictionary|slovník, map, set, enum, struct, decimal, any, undefined, number, BigInt, bit, varchar',
      85: 'union, pointer|ukazatel, unsigned, uint, i32, u8, f64, never, unknown, symbol, Option, Result, record, nil, None, Maybe, rune, usize',
      100: 'nibble, qword, dword, Either, HList, Unit, Nothing, Void*|void pointer',
    },
  },
  {
    id: 'notebook',
    q: 'Napiš značku notebooků nebo počítačů',
    topic: 'hardware',
    t: {
      10: 'Lenovo, HP|hewlett-packard, Dell, Asus, Apple|macbook, Acer',
      15: 'Intel, AMD, Nvidia, Windows',
      30: 'MSI, Microsoft|surface, Samsung, Toshiba, Razer, Huawei, Xiaomi, Sony|vaio, ThinkPad',
      60: 'Alienware, Gigabyte|aorus, Fujitsu, LG, Medion, Framework, Chuwi, Honor, Packard Bell, Compaq, IBM, Panasonic|toughbook, Getac, System76',
      85: 'Gateway, eMachines, Commodore, Atari, Sinclair, Amstrad, Olivetti, Siemens Nixdorf, Clevo, Tuxedo, Purism, Pine64|pinebook, Wortmann|terra, Schenker',
      100: 'Osborne, Kaypro, Epson, GRiD|grid compass, Psion, Tandy, Didaktik',
    },
  },
  {
    id: 'osobnost',
    q: 'Napiš slavnou osobnost z IT (stačí příjmení)',
    topic: 'lide',
    t: {
      10: 'Bill Gates|gates, Steve Jobs|jobs, Elon Musk|musk, Mark Zuckerberg|zuckerberg',
      15: 'Tony Stark|iron man, Neo, Elliot Alderson|mr. robot, Sheldon Cooper|sheldon, Moss, Dilbert',
      30: 'Linus Torvalds|torvalds|linus, Steve Wozniak|wozniak|woz, Jeff Bezos|bezos, Alan Turing|turing, Larry Page|page, Sergey Brin|brin, Tim Cook|cook, Sam Altman|altman, Jensen Huang|huang, Satya Nadella|nadella, Ada Lovelace|lovelace',
      60: 'Tim Berners-Lee|berners-lee|berners lee, Dennis Ritchie|ritchie, Ken Thompson|thompson, Grace Hopper|hopper, Richard Stallman|stallman, John Carmack|carmack, Guido van Rossum|van rossum|guido, Bjarne Stroustrup|stroustrup, James Gosling|gosling, Charles Babbage|babbage, John von Neumann|von neumann|neumann, Edward Snowden|snowden, Paul Allen|allen, Steve Ballmer|ballmer, Gabe Newell|newell|gaben, Sundar Pichai|pichai, Jack Dorsey|dorsey, Larry Ellison|ellison, Michael Dell, Pavel Durov|durov, Vitalik Buterin|buterin, Satoshi Nakamoto|nakamoto|satoshi, Margaret Hamilton|hamilton, Konrad Zuse|zuse, Demis Hassabis|hassabis, Geoffrey Hinton|hinton',
      85: 'Brendan Eich|eich, Rasmus Lerdorf|lerdorf, Yukihiro Matsumoto|matsumoto|matz, Anders Hejlsberg|hejlsberg, Donald Knuth|knuth, Edsger Dijkstra|dijkstra, Claude Shannon|shannon, John McCarthy|mccarthy, Alan Kay|kay, Douglas Engelbart|engelbart, Vint Cerf|cerf, Kent Beck|beck, Martin Fowler|fowler, Robert C. Martin|uncle bob, Gordon Moore|moore, Robert Noyce|noyce, Seymour Cray|cray, Jack Kilby|kilby, Hedy Lamarr|lamarr, Kevin Mitnick|mitnick, John McAfee|mcafee, Larry Wall|wall, Rob Pike|pike, Dan Abramov|abramov, Evan You, Ryan Dahl|dahl, David Heinemeier Hansson|dhh, Jimmy Wales|wales, Aaron Swartz|swartz',
      100: 'Antonín Svoboda|svoboda, Eduard Kučera|kučera, Pavel Baudiš|baudiš, Ivo Lukačovič|lukačovič, Oliver Dlouhý|dlouhý, Josef Průša|průša, Marek Rosa, Daniel Vávra|vávra, Terry A. Davis|terry davis, Tommy Flowers|flowers, Gunpei Yokoi|yokoi, Niklaus Wirth|wirth, Edgar F. Codd|codd, Barbara Liskov|liskov, Radia Perlman|perlman',
    },
  },
  {
    id: 'pripona',
    q: 'Napiš příponu souboru',
    topic: 'systemy',
    t: {
      10: 'exe, pdf, txt, jpg|jpeg, png, mp3, mp4, docx|doc',
      15: 'složka|folder, zástupce, virus, exe.exe',
      30: 'zip, html|htm, gif, xlsx|xls, pptx|ppt, py, js, csv, json, rar, wav, mov, avi, svg, bat, css, iso, dll',
      60: 'java, cpp, c, h, php, sh, md, xml, yml|yaml, sql, log, ini, cfg, tar, gz, 7z, apk, dmg, msi, jar, psd, webp, mkv, flac, ogg, ttf, otf, ico, rtf, odt, tex, ts, ipynb, deb, rpm, bin, bmp',
      85: 'tsx, jsx, rs, go, rb, kt, swift, lua, toml, env, lock, vue, scss, sass, wasm, so, dylib, o, obj, class, pyc, img, vmdk, vhd, sqlite|db, bak, tmp, sys, inf, reg, lnk, torrent, epub, mobi, heic, avif, blend, fbx, stl, gcode, dwg, mid|midi',
      100: 'com, scr, pif, cab, chm, hlp, nfo, diz, cue, mdf, nes, wad, pak, bsp, swf, fla, eps, xcf, kra, ppm, tga, pcx, lzh, arj, zoo',
    },
  },
  {
    id: 'utok',
    q: 'Napiš druh kybernetického útoku nebo malwaru',
    topic: 'bezpecnost',
    t: {
      10: 'Virus, Phishing|fishing, Trojský kůň|trojan|trojan horse|trojský, DDoS|ddos útok, Ransomware, Malware',
      15: 'Hacker, Heslo 1234|1234, Tchyně, Windows, Aktualizace|update',
      30: 'Spyware, Adware, Keylogger, Červ|worm, Botnet, Spam, Rootkit, Brute force|brute-force, SQL injection|sql injekce|sqli, DoS, Man in the middle|mitm|man-in-the-middle, Backdoor|zadní vrátka, Zero-day|0day|zero day, Exploit, Scam',
      60: 'XSS|cross-site scripting, CSRF, Sociální inženýrství|social engineering, Spoofing, Sniffing, Pharming, Smishing, Vishing, Whaling, Spear phishing, Cryptojacking, Clickjacking, Credential stuffing, Password spraying, DNS spoofing|dns poisoning, ARP spoofing, Buffer overflow|přetečení bufferu, Supply chain|supply chain attack, Scareware, Wiper, RAT, Session hijacking, Typosquatting, Deepfake, Juice jacking, Evil twin, Wardriving, Drive-by download',
      85: 'Rainbow table, Replay attack, Side-channel|side channel, Timing attack, Rowhammer, Spectre, Meltdown, Heartbleed, Log4Shell, Stuxnet, WannaCry, NotPetya, ILOVEYOU|i love you, Mirai, Emotet, Conficker, Zeus, CryptoLocker, Pegasus, MyDoom, SQL Slammer|slammer, Code Red, Morris worm|morris, Bluejacking, Bluesnarfing, BadUSB, Rubber Ducky, Cold boot, Evil maid, Watering hole, Tailgating, Dumpster diving, Shoulder surfing, Quishing, SIM swap|sim swapping, XXE, SSRF, RCE, Path traversal|directory traversal, Prototype pollution, ReDoS, Zip bomb|zip bomba, Fork bomb|fork bomba, Billion laughs',
      100: 'Brain, Creeper, Reaper, Elk Cloner, Jerusalem, Michelangelo, CIH|chernobyl, Melissa, Nimda, Sasser, Blaster, Storm Worm, Flame, Duqu, Regin, Shamoon, Samy worm|samy',
    },
  },
  {
    id: 'jednotka-dat',
    q: 'Napiš jednotku množství dat',
    topic: 'hardware',
    t: {
      10: 'Bit, Bajt|byte|b, Kilobajt|kb|kilobyte, Megabajt|mb|megabyte, Gigabajt|gb|gigabyte|giga, Terabajt|tb|terabyte',
      15: 'Mb/s|megabit za sekundu|mbps, Hertz|hz, FPS, Pixel|px, mAh',
      30: 'Petabajt|pb|petabyte, Megabit|mbit, Kilobit|kbit, Gigabit|gbit',
      60: 'Exabajt|eb|exabyte, Zettabajt|zb|zettabyte, Yottabajt|yb|yottabyte, Gibibajt|gib|gibibyte, Mebibajt|mib|mebibyte, Kibibajt|kib|kibibyte, Tebibajt|tib|tebibyte, Nibble|nybble, Word|slovo',
      85: 'Ronnabajt|ronnabyte, Quettabajt|quettabyte, Oktet|octet, Dword, Qword, Sektor, Blok, Cluster|klastr, Stránka|page',
      100: 'Shannon, Nat, Hartley|ban, Trit, Tryte, Qubit',
    },
  },
  {
    id: 'editor',
    q: 'Napiš vývojové prostředí nebo textový editor',
    topic: 'nastroje',
    t: {
      10: 'VS Code|visual studio code|vscode, Poznámkový blok|notepad, Visual Studio, IntelliJ IDEA|intellij',
      15: 'Word|microsoft word, Excel, Malování|paint, ChatGPT, Papír, Google Docs',
      30: 'Notepad++, Vim|vi, Eclipse, PyCharm, Android Studio, Xcode, Sublime Text|sublime, Atom, Nano, Cursor, NetBeans, WebStorm, Emacs',
      60: 'Neovim|nvim, Rider, CLion, PhpStorm, GoLand, RubyMine, DataGrip, Brackets, Dreamweaver, Code::Blocks|codeblocks, Dev-C++|devc++, Jupyter|jupyter notebook, Spyder, RStudio, Zed, Fleet, Thonny, Arduino IDE, Replit, CodePen, Kate, Gedit, Geany, TextMate, BBEdit, Windsurf',
      85: 'Turbo Pascal, Turbo C|borland c++, QBasic, Delphi, Lazarus, Kakoune, Helix, micro, joe, pico, mcedit, PSPad, UltraEdit, EditPlus, Komodo, Light Table, Nova, Pulsar, Lapce, BlueJ, Greenfoot, Qt Creator, KDevelop',
      100: 'ed, TECO, QuickBASIC, Visual Basic 6|vb6, JBuilder, Acme, sam, WordStar, T602, Edlin',
    },
  },
  {
    id: 'cloud',
    q: 'Napiš cloudovou službu nebo hosting',
    topic: 'web',
    t: {
      10: 'Google Drive|drive, iCloud, OneDrive, Dropbox, AWS|amazon web services, Azure|microsoft azure',
      15: 'Cloud, Mrak, Nebe, Google, Internet',
      30: 'Google Cloud|gcp, Mega|mega.nz, Heroku, Firebase, Vercel, Netlify, DigitalOcean, Cloudflare, Oracle Cloud, IBM Cloud, Box, WeTransfer, GitHub, Ulož.to|uloz.to|ulozto',
      60: 'Hetzner, OVHcloud|ovh, Linode, Vultr, Render, Fly.io|fly, Railway, Supabase, Backblaze, Wasabi, Alibaba Cloud|aliyun, Tencent Cloud, Scaleway, Wedos, Forpsi, Active24, pCloud, Proton Drive, Rackspace, Salesforce',
      85: 'OpenShift, Cloud Foundry, Platform.sh, Glitch, PythonAnywhere, Deno Deploy, Koyeb, UpCloud, Exoscale, Contabo, Kinsta, WP Engine, Zoho, Tresorit, Sync.com, Seafile, Bunny.net|bunny, Fastly, Akamai, Equinix',
      100: 'GeoCities, Angelfire, Tripod, Megaupload, RapidShare, Xdrive, Sweb.cz|sweb, Uschovna.cz|uschovna, Edisk.cz|edisk, Hellshare, Rajče.net|rajče',
    },
  },
  {
    id: 'konzole',
    q: 'Napiš herní konzoli',
    topic: 'kultura',
    t: {
      10: 'PlayStation|ps|ps5|ps4|playstation 5|playstation 4, Xbox, Nintendo Switch|switch, Game Boy|gameboy',
      15: 'PC|počítač, Mobil|telefon, Steam, Joystick, Gamepad|ovladač',
      30: 'PlayStation 2|ps2, PlayStation 3|ps3, PlayStation 1|ps1|psx, Wii, Nintendo DS|ds, PSP, Xbox 360|360, Steam Deck, NES, SNES|super nintendo, Nintendo 64|n64, 3DS|nintendo 3ds, GameCube, Wii U, Xbox One, Xbox Series X|series x',
      60: 'Sega Mega Drive|mega drive|genesis, Atari 2600|atari, Dreamcast, PS Vita|vita, Game Boy Advance|gba, Game Boy Color|gbc, Sega Saturn|saturn, Master System, Game Gear, Meta Quest|oculus|quest, ZX Spectrum|spectrum, Commodore 64|c64, Amiga, N-Gage, Tamagotchi, Brick Game|brick, Switch 2|nintendo switch 2, ROG Ally, Ouya, Stadia',
      85: 'Virtual Boy, Neo Geo, TurboGrafx-16|pc engine, Atari Jaguar|jaguar, Atari Lynx|lynx, 3DO, Sega 32X|32x, Mega-CD|sega cd, CD-i|philips cd-i, ColecoVision, Intellivision, Magnavox Odyssey|odyssey, Vectrex, WonderSwan, Neo Geo Pocket, Game & Watch, Playdate, Analogue Pocket, Pokémon Mini, Didaktik Gama, PMD 85, Atari ST, MSX, Amstrad CPC, Dendy',
      100: 'Brown Box, Nimrod, Color TV-Game, Fairchild Channel F|channel f, Bally Astrocade|astrocade, Game.com|tiger game.com, Gizmondo, Zeebo, Nuon, Apple Pippin|pippin, Sega Pico|pico, R-Zone, HyperScan',
    },
  },
  {
    id: 'konektor',
    q: 'Napiš typ kabelu nebo konektoru',
    topic: 'hardware',
    t: {
      10: 'USB, HDMI, USB-C|usb c|typ c|type-c, Ethernet|lan kabel|rj45|síťový kabel|lan, Jack|audio jack|3.5mm',
      15: 'Bluetooth, Wi-Fi|wifi, Prodlužovačka|prodlužovák, Šňůra na prádlo',
      30: 'VGA, DisplayPort|dp, Lightning, DVI, Micro USB|microusb, Mini USB, SATA, Thunderbolt, Optický kabel|optika|fiber|optické vlákno, Koaxiální kabel|koax|koaxiál, Napájecí kabel|napájení, SCART, PS/2|ps2',
      60: 'Molex, PCIe kabel, Cinch|rca|chinch, Toslink|optický audio|spdif|s/pdif, XLR, Mini DisplayPort, MagSafe, FireWire|ieee 1394, USB-A, USB-B, eSATA, RJ11|telefonní kabel, EPS|8pin|8-pin, ATX 24pin|24pin|24-pin, BNC, Kroucená dvojlinka|twisted pair, IDE|pata, SFP, Cat6|cat 6|cat5|cat 5',
      85: 'Sériový port|rs-232|rs232|com port|serial, Paralelní port|lpt|parallel, Centronics, SCSI, DB-9|db9, DB-25|db25, Mini-DIN, S-Video, Kompozit|composite, Komponent|component, 12VHPWR|12v-2x6, Apple 30-pin|30pin, U.2, OCuLink, MIDI, Game port, GPIO, JTAG, UART, I2C, SPI, CAN, Speakon, TRRS, IEC C13|c13, C7|osmička',
      100: 'Apple Desktop Bus|adb, AUI, Token Ring, ISA, VESA Local Bus|vlb, AGP, ADC|apple display connector',
    },
  },
  {
    id: 'tld',
    q: 'Napiš doménu nejvyššího řádu (třeba .cz)',
    topic: 'site',
    t: {
      10: '.com, .cz, .org, .sk, .net, .eu',
      15: '.exe, .jpg, .html, .pdf, .txt',
      30: '.de, .uk|.co.uk, .io, .gov, .edu, .info, .ai, .us, .ru, .pl, .at, .fr, .app, .dev',
      60: '.xyz, .online, .tv, .me, .co, .biz, .it, .es, .nl, .ch, .cn, .jp, .ua, .hu, .ca, .au, .tech, .shop, .store, .gg, .ly, .fm, .tk, .mil, .int, .site, .blog, .club, .cloud',
      85: '.su, .arpa, .aero, .museum, .coop, .jobs, .travel, .mobi, .tel, .cat, .asia, .post, .xxx, .bot, .wtf, .lol, .ninja, .pizza, .beer, .praha, .berlin, .london, .nyc, .google, .ad, .va, .aq, .gl, .is, .nu, .ws, .to, .cc, .sh, .md, .ac, .im, .so',
      100: '.cs, .yu, .dd, .zr, .an, .bv, .sj, .gb, .um, .tp, .onion, .local, .localhost, .test, .example, .invalid, .internal',
    },
  },
  {
    id: 'ai',
    q: 'Napiš AI asistenta, model nebo nástroj',
    topic: 'lide',
    t: {
      10: 'ChatGPT|chat gpt|gpt, Gemini|google gemini|bard, Copilot|github copilot|microsoft copilot, Claude',
      15: 'Google, Wikipedie|wikipedia, Kalkulačka|calculator, Excel, Skynet|terminátor, HAL 9000|hal, JARVIS',
      30: 'Midjourney, DALL-E|dalle|dall·e, Grok, Llama, Mistral|le chat, Perplexity, DeepSeek, GPT-4|gpt4, Siri, Alexa, Stable Diffusion, Cursor, Sora',
      60: 'Notion AI, Character.AI|character ai, Runway, ElevenLabs, Suno, Whisper, Ollama, Hugging Face, Qwen, Phi, Gemma, Claude Code, Codex, Adobe Firefly|firefly, Leonardo, Pi, Jasper, Grammarly, DeepL, Google Assistant, Cortana, Bixby, IBM Watson|watson, AlphaGo, AlphaFold',
      85: 'Falcon, BLOOM, GPT-2, GPT-3, BERT, T5, PaLM, LaMDA, Chinchilla, Gopher, Sydney, Tay, AlphaZero, AlphaStar, OpenAI Five, Deep Blue, Kimi, Command R|cohere, Vicuna, Alpaca, Udio, Pika, Kling, Flux, Imagen, Veo, Gato, Galactica, Tabnine, Kite',
      100: 'ELIZA, PARRY, SHRDLU, A.L.I.C.E.|alice, Jabberwacky, Cleverbot, SmarterChild, Pepík|sponka|clippy, Racter, Dr. Sbaitso, Akinator, XiaoIce',
    },
  },
  {
    id: 'klavesa',
    q: 'Napiš klávesu na klávesnici',
    topic: 'hardware',
    t: {
      10: 'Enter, Mezerník|space|spacebar, Esc|escape, Shift, Ctrl|control, Alt, Backspace, Tab',
      15: 'Any key|libovolná klávesa, Tlačítko myši|myš, Reset, Vypínač|power button',
      30: 'Caps Lock|capslock, Delete|del, Windows|win|super, F1, F5, F12, Šipka|šipky|arrow, Home, End, Fn, Insert|ins, AltGr|alt gr, Num Lock|numlock, Print Screen|prtsc|printscreen|prt sc, Page Up|pgup, Page Down|pgdn',
      60: 'Scroll Lock|scrolllock, Pause|break|pause break, Kontextové menu|menu|context menu, Cmd|command|⌘, Option, Return, Ztlumit|mute, Hlasitost|volume, Play|play pause, Sleep, Eject',
      85: 'F13, F24, SysRq|sys rq, Compose, Hyper, Meta, Copilot klávesa|copilot, Help, Kana, Henkan, Muhenkan, Fn Lock, Kalkulačka|calculator',
      100: 'Rubout, Symbol Shift, Turbo, Repeat, Lisp',
    },
  },
  {
    id: 'css-barva',
    q: 'Napiš barvu, kterou CSS zná jménem (anglicky)',
    topic: 'web',
    t: {
      10: 'red, blue, green, black, white, yellow',
      15: '#fff|#ffffff, #000|#000000, rgb, červená, modrá, zelená, černá, bílá',
      30: 'orange, purple, pink, gray|grey, brown, cyan, magenta, violet, transparent, silver, gold',
      60: 'navy, teal, lime, maroon, olive, aqua, fuchsia, coral, salmon, crimson, indigo, turquoise, beige, khaki, tomato, orchid, plum, tan, ivory, lavender, chocolate, azure, lightblue, darkblue, skyblue, hotpink, deeppink, darkgreen, lightgreen, darkred',
      85: 'papayawhip, peachpuff, moccasin, gainsboro, thistle, cornsilk, lemonchiffon, mistyrose, blanchedalmond, burlywood, cadetblue, chartreuse, firebrick, goldenrod, honeydew, mintcream, oldlace, palegoldenrod, peru, rosybrown, sienna, seashell, slategray, snow, wheat, whitesmoke, aliceblue, antiquewhite, darkkhaki, lawngreen, linen, navajowhite, powderblue, darkorchid, dodgerblue, springgreen, steelblue, royalblue, midnightblue, forestgreen, seagreen, darkslategray',
      100: 'rebeccapurple, currentcolor, canvastext, buttonface, highlight, graytext, linktext, visitedtext',
    },
  },
  {
    id: 'devops',
    q: 'Napiš nástroj, který používají DevOps',
    topic: 'nastroje',
    t: {
      10: 'Docker, Kubernetes|k8s, Git, Jenkins, GitHub Actions',
      15: 'Káva|kafe|coffee, Stack Overflow, ChatGPT, Restart|restartovat, Ctrl+C',
      30: 'GitLab|gitlab ci, Terraform, Ansible, AWS, Azure DevOps, Grafana, Prometheus, Helm, Nginx, Bash, Jira, CircleCI, Travis CI|travis, Argo CD|argocd|argo, Puppet, Chef, Vagrant, Podman',
      60: 'Kibana, Elasticsearch, ELK, Logstash, Datadog, New Relic, Sentry, Zabbix, Nagios, Consul, Vault, Packer, Nomad, Pulumi, Istio, Linkerd, Traefik, HAProxy, OpenShift, Rancher, k3s, minikube, kind, Docker Compose|compose, Harbor, Nexus, Artifactory, SonarQube|sonar, TeamCity, Bamboo, Octopus Deploy|octopus, Spinnaker, Flux, Kustomize, Loki, Jaeger, OpenTelemetry|otel, Fluentd, Splunk, PagerDuty, Opsgenie',
      85: 'SaltStack|salt, CFEngine, Juju, Mesos, Docker Swarm|swarm, Buildah, Kaniko, containerd, CRI-O, runc, Cilium, Calico, Flannel, etcd, CoreDNS, Envoy, Crossplane, Backstage, Tekton, Drone, Woodpecker, Concourse, Buildkite, Dagger, Earthly, Bazel, Nix, Chaos Monkey, k9s, Lens, Velero, cert-manager, Karpenter, Atlantis, Terragrunt, OpenTofu',
      100: 'Hudson, CruiseControl, Capistrano, Fabric, make|makefile, cron, Cobbler',
    },
  },
  {
    id: 'klicove-slovo',
    q: 'Napiš klíčové slovo z nějakého programovacího jazyka',
    topic: 'jazyky',
    t: {
      10: 'if, else, for, while, return, function, int',
      15: 'print, console.log, printf, echo, main, hello world, foo, bar',
      30: 'class, var, let, const, public, private, void, import, def, true, false, null, new, this, static, break, continue, switch, case, try, catch',
      60: 'do, elif, lambda, async, await, yield, throw, throws, finally, extends, implements, interface, enum, struct, package, protected, abstract, final, override, virtual, namespace, using, typeof, instanceof, in, export, default, goto, sizeof, None, self, super, pass, with, as, is, not, and, or, del, global, fn, mut, impl, match, loop, func, defer, val, fun, when',
      85: 'volatile, extern, register, unsigned, signed, inline, constexpr, mutable, friend, template, typename, explicit, noexcept, nonlocal, assert, synchronized, transient, native, strictfp, unsafe, crate, dyn, trait, where, sealed, record, fallthrough, unless, elsif, ensure, rescue, begin, end, then, fi, esac, done, debugger, delete, readonly, declare, keyof, infer, satisfies, internal, lateinit, companion, inout, guard, deinit',
      100: 'COMEFROM|come from, PLEASE, GOSUB, PEEK, POKE, REM, DIM, wend, auto, restrict, co_await, co_yield, thread_local, alignas',
    },
  },
]
