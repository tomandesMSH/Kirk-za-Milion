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
]
