import { useEffect } from 'react'
import type { SetScene } from '../App'
import { Logo } from './ui'

const OPERATOR = 'tomandesMSH'
const OPERATOR_URL = 'https://github.com/tomandesMSH'
const CONTACT = 'tomandesmsh@gmail.com'

/** Soukromí a podmínky. Kotva #/soukromi/smazani skočí rovnou na mazání údajů. */
export default function Privacy({ setScene, section }: { setScene: SetScene; section?: string }) {
  useEffect(() => setScene({ depth: 120, anchor: 0.45, probeX: 0.86 }), [setScene])
  useEffect(() => {
    if (section) document.getElementById(section)?.scrollIntoView({ block: 'start' })
    else window.scrollTo(0, 0)
  }, [section])

  const op = (
    <a href={OPERATOR_URL} target="_blank" rel="noreferrer">
      {OPERATOR}
    </a>
  )
  const mail = <a href={`mailto:${CONTACT}`}>{CONTACT}</a>

  return (
    <div className="page legal">
      <header className="page-head">
        <Logo small />
        <h1>SOUKROMÍ A PODMÍNKY</h1>
        <p className="muted">
          Kirk za Milion je denní hra pro ajťáky. Provozuje ji {op}, kontakt: {mail}. Ukládáme jen to, co hra potřebuje ke svému chodu.
        </p>
      </header>

      <section className="panel">
        <h2>V TVÉM PROHLÍŽEČI</h2>
        <p>
          Postup ve hře (odehrané dny, série, odznaky, sbírka, statistiky) a nastavení jsou v úložišti prohlížeče (localStorage),
          stejně jako přihlášení k serveru. Cookies nepoužíváme.
        </p>
      </section>

      <section className="panel">
        <h2>NA SERVERU</h2>
        <p>Při prvním spuštění dostaneš anonymní účet s náhodným ID. Bez e-mailu o tobě nevíme nic dalšího. K tomuto ID ukládáme:</p>
        <ul>
          <li>
            průběh denní hry: odpovědi, body a čas začátku a konce každého kola. Server podle nich počítá skóre a hlídá časový limit.
            Neuznané pokusy si pamatujeme, abychom mohli doplňovat slovníky. Ve statistikách se z nich počítají jen souhrnná čísla.
          </li>
          <li>přezdívku, pokud si ji zvolíš. Spolu se skóre ji v žebříčku vidí všichni.</li>
          <li>co sám pošleš: nahlášenou odpověď, návrh otázky, hodnocení a komentář ke dni, odkud ses o hře dozvěděl.</li>
          <li>zálohu postupu, aby šel přenést mezi zařízeními.</li>
          <li>e-mail, jen když ho k účtu připojíš (viz níže).</li>
        </ul>
        <p>
          Údaje neprodáváme, nepoužíváme k reklamě a nikomu je nedáváme. Ostatní hráči vidí jen žebříček (přezdívka a skóre) a souhrnné
          statistiky odpovědí.
        </p>
      </section>

      <section className="panel">
        <h2>E-MAIL (VOLITELNÝ)</h2>
        <p>
          Když v profilu připojíš e-mail, uložíme ho k účtu a pošleme na něj přihlašovací odkaz. Díky tomu se dostaneš ke svému postupu
          i z jiného zařízení. Nic jiného ti neposíláme. E-maily odesílá služba Brevo. Právním základem je tvůj souhlas: připojení
          e-mailu můžeš kdykoli zrušit smazáním účtu. Pokud ti ještě nebylo 15 let, připoj e-mail jen se souhlasem rodiče.
        </p>
      </section>

      <section className="panel">
        <h2>SLUŽBY, KTERÉ HRA POUŽÍVÁ</h2>
        <ul>
          <li>Cloudflare Pages: provoz webu (síť serverů po celém světě, firma z USA).</li>
          <li>Cloudflare Turnstile: při založení anonymního účtu neviditelně ověří, že nejsi skript.</li>
          <li>Cloudflare Web Analytics: počet návštěv bez cookies a bez sledování jednotlivců.</li>
          <li>Supabase: databáze a přihlašování. Data jsou uložená v EU (Irsko).</li>
          <li>Brevo: odesílání přihlašovacích e-mailů (firma z EU, Francie).</li>
        </ul>
        <p className="muted">
          Písma jsou součástí hry, nic se nestahuje od Googlu ani jiných třetích stran. U služeb výše platí i jejich vlastní zásady
          ochrany soukromí. Pokud se údaje dostanou mimo EU, jde to podle standardních smluvních doložek nebo rámce EU–USA pro ochranu
          údajů.
        </p>
      </section>

      <section className="panel" id="smazani">
        <h2>JAK SMAZAT ÚDAJE</h2>
        <ul>
          <li>
            <b>Účet a data na serveru:</b> Profil → Účet → „Smazat účet a data“. Smaže se účet, přezdívka, výsledky a průběh her, hlášení,
            návrhy, hodnocení, záloha i e-mail. Hned potom se smaže i postup v tomhle prohlížeči.
          </li>
          <li>
            <b>Jen prohlížeč:</b> v nastavení prohlížeče vymaž data stránky kirk.tomandes.eu. Na serveru ale zůstane anonymní účet s výsledky,
            které už nebudeš mít jak smazat. Proto radši použij tlačítko výše.
          </li>
          <li>Jinak napiš na {mail} a údaje smažu ručně.</li>
        </ul>
        <p>
          Údaje uchováváme, dokud účet nesmažeš. Máš právo na přístup ke svým údajům, jejich opravu, výmaz, omezení zpracování,
          přenositelnost a námitku. Stížnost můžeš podat u Úřadu pro ochranu osobních údajů (uoou.gov.cz).
        </p>
      </section>

      <section className="panel" id="podminky">
        <h2>PODMÍNKY POUŽÍVÁNÍ</h2>
        <ul>
          <li>Hra je zdarma a bez záruky. Může mít výpadky, chyby ve slovnících a může se kdykoli změnit nebo skončit.</li>
          <li>
            Hraj férově: žádné skripty, automatické zkoušení odpovědí ani obcházení časového limitu. Podezřelé výsledky můžeme vyřadit
            ze statistik i žebříčku.
          </li>
          <li>Přezdívka nesmí být urážlivá, vulgární ani se vydávat za někoho jiného. Takovou přezdívku můžeme změnit nebo smazat.</li>
          <li>Otázky, slovníky odpovědí, texty a grafika hry patří provozovateli. Výsledek nebo obrázek do stories klidně sdílej.</li>
          <li>Když se podmínky nebo zásady změní, upravíme tuhle stránku.</li>
        </ul>
      </section>

      <p className="muted legal-foot">
        <a href="#/">◂ zpět na úvod</a>
      </p>
    </div>
  )
}
