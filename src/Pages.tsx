import { useEffect, useState, type FormEvent } from "react";
import { fetchEntry, type Entry } from "./wiktionary";
import { Words } from "./ui";

const DAY = "sérendipité pétrichor crépuscule flâner éphémère ineffable susurrer mélancolie chatoyer nonchalance aurore quintessence palimpseste vagabonder luminescence apprivoiser frugal solstice engouement réminiscence badinage opalescent sibyllin dépaysement callipyge horizon bruine zéphyr acrimonie ubiquité".split(" ");

export function Home({ go }: { go: (w: string) => void }) {
  const now = new Date();
  const word = DAY[Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5) % DAY.length];
  const [def, setDef] = useState("…");
  useEffect(() => { fetchEntry(word).then(e => setDef(e?.langs[0].pos[0]?.defs[0]?.text || ""), () => setDef("Définition indisponible hors ligne.")); }, [word]);
  return <>
    <div className="day"><span className="soft">Mot du jour</span><h2>{word}</h2><p className="soft">{def}</p><button className="link" onClick={() => go(word)}>Voir la fiche</button></div>
    <h3>Quelques mots à explorer</h3><Words go={go} words={["maison", "sérendipité", "aller", "saudade", "Fernweh", "serendipity", "libertad", "ciao"]} />
  </>;
}

export function Compare({ initial, go }: { initial: string; go: (w: string) => void }) {
  const [words, setWords] = useState([initial, ""]);
  const [result, setResult] = useState<{ q: string; e: Entry | null }[] | string>("");
  const submit = async (ev: FormEvent) => {
    ev.preventDefault(); setResult("Recherche en cours…");
    try { setResult(await Promise.all(words.map(async q => ({ q, e: await fetchEntry(q.trim()) })))); }
    catch { setResult("Comparaison impossible. Vérifiez votre connexion et relancez."); }
  };
  return <>
    <h3>Comparer deux mots</h3>
    <form className="row" onSubmit={submit}>{words.map((v, i) => <input key={i} className="field" required aria-label={i ? "Second mot" : "Premier mot"} placeholder={i ? "Second mot" : "Premier mot"} value={v} onChange={e => setWords(words.map((x, k) => k === i ? e.target.value : x))} />)}<button className="go">Comparer</button></form>
    <div className="duo">{typeof result === "string" ? <p className="soft">{result}</p> : result.map(({ q, e }, i) => <section key={i}>{e ? <>
      <h2>{e.w}</h2><p className="soft">{e.langs[0].name} {e.langs[0].ipa}</p>
      {e.langs[0].pos.map((p, j) => <div key={j}><h3>{p.title}</h3><ol>{p.defs.slice(0, 4).map((d, k) => <li key={k}>{d.text}</li>)}</ol></div>)}
      <button onClick={() => go(e.w)}>Voir la fiche</button></> : <p className="soft">Aucune entrée pour « {q} ».</p>}</section>)}</div>
  </>;
}
