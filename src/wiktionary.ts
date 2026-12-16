export type Lang = { name: string; pos: { title: string; defs: { text: string; ex: string[] }[] }[]; more: Record<string, string[]>; rel: string[]; ety: string[]; ipa: string; audio: string; conj?: string };
export type Entry = { w: string; langs: Lang[] };
export type Table = { title?: string; rows?: { text: string; th: boolean; span: number }[][] };
export const CODES: Record<string, string> = {"Français":"fr","Anglais":"en","Espagnol":"es","Allemand":"de","Italien":"it","Portugais":"pt","Néerlandais":"nl","Arabe":"ar","Chinois":"zh","Japonais":"ja","Coréen":"ko","Russe":"ru"};

async function api(p: Record<string, string>) {
  const r = await fetch("https://fr.wiktionary.org/w/api.php?format=json&formatversion=2&origin=*&" + new URLSearchParams(p));
  if (!r.ok) throw new Error("erreur " + r.status);
  return r.json();
}
const clean = (n: Element) => { const c = n.cloneNode(true) as Element; c.querySelectorAll("ul,ol,dl,sup,style,audio").forEach(x => x.remove()); return c.textContent!.replace(/\s+/g, " ").trim(); };

function parse(html: string): Lang[] {
  const doc=new DOMParser().parseFromString(html,"text/html"),langs: Lang[]=[];
  let L: any, title="", level="", sec: any;
  doc.querySelectorAll("h2,h3,h4,h5,p,ol,ul,dl").forEach((n: any)=>{
    if(n.closest("li,dd"))return;
    if(n.tagName==="H2"){L={name:n.textContent.trim(),pos:[],more:{},rel:[],ety:[],ipa:"",audio:""};langs.push(L);title="";return}
    if(!L)return;
    if(/^H/.test(n.tagName)){title=n.textContent.replace(/\[.*?\]|\s\d+$/g,"").trim();level=n.tagName;sec=null;return}
    L.ipa||=n.querySelector(".API")?.textContent||"";
    L.audio||=n.querySelector("audio source")?.getAttribute("src")||"";
    if(level!=="H3"&&/^(Synonymes|Dérivés|Apparentés|Vocabulaire)/.test(title))n.querySelectorAll('li a[href^="/wiki/"]').forEach((a: any)=>{const t=a.textContent.trim();if(t.length>1&&!a.getAttribute("href").includes(":")&&!a.closest("sup,i"))L.rel.push(t)});
    if(/^Étymologie/.test(title)){const t=n.textContent.trim();if(t)L.ety.push(t)}
    else if(level==="H3"&&n.tagName==="OL"&&!/Prononciation|Références|Voir|Anagrammes/.test(title)){
      if(!sec){sec={title,defs:[]};L.pos.push(sec)}
      [...n.children].forEach((li: any)=>sec.defs.push({text:clean(li),ex:[...li.querySelectorAll(":scope>ul>li")].slice(0,2).map(clean)}));
    }else if(level!=="H3"&&/^(Synonymes|Antonymes|Traductions|Dérivés|Proverbes)/.test(title)&&n.tagName==="UL"){
      (L.more[title]||=[]).push(...[...n.children].map(clean).filter(Boolean));
    }
  });
  const c=doc.querySelector('a[href^="/wiki/Conjugaison:fran"],a[href^="/wiki/Annexe:Conjugaison_en_fran"]');
  const fr: any=langs.find(l=>l.name==="Français");
  if(fr&&c)fr.conj=decodeURIComponent(c.getAttribute("href")!.slice(6).split("#")[0]);
  return langs.filter(l=>l.pos.length).sort((a,b)=>Number(b.name==="Français")-Number(a.name==="Français"));
}

export async function fetchEntry(q: string): Promise<Entry | null> {
  for (const w of new Set([q, q.toLowerCase(), q[0].toUpperCase() + q.slice(1).toLowerCase()])) {
    const j = await api({ action: "parse", page: w, prop: "text", redirects: "1" });
    const langs = j.parse ? parse(j.parse.text) : [];
    if (langs.length) return { w, langs };
  }
  return null;
}
export const suggest = async (search: string): Promise<string[]> => (await api({ action: "opensearch", search, limit: "8", namespace: "0" }))[1];

export async function related(word: string, l: Lang): Promise<string[]> {
  let words = l.rel;
  try {
    if (l.name === "Anglais") {
      const a = await (await fetch("https://api.datamuse.com/words?max=12&ml=" + encodeURIComponent(word))).json();
      words = [...words, ...a.map((x: { word: string }) => x.word)];
    } else if (words.length < 4) words = [...words, ...(await suggest(word))];
  } catch { /* les synonymes suffisent */ }
  return [...new Set(words)].filter(w => w.toLowerCase() !== word.toLowerCase()).slice(0, 16);
}

export async function translate(q: string, from: string, to: string): Promise<string> {
  const j = await (await fetch("https://api.mymemory.translated.net/get?" + new URLSearchParams({ q, langpair: from + "|" + to }))).json();
  if (+j.responseStatus !== 200) throw new Error("quota");
  return j.responseData.translatedText;
}

export async function conjugation(word: string, link?: string): Promise<Table[]> {
  const pages = new Set(["Conjugaison:français/" + word, link, "Annexe:Conjugaison en français/" + word].filter(Boolean) as string[]);
  for (const page of pages) {
    const j = await api({ action: "parse", page, prop: "text", redirects: "1" });
    if (!j.parse) continue;
    const doc = new DOMParser().parseFromString(j.parse.text, "text/html");
    doc.querySelectorAll("style,script,sup,.API").forEach(x => x.remove());
    const parts: Table[] = [];
    doc.querySelectorAll("h2,h3,h4,table").forEach(n => {
      if (n.tagName !== "TABLE") return parts.push({ title: n.textContent!.replace(/\[.*?\]/g, "").trim() });
      if (n.querySelector("table")) return;
      parts.push({ rows: [...n.querySelectorAll("tr")].map(tr => [...tr.children].map(c => ({ text: c.textContent!.replace(/\\[^\\]*\\/g, "").trim(), th: c.tagName === "TH", span: (c as HTMLTableCellElement).colSpan || 1 }))) });
    });
    if (parts.some(x => x.rows)) return parts;
  }
  throw new Error("page introuvable ou sans tableau");
}
