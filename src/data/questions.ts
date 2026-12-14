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
]
