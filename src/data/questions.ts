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
]
