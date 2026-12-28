import { useState } from "react";
import data from "../data/books.json";

export interface Chapter { title: string; summary: string; takeaway: string }
export interface Book { id: number; title: string; author: string; category: string; summary: string; chapters: Chapter[] }
export const BOOKS = data as Book[];

const KEY = "perpustakaan-awan-v1-tema";
export function loadUnlocked(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((n) => BOOKS.some((b) => b.id === n)) : [];
  } catch { return []; }
}
export function saveUnlocked(ids: number[]) {
  try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* abaikan */ }
}
export function drawBooks(unlocked: number[], bonus: boolean): number[] {
  const left = BOOKS.filter((b) => !unlocked.includes(b.id)).map((b) => b.id);
  const n = bonus ? 4 : 3;
  // keep the first few in catalog order so famous titles appear early, then mix
  const head = left.slice(0, 8);
  const out: number[] = [];
  while (out.length < n && head.length) {
    const i = unlocked.length === 0 && out.length === 0 ? 0 : Math.floor(Math.random() * head.length);
    out.push(head.splice(i, 1)[0]);
  }
  return out;
}

const THEMES: Record<string, [string, string, string]> = {
  "Pengembangan Diri": ["#1f7a6a", "#0f3d4a", "#ffd36a"],
  "Dunia & Budaya": ["#2a6fb8", "#16305e", "#ffe08a"],
  "Pikiran & Perilaku": ["#7a4ac8", "#2e1a5e", "#9ff6ff"],
  "Kekayaan & Keuangan": ["#b07a1a", "#5a3410", "#fff0b0"],
  "Komunikasi": ["#c8507a", "#5a1a3e", "#ffe0a0"],
  "Performa Tinggi": ["#d0602a", "#5e2414", "#ffe27a"],
  "Biografi & Memoar": ["#3a8aa0", "#163e52", "#ffe9b0"],
  "Cerita Bermakna": ["#4a5ad0", "#1e2260", "#ffd36a"],
  "Kebijaksanaan": ["#2a9a8a", "#123e48", "#fff2c0"],
  "Bisnis & Kepemimpinan": ["#a04a8a", "#3e1a48", "#ffd88a"],
  "Kesehatan": ["#4aa05a", "#1a4a30", "#fff0b0"],
};

function Sigil({ n, c }: { n: number; c: string }) {
  const k = n % 6;
  return (
    <svg viewBox="0 0 60 60" className="sigil" aria-hidden>
      <circle cx="30" cy="30" r="26" fill="none" stroke={c} strokeWidth="1.5" opacity="0.8" />
      <circle cx="30" cy="30" r="21" fill="none" stroke={c} strokeWidth="0.8" strokeDasharray="2 3" />
      {k === 0 && <path d="M30 12 L35 25 L48 30 L35 35 L30 48 L25 35 L12 30 L25 25Z" fill={c} />}
      {k === 1 && <path d="M36 14a17 17 0 1 0 10 28A14 14 0 0 1 36 14Z" fill={c} />}
      {k === 2 && <g fill="none" stroke={c} strokeWidth="2.5"><path d="M30 13 L45 40 L15 40Z" /><circle cx="30" cy="31" r="5" fill={c} /></g>}
      {k === 3 && <g fill={c}><circle cx="30" cy="30" r="8" />{Array.from({ length: 8 }, (_, i) => <rect key={i} x="29" y="12" width="2" height="7" transform={"rotate(" + i * 45 + " 30 30)"} />)}</g>}
      {k === 4 && <path d="M30 12 C42 22 42 38 30 48 C18 38 18 22 30 12Z" fill="none" stroke={c} strokeWidth="2.5" />}
      {k === 5 && <path d="M30 14 L42 30 L30 46 L18 30Z" fill={c} />}
    </svg>
  );
}

export function Cover({ book, locked, small }: { book: Book; locked?: boolean; small?: boolean }) {
  const [a, b, c] = THEMES[book.category] ?? ["#4a5ad0", "#1e2260", "#ffd36a"];
  const [failed, setFailed] = useState(false);
  if (locked) {
    return (
      <div className="cover locked">
        <svg viewBox="0 0 24 24" className="lock" aria-hidden><rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor" /><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        <span>???</span>
      </div>
    );
  }
  if (!failed) {
    return (
      <div className={"cover photo" + (small ? " small" : "")} style={{ ["--acc" as string]: c }}>
        <img className="cover-img" src={"./covers/" + book.id + ".jpg"} alt={"Sampul " + book.title} loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} />
      </div>
    );
  }
  return (
    <div className={"cover" + (small ? " small" : "")} style={{ background: "linear-gradient(150deg," + a + "," + b + ")", ["--acc" as string]: c }}>
      <div className="cover-frame">
        <Sigil n={book.id} c={c} />
        <div className="cover-title">{book.title}</div>
        {!small && <div className="cover-author">{book.author}</div>}
      </div>
    </div>
  );
}
