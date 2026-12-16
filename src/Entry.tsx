import { useEffect, useState } from "react";
import { CODES, conjugation, translate, type Entry as E, type Table } from "./wiktionary";

function Conjugation({ word, link }: { word: string; link?: string }) {
  const [data, setData] = useState<Table[] | string>("Chargement…");
  useEffect(() => { let on = true; conjugation(word, link).then(d => on && setData(d), e => on && setData(`Conjugaison indisponible (${e.message}).`)); return () => { on = false; }; }, [word, link]);
  return <><h3>Conjugaison</h3><div className="scroll">{typeof data === "string" ? <p className="soft">{data}</p> : data.map((p, i) => p.rows
    ? <table key={i}><tbody>{p.rows.map((r, j) => <tr key={j}>{r.map((c, k) => { const C = c.th ? "th" : "td"; return <C key={k} colSpan={c.span}>{c.text}</C>; })}</tr>)}</tbody></table>
    : <h4 key={i}>{p.title}</h4>)}</div></>;
}

function Translator({ word, from }: { word: string; from: string }) {
  const options = Object.entries(CODES).filter(([, c]) => c !== from);
  const [to, setTo] = useState(options[0][1]);
  const [result, setResult] = useState("");
  const run = () => { setResult("…"); translate(word, from, to).then(setResult, () => setResult("Traduction indisponible (quota ou réseau).")); };
  return <><h3>Traduction automatique</h3><div className="row">
    <select aria-label="Traduire vers" value={to} onChange={e => { setTo(e.target.value); setResult(""); }}>{options.map(([n, c]) => <option key={c} value={c}>{n}</option>)}</select>
    <button onClick={run}>Traduire</button><strong dir="auto">{result}</strong></div></>;
}

type Props = { entry: E; index: number; setIndex: (i: number) => void; fav: boolean; toggleFav: () => void };
export default function Entry({ entry: { w, langs }, index, setIndex, fav, toggleFav }: Props) {
  const l = langs[index], code = CODES[l.name];
  const listen = () => {
    const tts = () => { const u = new SpeechSynthesisUtterance(w); u.lang = code || "fr"; speechSynthesis.cancel(); speechSynthesis.speak(u); };
    l.audio ? new Audio(l.audio.replace(/^\/\//, "https://")).play().catch(tts) : tts();
  };
  return <>
    <div className="row">{langs.map((x, i) => <button key={x.name} className="tab" aria-pressed={i === index} onClick={() => setIndex(i)}>{x.name}</button>)}</div>
    <h2 dir="auto">{w}</h2>
    <div className="row"><span className="soft">{l.ipa}</span><button id="hear" onClick={listen}>Écouter</button><button id="star" onClick={toggleFav}>{fav ? "★ En favori" : "☆ Favori"}</button></div>
    {l.pos.map((p, i) => <section key={i}><h3>{p.title}</h3><ol>{p.defs.map((d, j) => <li key={j}>{d.text}{d.ex.length > 0 && <ul>{d.ex.map((x, k) => <li key={k}>{x}</li>)}</ul>}</li>)}</ol></section>)}
    {l.name === "Français" && l.pos.some(p => p.title.startsWith("Verbe")) && <Conjugation key={w} word={w} link={l.conj} />}
    {l.ety.length > 0 && <><h3>Étymologie</h3><p>{l.ety.join(" ")}</p></>}
    {Object.entries(l.more).map(([t, items]) => <details key={w + t}><summary>{t} ({items.length})</summary><ul className="cols">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></details>)}
    {code && <Translator key={w + code} word={w} from={code} />}
  </>;
}
