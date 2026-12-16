import { useEffect, useState } from "react";

export const Words = ({ words, go }: { words: string[]; go: (w: string) => void }) =>
  <div className="row">{words.map(w => <button key={w} onClick={() => go(w)}>{w}</button>)}</div>;

export function useStored(key: string) {
  const [list, setList] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(key)!) || []; } catch { return []; } });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* stockage indisponible */ } }, [key, list]);
  return [list, setList] as const;
}
