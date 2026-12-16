import { useCallback, useEffect, useRef, useState } from "react";
import { fetchEntry, related, suggest, type Entry as E } from "./wiktionary";
import Entry from "./Entry";
import { Compare, Home } from "./Pages";
import { Words, useStored } from "./ui";

type View = { type: "home" } | { type: "compare" } | { type: "note"; text: string; words?: string[] } | { type: "entry"; entry: E };

export default function App() {
  const [view, setView] = useState<View>({ type: "home" });
  const [index, setIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [hints, setHints] = useState<string[]>([]);
  const [near, setNear] = useState<string[]>([]);
  const [favs, setFavs] = useStored("fav");
  const [hist, setHist] = useStored("hist");
  const run = useRef(0), input = useRef<HTMLInputElement>(null);
  const setHash = (w: string) => history.replaceState(null, "", location.pathname + location.search + (w ? "#" + encodeURIComponent(w) : ""));

  const home = useCallback(() => { run.current++; setQuery(""); setHash(""); setView({ type: "home" }); }, []);
  const compare = useCallback(() => { run.current++; setView({ type: "compare" }); }, []);
  const search = useCallback(async (raw: string) => {
    const q = raw.trim(); if (!q) return;
    const id = ++run.current; setQuery(q); setNear([]); setView({ type: "note", text: "Recherche en cours…" });
    try {
      const entry = await fetchEntry(q);
      if (id !== run.current) return;
      if (entry) { setIndex(0); setHash(entry.w); setView({ type: "entry", entry }); setHist(h => [entry.w, ...h.filter(x => x !== entry.w)].slice(0, 12)); return; }
      const words = await suggest(q);
      if (id === run.current) setView({ type: "note", text: `Aucune entrée pour « ${q} ». Essayez une proposition :`, words });
    } catch { if (id === run.current) setView({ type: "note", text: "Impossible de joindre le Wiktionnaire. Vérifiez votre connexion." }); }
  }, [setHist]);

  useEffect(() => { try { const w = decodeURIComponent(location.hash.slice(1)); if (w) search(w); } catch { /* adresse invalide */ } }, [search]);
  useEffect(() => {
    let on = true; setNear([]);
    if (view.type === "entry") related(view.entry.w, view.entry.langs[index]).then(w => on && setNear(w));
    return () => { on = false; };
  }, [view, index]);
  useEffect(() => {
    let on = true;
    const t = setTimeout(() => { if (query.trim().length > 1) suggest(query).then(w => on && setHints(w), () => {}); }, 250);
    return () => { on = false; clearTimeout(t); };
  }, [query]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest("input,select,textarea")) return;
      const k = e.key.toLowerCase();
      if (k === "/") { e.preventDefault(); input.current?.select(); }
      else if (k === "c") { e.preventDefault(); compare(); }
      else if (k === "h") home();
      else if (k === "e") document.getElementById("hear")?.click();
      else if (k === "f") document.getElementById("star")?.click();
      else if ((k === "arrowleft" || k === "arrowright") && view.type === "entry") {
        const n = view.entry.langs.length; setIndex(i => (i + (k === "arrowright" ? 1 : n - 1)) % n);
      }
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [view, home, compare]);

  return <div className="wrap">
    <header><button id="home" onClick={home}>⌂ Accueil</button><h1>Dictionnaire</h1>
      <form className="glass" onSubmit={e => { e.preventDefault(); search(query); }}>
        <input ref={input} list="sug" aria-label="Mot à chercher" placeholder="Chercher un mot" autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} />
        <datalist id="sug">{hints.map(h => <option key={h} value={h} />)}</datalist><button className="go">Chercher</button>
      </form></header>
    <div className="layout">
      <main id="out" className="glass" aria-live="polite">
        {view.type === "home" && <Home go={search} />}
        {view.type === "compare" && <Compare initial={query} go={search} />}
        {view.type === "note" && <><p className="soft">{view.text}</p><Words words={view.words || []} go={search} /></>}
        {view.type === "entry" && <Entry entry={view.entry} index={index} setIndex={setIndex} fav={favs.includes(view.entry.w)}
          toggleFav={() => { const w = view.entry.w; setFavs(f => f.includes(w) ? f.filter(x => x !== w) : [w, ...f]); }} />}
      </main>
      <aside className="glass">
        <h3>Mots proches</h3>{near.length ? <Words words={near} go={search} /> : <p className="soft">Ils apparaîtront avec votre recherche.</p>}
        {favs.length > 0 && <><h3>Favoris</h3><Words words={favs} go={search} /></>}
        <h3>Historique</h3>{hist.length ? <><Words words={hist} go={search} /><p><button onClick={() => { setHist([]); setHash(""); }}>Supprimer l’historique</button></p></> : <p className="soft">Aucune recherche récente.</p>}
        <button className="link" onClick={compare}>Comparer deux mots</button>
      </aside>
    </div>
    <footer className="soft">Définitions : <a href="https://fr.wiktionary.org">Wiktionnaire</a> (CC BY-SA). Traduction : MyMemory. Mots proches en anglais : Datamuse.
      <details><summary>Raccourcis clavier</summary>/ chercher, ← → langue, E écouter, F favori, C comparer, H accueil</details></footer>
  </div>;
}
