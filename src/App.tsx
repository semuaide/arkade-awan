import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Engine } from "./game/engine";
import type { Action, GameId, HudState } from "./game/base";
import { CatGame } from "./game/cat";
import { sound } from "./game/audio";
import { type AdaptResult, loadAdaptive, levelOf, recordRun } from "./game/adaptive";
import { BOOKS, Cover, drawBooks, loadUnlocked, saveUnlocked, type Book } from "./ui/books";

const GAMES: { id: GameId; name: string; desc: string; icon: string; goal: string; hint: string }[] = [
  { id: "bridge", name: "Jembatan Langit", desc: "Lari melintasi jembatan kuno, lompati kristal, dan naiki kapal langit.", icon: "🌉", goal: "Grimoire", hint: "Geser kiri/kanan untuk pindah jalur, atas untuk lompat, bawah untuk berguling" },
  { id: "hopper", name: "Pulau Awan", desc: "Melompat dari pulau ke pulau dan manfaatkan pegas rune.", icon: "☁️", goal: "Relik", hint: "Geser kiri/kanan untuk berbelok, ketuk untuk melompat (bisa dua kali)" },
  { id: "broom", name: "Sapu Bintang", desc: "Terbang dengan sapu ajaib menembus gerbang dan cincin angin.", icon: "✨", goal: "Grimoire", hint: "Geser ke segala arah untuk mengarahkan sapu" },
  { id: "cat", name: "Kucing Langit", desc: "Kejar Ikan Cahaya dan grimoire di taman awan yang empuk.", icon: "🐱", goal: "Grimoire", hint: "Seret jari untuk berlari, ketuk Lompat untuk menerjang" },
];

type Screen = "menu" | "play" | "chest" | "lose";
const ADAPT_KEY = "arkade-awan-adaptive-v1";
interface Float { id: number; text: string; x: number; y: number; color: string }

function Icon({ n }: { n: string }) {
  const p: Record<string, string> = {
    pause: "M7 5h3v14H7zM14 5h3v14h-3z",
    play: "M8 5l11 7-11 7z",
    sound: "M4 9h4l5-4v14l-5-4H4zM16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13",
    mute: "M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6",
    close: "M6 6l12 12M18 6L6 18",
    back: "M15 5l-7 7 7 7",
    left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", up: "M5 15l7-7 7 7", down: "M5 9l7 7 7-7",
    search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4",
    book: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11",
  };
  const fill = n === "pause" || n === "play";
  return <svg viewBox="0 0 24 24" className="ico" aria-hidden><path d={p[n]} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const eng = useRef<Engine | null>(null);
  const [screen, setScreen] = useState<Screen>("menu");
  const [sel, setSel] = useState<GameId>("bridge");
  const [hud, setHud] = useState<HudState | null>(null);
  const [floats, setFloats] = useState<Float[]>([]);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(() => localStorage.getItem("awan-bisu") === "1");
  const [unlocked, setUnlocked] = useState<number[]>(loadUnlocked);
  const [reward, setReward] = useState<number[]>([]);
  const [loseRead, setLoseRead] = useState<Book | null>(null);
  const [lib, setLib] = useState(false);
  const [hit, setHit] = useState(0);
  const [hint, setHint] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [adapt, setAdapt] = useState<AdaptResult | null>(null);
  const [adaptLv, setAdaptLv] = useState(() => levelOf(loadAdaptive(ADAPT_KEY)));
  const [adaptToast, setAdaptToast] = useState<{ t: string; s: string; d: "up" | "down"; k: number } | null>(null);
  const fid = useRef(0);
  const unlockedRef = useRef(unlocked);
  unlockedRef.current = unlocked;

  useEffect(() => {
    const e = new Engine(canvas.current!);
    eng.current = e;
    let acc = 0;
    e.onFrame = (g) => { if (++acc % 4 === 0) setHud(g.hud()); };
    if (location.search.includes("uji")) (window as unknown as { __awan: Engine }).__awan = e;
    return () => e.dispose();
  }, []);

  useEffect(() => { sound.setMuted(muted); localStorage.setItem("awan-bisu", muted ? "1" : "0"); }, [muted]);

  const start = useCallback((id: GameId) => {
    sound.unlock();
    sound.play("click");
    setSel(id);
    setFloats([]);
    setPaused(false);
    setLib(false); setAdapt(null); setAdaptToast(null);
    const g = eng.current!.start(id, {
      onFloat: (text, x, y, color) => {
        const f = { id: ++fid.current, text, x, y, color };
        setFloats((l) => [...l.slice(-5), f]);
        setTimeout(() => setFloats((l) => l.filter((q) => q.id !== f.id)), 900);
      },
      onHit: () => setHit((h) => h + 1),
      onAdapt: (t, s, d) => { const k = Date.now(); setAdaptToast({ t, s, d, k }); setTimeout(() => setAdaptToast((c) => c && c.k === k ? null : c), 2600); },
      onEnd: (won) => {
        const game = eng.current!.game!;
        setHud(game.hud());
        setFinalScore(Math.floor(game.score));
        const progress = Math.min(1, game.books / Math.max(1, game.goal));
        const perf = won ? Math.min(1, 0.35 + Math.max(0, game.lives) / 4 * 0.4 + Math.min(game.combo, 12) / 12 * 0.25) : Math.min(1, progress * 0.65);
        const ar = recordRun(ADAPT_KEY, { win: won, perf, progress: won ? 1 : progress });
        setAdapt(ar); setAdaptLv(ar.level);
        setTimeout(() => {
          if (eng.current!.game !== game) return;
          if (won) {
            const got = drawBooks(unlockedRef.current, game.books >= game.goal);
            const next = [...unlockedRef.current, ...got];
            setUnlocked(next); saveUnlocked(next);
            setReward(got);
            setScreen("chest");
          } else {
            const got = drawBooks(unlockedRef.current, false).slice(0, 1);
            const next = [...unlockedRef.current, ...got];
            setUnlocked(next); saveUnlocked(next);
            setReward(got);
            setScreen("lose");
          }
        }, 700);
      },
    });
    g.applyAdaptive(loadAdaptive(ADAPT_KEY));
    setHud(g.hud());
    setScreen("play");
    setHint(true);
    setTimeout(() => setHint(false), 3500);
  }, []);

  const toMenu = () => {
    eng.current!.stop();
    setPaused(false);
    setScreen("menu");
  };
  const togglePause = (v: boolean) => {
    if (!eng.current?.game) return;
    eng.current.paused = v;
    eng.current.game.held.clear();
    setPaused(v);
  };

  // keyboard
  useEffect(() => {
    const map: Record<string, Action> = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", Space: "up", ShiftLeft: "dash", KeyE: "dash" };
    const down = (e: KeyboardEvent) => {
      const g = eng.current?.game;
      if (!g || screen !== "play") return;
      if (e.code === "Escape" || e.code === "KeyP") { togglePause(!eng.current!.paused); return; }
      let a = map[e.code];
      if (!a) return;
      e.preventDefault();
      if (g instanceof CatGame && e.code === "Space") a = "dash";
      if (e.repeat || eng.current!.paused) return;
      g.press(a);
    };
    const up = (e: KeyboardEvent) => {
      const g = eng.current?.game;
      const a = map[e.code];
      if (g && a) { g.release(a); g.release("dash"); }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [screen]);

  // swipe
  const touch = useRef<{ x: number; y: number; id: number; used: boolean; t: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    touch.current = { x: e.clientX, y: e.clientY, id: e.pointerId, used: false, t: performance.now() };
  };
  const onMove = (e: React.PointerEvent) => {
    const t = touch.current; const g = eng.current?.game;
    if (!t || !g || t.id !== e.pointerId || paused) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (g instanceof CatGame) {
      const l = Math.hypot(dx, dy);
      if (l > 8) { t.used = true; g.steer(dx / Math.max(l, 40), dy / Math.max(l, 40)); }
      return;
    }
    if (t.used || Math.hypot(dx, dy) < 26) return;
    t.used = true;
    const a: Action = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    g.action(a);
  };
  const onUp = (e: React.PointerEvent) => {
    const t = touch.current; const g = eng.current?.game;
    if (!t || t.id !== e.pointerId) return;
    touch.current = null;
    if (!g) return;
    if (g instanceof CatGame) { g.steer(0, 0); if (!t.used && !paused) g.action("dash"); return; }
    if (!t.used && !paused && sel === "hopper") g.action("up");
  };

  const game = GAMES.find((g) => g.id === sel)!;

  return (
    <div className="app" onPointerDown={() => sound.unlock()}>
      <canvas ref={canvas} className="stage" />

      {screen === "menu" && !lib && (
        <div className="menu">
          <header className="brand">
            <div className="gh-badge"><i />SEMUAIDE GITHUB</div>
            <div className="brand-kicker">Petualangan Pulau Langit</div>
            <h1>Arkade Awan</h1>
            <p>Mainkan ronde, buka peti, kumpulkan buku legendaris</p>
            <span className="adapt-chip"><i />Tingkat Adaptif {adaptLv}/10</span>
          </header>
          <div className="dock glass">
            <div className="pills" role="tablist">
              {GAMES.map((g) => (
                <button key={g.id} role="tab" aria-selected={sel === g.id} className={"pill" + (sel === g.id ? " on" : "")} onClick={() => { sound.play("click"); setSel(g.id); }}>
                  <span className="pill-ico">{g.icon}</span>{g.name}
                </button>
              ))}
            </div>
            <p className="desc">{game.desc}</p>
            <button className="cta" onClick={() => start(sel)}>MAIN SEKARANG</button>
            <button className="lib-btn" onClick={() => { sound.play("click"); setLib(true); }}>
              <Icon n="book" /> Perpustakaan Awan <b>{unlocked.length} / {BOOKS.length} Buku</b>
            </button>
          </div>
        </div>
      )}

      {screen === "play" && hud && (
        <div className="hud">
          <div className="swipe" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
          {hit > 0 && <div key={hit} className="hitflash" />}
          <div className="hud-top">
            <div className="hud-card glass">
              <div className="hud-row">
                <span className="hud-goal">📖 {hud.books}/{hud.goal}</span>
                <span className="hud-time">⏳ {hud.timeLeft} dtk</span>
              </div>
              <div className="bar"><i style={{ width: (hud.books / hud.goal) * 100 + "%" }} /></div>
              <div className="hud-row small">
                <span>Skor {hud.score.toLocaleString("id-ID")}</span>
                <span className="hearts">{"♥".repeat(Math.max(0, hud.lives))}<s>{"♥".repeat(Math.max(0, 4 - hud.lives))}</s></span>
              </div>
            </div>
            <div className="hud-btns">
              <button className="round-btn" aria-label={muted ? "Nyalakan suara" : "Matikan suara"} onClick={() => setMuted(!muted)}><Icon n={muted ? "mute" : "sound"} /></button>
              <button className="round-btn" aria-label="Jeda" onClick={() => togglePause(true)}><Icon n="pause" /></button>
            </div>
          </div>
          <div className="powers">
            {hud.combo > 1 && <div className="chip glass" style={{ color: "#ffe27a" }}>Kombo ×{hud.combo}</div>}
            {hud.powers.map((p) => (
              <div key={p.id} className="chip glass" style={{ color: p.color }}>
                {p.name}{p.max > 0 && <i style={{ width: (p.t / p.max) * 100 + "%", background: p.color }} />}
              </div>
            ))}
          </div>
          {floats.map((f) => <div key={f.id} className="float" style={{ left: f.x * 100 + "%", top: f.y * 100 + "%", color: f.color }}>{f.text}</div>)}
          {adaptToast && <div className={"adapt-toast " + adaptToast.d} key={adaptToast.k}><b>{adaptToast.t}</b><span>{adaptToast.s}</span></div>}
          {hint && <div className="hint glass">{game.hint}</div>}
          <Controls id={sel} eng={eng} />
          {paused && (
            <div className="overlay">
              <div className="panel glass">
                <h2>Jeda</h2>
                <p>{game.name}</p>
                <button className="cta" onClick={() => togglePause(false)}>LANJUTKAN</button>
                <button className="ghost" onClick={() => start(sel)}>Ulangi</button>
                <button className="ghost" onClick={toMenu}>Kembali ke Menu</button>
              </div>
            </div>
          )}
        </div>
      )}

      {screen === "lose" && (
        <div className="overlay">
          <div className="panel glass">
            <h2>Hampir Sampai!</h2>
            <p>Kamu mengumpulkan {hud?.books ?? 0} dari {hud?.goal ?? 8} {game.goal.toLowerCase()}.</p>
            <div className="score-big">{finalScore.toLocaleString("id-ID")}</div>
            {adapt && (
              <div className={"adapt-note " + adapt.dir} role="status">
                <b>{adapt.dir === "up" ? "▲ " : adapt.dir === "down" ? "♥ " : "✦ "}{adapt.title}</b>
                <span>{adapt.sub}</span>
                <small>Tingkat Adaptif {adapt.level}/10</small>
              </div>
            )}
            {reward.length > 0 ? (() => {
              const b = BOOKS.find((x) => x.id === reward[0])!;
              return (
                <button className="consolation glass" onClick={() => { sound.play("click"); setLoseRead(b); }} aria-label={"Baca ringkasan " + b.title}>
                  <Cover book={b} small />
                  <span className="consolation-info">
                    <em>HADIAH HIBURAN · 1 BUKU BARU</em>
                    <b>{b.title}</b>
                    <small>{b.author}</small>
                    <i>Ketuk untuk baca ringkasan &amp; kerangka bab →</i>
                  </span>
                </button>
              );
            })() : <p className="consolation-none">Semua buku sudah kamu koleksi. Hebat!</p>}
            <button className="cta" onClick={() => start(sel)}>Main Lagi</button>
            <button className="ghost" onClick={toMenu}>Kembali ke Menu</button>
          </div>
        </div>
      )}

      {screen === "chest" && !lib && (
        <Chest ids={reward} score={finalScore} total={unlocked.length} adapt={adapt}
          onAgain={() => start(sel)} onMenu={toMenu} onLib={() => { eng.current!.stop(); setScreen("menu"); setLib(true); }} />
      )}

      {loseRead && screen === "lose" && <Reader book={loseRead} onClose={() => setLoseRead(null)} />}
      {lib && <Library unlocked={unlocked} onClose={() => setLib(false)} />}
    </div>
  );
}

function Controls({ id, eng }: { id: GameId; eng: React.RefObject<Engine> }) {
  const btn = (a: Action, label: string, cls = "") => (
    <button key={a} className={"ctl " + cls} aria-label={label}
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); eng.current?.game?.press(a); }}
      onPointerUp={() => eng.current?.game?.release(a)}
      onPointerCancel={() => eng.current?.game?.release(a)}
      onLostPointerCapture={() => eng.current?.game?.release(a)}>
      {a === "dash" ? <span>Lompat</span> : <Icon n={a} />}
    </button>
  );
  if (id === "cat") {
    return (
      <div className="controls">
        <div className="dpad">
          {btn("up", "Maju", "u")}{btn("left", "Kiri", "l")}{btn("right", "Kanan", "r")}{btn("down", "Mundur", "d")}
        </div>
        {btn("dash", "Lompat", "big")}
      </div>
    );
  }
  return (
    <div className="controls">
      <div className="ctl-group">{btn("left", "Kiri")}{btn("right", "Kanan")}</div>
      <div className="ctl-group">{btn("down", id === "bridge" ? "Berguling" : "Turun")}{btn("up", id === "broom" ? "Naik" : "Lompat", "gold")}</div>
    </div>
  );
}

function Chest({ ids, score, total, adapt, onAgain, onMenu, onLib }: { ids: number[]; score: number; total: number; adapt?: AdaptResult | null; onAgain: () => void; onMenu: () => void; onLib: () => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => { setOpen(true); sound.play("unlock"); }, 900);
    return () => clearTimeout(t);
  }, []);
  const books = ids.map((i) => BOOKS.find((b) => b.id === i)!);
  return (
    <div className="overlay chest-ov">
      <div className={"chest-wrap" + (open ? " open" : "")}>
        <div className="kicker">Ronde selesai · Skor {score.toLocaleString("id-ID")}</div>
        <h2>Peti Grimoire</h2>
        <div className="chest" onClick={() => setOpen(true)}>
          <div className="rays" />
          <div className="chest-lid"><i /></div>
          <div className="chest-body"><i /></div>
          {open && Array.from({ length: 14 }, (_, i) => <span key={i} className="spark" style={{ ["--a" as string]: i * (360 / 14) + "deg", animationDelay: (i % 4) * 0.08 + "s" }} />)}
        </div>
        {open && (
          <>
            <p className="chest-msg">{books.length ? books.length + " buku baru terbuka!" : "Semua buku sudah terkumpul. Hebat!"}</p>
            {adapt && (
              <div className={"adapt-note " + adapt.dir} role="status">
                <b>{adapt.dir === "up" ? "▲ " : adapt.dir === "down" ? "♥ " : "✦ "}{adapt.title}</b>
                <span>{adapt.sub}</span>
                <small>Tingkat Adaptif {adapt.level}/10</small>
              </div>
            )}
            <div className="rewards">
              {books.map((b, i) => (
                <div key={b.id} className="reward" style={{ animationDelay: 0.15 + i * 0.15 + "s" }}>
                  <Cover book={b} small />
                  <span>{b.title}</span>
                </div>
              ))}
            </div>
            <div className="chest-actions">
              <button className="cta" onClick={onLib}>LIHAT PERPUSTAKAAN ({total}/{BOOKS.length})</button>
              <div className="two">
                <button className="ghost" onClick={onAgain}>Main Lagi</button>
                <button className="ghost" onClick={onMenu}>Menu</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Library({ unlocked, onClose }: { unlocked: number[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Semua");
  const [read, setRead] = useState<Book | null>(null);
  const cats = useMemo(() => ["Semua", ...Array.from(new Set(BOOKS.map((b) => b.category)))], []);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return BOOKS.filter((b) => (cat === "Semua" || b.category === cat) && (!s || (unlocked.includes(b.id) && (b.title + " " + b.author).toLowerCase().includes(s))))
      .sort((a, b) => Number(unlocked.includes(b.id)) - Number(unlocked.includes(a.id)) || a.id - b.id);
  }, [q, cat, unlocked]);
  return (
    <div className="library">
      <div className="lib-head">
        <button className="round-btn" aria-label="Kembali" onClick={onClose}><Icon n="back" /></button>
        <div>
          <h2>Perpustakaan Awan</h2>
          <span>{unlocked.length} / {BOOKS.length} Buku terbuka</span>
        </div>
      </div>
      <div className="lib-progress"><i style={{ width: (unlocked.length / BOOKS.length) * 100 + "%" }} /></div>
      <label className="search"><Icon n="search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul atau penulis…" /></label>
      <div className="cats">
        {cats.map((c) => <button key={c} className={"cat" + (c === cat ? " on" : "")} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      <div className="shelf">
        {list.length === 0 && <p className="empty">Tidak ada buku terbuka yang cocok.</p>}
        {list.map((b) => {
          const has = unlocked.includes(b.id);
          return (
            <button key={b.id} className={"slot" + (has ? "" : " is-locked")} onClick={() => has && (sound.play("click"), setRead(b))} aria-disabled={!has}>
              <Cover book={b} locked={!has} />
              <span className="slot-t">{has ? b.title : "Terkunci"}</span>
              <span className="slot-s">{has ? b.author : "Mainkan 1 ronde lagi untuk membuka"}</span>
            </button>
          );
        })}
      </div>
      {read && <Reader book={read} onClose={() => setRead(null)} />}
    </div>
  );
}

function Reader({ book, onClose }: { book: Book; onClose: () => void }) {
  return (
    <div className="reader-ov" onClick={onClose}>
      <article className="reader" onClick={(e) => e.stopPropagation()}>
        <div className="reader-top">
          <span className="kicker">Kerangka & Ringkasan Bab</span>
          <button className="round-btn" aria-label="Tutup" onClick={onClose}><Icon n="close" /></button>
        </div>
        <div className="reader-hero">
          <Cover book={book} small />
          <div>
            <h3>{book.title}</h3>
            <div className="author">{book.author}</div>
            <span className="tag">{book.category}</span>
          </div>
        </div>
        <p className="lead">{book.summary}</p>
        <ol className="chapters">
          {book.chapters.map((c, i) => (
            <li key={i}>
              <div className="ch-n">{i + 1}</div>
              <div>
                <h4>{c.title}</h4>
                <p>{c.summary}</p>
                <div className="take"><b>Inti:</b> {c.takeaway}</div>
              </div>
            </li>
          ))}
        </ol>
      </article>
    </div>
  );
}
