import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/lora/600.css';
import './style.css';
import DATA from './data.json';
import { LEVELS, checkTyped, choices, makeCloze, options, phrases, remember, roundOrder, vocab } from './logic.js';

// kept in this browser only; storage may be blocked, then the app just forgets
const KEY = 'giaoly-cau-hay-sai';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

const allWords = vocab(DATA.prayers.flatMap((p) => p.lines));
function Top({ onExit, note, share }) {
  return (
    <div className="top">
      <button className="back" onClick={onExit}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Quay về
      </button>
      <span>{note}</span>
      <div className="track" aria-hidden="true"><b style={{ transform: `scaleX(${share})` }} /></div>
    </div>
  );
}

function Segments({ label, options, value, onChange }) {
  const at = options.findIndex(([k]) => k === value);
  return (
    <div className="levels" role="group" aria-label={label}>
      <b style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${at * 100}%)` }} />
      {options.map(([k, text]) => <button key={k} aria-pressed={value === k} onClick={() => onChange(k)}>{text}</button>)}
    </div>
  );
}

function Home({ tab, setTab, picked, setPicked, level, setLevel, mode, setMode, weak, forget, startQuiz, startCloze, startListen }) {
  const weakCount = DATA.questions.filter((q) => weak[q.n]).length;
  const count = DATA.questions.filter((q) => picked.has(q.lesson)).length;
  const all = picked.size === DATA.lessons.length;
  const flip = (n) => { const next = new Set(picked); next.delete(n) || next.add(n); setPicked(next); };
  return (
    <>
      <div className="scroll" key={tab}>
        <div className="in">
          <div className="between head">
            <h1>{tab === 'quiz' ? 'Học thuộc giáo lý' : 'Học thuộc kinh'}</h1>
            {/* both labels are here, style.css shows the one for the current theme */}
            <button className="theme" onClick={() => window.flipTheme()}>
              <span className="to-dark"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>Nền tối</span>
              <span className="to-light"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>Nền sáng</span>
            </button>
          </div>
          {tab === 'quiz' ? (
            <>
              {weakCount > 0 && (
                <div className="list">
                  <button className="item" onClick={() => startQuiz(true)}>
                    <span><strong>Ôn {weakCount} câu hay sai</strong><small>Đúng ngay trong 2 lượt thì câu đó được bỏ ra</small></span>
                  </button>
                  <button className="item quiet" onClick={forget}>Xóa danh sách câu sai</button>
                </div>
              )}
              <div className="between">
                <p>Đã chọn {picked.size} bài, {count} câu</p>
                <button className="ghost" onClick={() => setPicked(new Set(all ? [] : DATA.lessons.map((l) => l.n)))}>{all ? 'Bỏ chọn' : 'Chọn tất cả'}</button>
              </div>
              <div className="list">
                {DATA.lessons.map((l) => (
                  <button key={l.n} className="item check" aria-pressed={picked.has(l.n)} onClick={() => flip(l.n)}>
                    <span><small>Bài {l.n}</small>{l.title}</span>
                    <i aria-hidden="true" />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <Segments label="Mức ẩn chữ" options={Object.keys(LEVELS).map((k) => [k, `${k} ${LEVELS[k] * 100}%`])} value={level} onChange={setLevel} />
              <Segments label="Cách điền" options={[['pick', 'Chọn chữ'], ['type', 'Tự gõ']]} value={mode} onChange={setMode} />
              {/* shortcut: one prayer until the phone's voice is approved, then offer it for all */}
              <div className="list">
                <button className="item" onClick={() => startListen(DATA.prayers.find((p) => p.title === 'Kinh Lạy Cha'))}>
                  <span><strong>Nghe đọc Kinh Lạy Cha</strong><small>Bản thử, đọc từng câu</small></span>
                </button>
              </div>
              <div className="list">
                {DATA.prayers.map((p) => (
                  <button key={p.title} className="item" onClick={() => startCloze(p)}>
                    <span>{p.title}</span>
                    <small>{vocab(p.lines).length} chữ</small>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      {tab === 'quiz' && (
        <div className="dock">
          <button className="primary" disabled={!count} onClick={() => startQuiz(false)}>{count ? `Bắt đầu ${count} câu` : 'Chọn ít nhất một bài'}</button>
        </div>
      )}
      <nav>
        {[['quiz', 'Giáo lý'], ['kinh', 'Kinh']].map(([id, label]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
    </>
  );
}

function Quiz({ lessons, review, weak, mark, onExit, again }) {
  const [queue, setQueue] = useState(() => roundOrder(DATA.questions.filter((q) => (review ? weak[q.n] : lessons.has(q.lesson))), weak));
  const [total] = useState(queue.length);
  const [turn, setTurn] = useState(0);
  const [done, setDone] = useState(0);
  const [pick, setPick] = useState(null);
  const missed = useRef(new Set());
  const q = queue[0];
  const opts = useMemo(() => q && options(q), [q, turn]);

  useEffect(() => { document.querySelector('.answer.right')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [pick]);

  const choose = (i) => {
    if (pick !== null) return;
    const ok = opts[i].correct;
    setPick(i);
    if (!missed.current.has(q.n)) mark(q.n, ok);
    if (ok) setDone(done + 1); else missed.current.add(q.n);
  };
  const next = () => {
    setQueue(opts[pick].correct ? queue.slice(1) : [...queue.slice(1), q]);
    setPick(null);
    setTurn(turn + 1);
  };

  if (!q) return <Done title="Xong lượt này" line={`Đúng ngay lần đầu ${total - missed.current.size}/${total} câu.`} again={again} onExit={onExit} />;
  return (
    <>
      <Top onExit={onExit} note={`Đã đúng ${done}/${total}`} share={done / total} />
      <div className="scroll" key={turn}>
        <div className="in">
          <p>Bài {q.lesson}</p>
          <h2>{q.text}</h2>
          {opts.map((o, i) => (
            <button key={i} className={`item answer ${pick === null ? '' : o.correct ? 'right' : i === pick ? 'wrong' : 'dim'}`} disabled={pick !== null} onClick={() => choose(i)}>
              <i>{'ABCD'[i]}</i>
              <span>{o.text}</span>
            </button>
          ))}
        </div>
      </div>
      {/* always there, so an answer never resizes the page */}
      <div className="dock">
        <p role="status">{pick === null ? 'Chọn một đáp án' : opts[pick].correct ? 'Đúng rồi.' : 'Chưa đúng. Câu này sẽ được hỏi lại.'}</p>
        <button className="primary" disabled={pick === null} onClick={next}>Câu tiếp</button>
      </div>
    </>
  );
}

// iOS Safari lays the keyboard over the page and slides the page up: pin the app to the part still visible.
function useKeyboardFit(on, after) {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!on || !vv) return;
    const root = document.documentElement;
    const fit = (e) => {
      if (vv.scale > 1.01) return; // pinch zoom, not a keyboard
      root.classList.toggle('keyboard', root.clientHeight - vv.height > 120);
      root.style.setProperty('--seen', `${vv.height}px`);
      root.style.setProperty('--shift', `${vv.offsetTop}px`);
      if (e.type === 'resize') after();
    };
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    return () => {
      vv.removeEventListener('resize', fit);
      vv.removeEventListener('scroll', fit);
      root.classList.remove('keyboard');
      root.style.removeProperty('--seen');
      root.style.removeProperty('--shift');
    };
  }, [on]);
}

function TypeBox({ n, word, onRight, onMiss, onReveal }) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const box = useRef(null);
  const hold = (e) => e.preventDefault(); // a tap on a button must not close the keyboard
  const next = (done) => { setText(''); setNote(''); done(); box.current.focus(); };

  const check = (typed) => {
    if (!typed.trim()) return setText('');
    const result = checkTyped(typed, word);
    if (result === 'right') return next(onRight);
    setText(typed.trim());
    box.current.focus();
    if (result === 'marks') return setNote('Gần đúng, xem lại dấu.');
    setNote('Chưa đúng, gõ lại.');
    onMiss();
    requestAnimationFrame(() => box.current?.select());
  };

  return (
    <form className="type full" onSubmit={(e) => { e.preventDefault(); check(text); }}>
      <div className="between">
        <p role="status">{note || `Gõ chữ cho chỗ ${n}`}</p>
        <button type="button" className="ghost" onMouseDown={hold} onClick={() => next(onReveal)}>Xem chữ này</button>
      </div>
      <div className="between">
        <input ref={box} autoFocus value={text} aria-label={`Chữ cho chỗ ${n}`} aria-invalid={!!note} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="next"
          onChange={(e) => (/\s$/.test(e.target.value) ? check(e.target.value) : setText(e.target.value))} />
        <button className="primary" onMouseDown={hold}>Kiểm tra</button>
      </div>
    </form>
  );
}

function Cloze({ prayer, level, typing, onExit, again }) {
  const model = useMemo(() => makeCloze(prayer.lines, LEVELS[level]), []);
  const blanks = useMemo(() => model.flatMap((l) => l.parts).filter((p) => p.blank), [model]);
  const [at, setAt] = useState(0);
  const [errors, setErrors] = useState(0);
  const [wrong, setWrong] = useState([]);
  const current = useRef(null);
  const near = useMemo(() => vocab(prayer.lines), []);
  const opts = useMemo(() => (blanks[at] ? choices(blanks[at].word, near, allWords) : []), [at]);
  // braces: newer Chrome returns a promise here, which React would call as a cleanup
  useEffect(() => { current.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [at]);

  const advance = () => {
    setAt(at + 1);
    setWrong([]);
  };
  const choose = (w) => {
    if (wrong.includes(w)) return;
    if (w === blanks[at].word) return advance();
    setErrors(errors + 1);
    setWrong([...wrong, w]);
  };
  const end = at >= blanks.length;
  useKeyboardFit(typing, () => current.current?.scrollIntoView({ block: 'center' }));

  return (
    <>
      <Top onExit={onExit} note={`${at}/${blanks.length} chỗ, sai ${errors}`} share={at / blanks.length} />
      <div className="scroll in">
        <h2>{prayer.title}</h2>
        <div className="prayer">
          {model.map((line, i) => (
            <p key={i} className={line.sub ? 'sub' : ''}>
              {line.parts.map((part, j) => {
                if (typeof part === 'string') return part;
                if (!part.blank) return part.word;
                if (part.at < at) return <em key={j}>{part.word}</em>;
                return <span key={j} ref={part.at === at ? current : null} className={part.at === at ? 'blank now' : 'blank'}>{part.at + 1}</span>;
              })}
            </p>
          ))}
        </div>
      </div>
      <div className="dock grid">
        {(end || !typing) && <p role="status">{end ? (errors ? `Xong, sai ${errors} lần.` : 'Thuộc rồi, không sai lần nào.') : wrong.length ? 'Chưa đúng, chọn lại.' : `Chọn chữ cho chỗ ${at + 1}`}</p>}
        {end ? (
          <>
            <button className="primary full" onClick={again}>Làm lại, ẩn chỗ khác</button>
            <button className="ghost full" onClick={onExit}>Về trang chính</button>
          </>
        ) : typing ? (
          <TypeBox n={at + 1} word={blanks[at].word} onRight={advance} onMiss={() => setErrors(errors + 1)} onReveal={() => { setErrors(errors + 1); advance(); }} />
        ) : opts.map((w, i) => (
          <button key={`${at}-${w}`} className={wrong.includes(w) ? 'word wrong' : 'word'} onClick={() => choose(w)}>
            {w}
          </button>
        ))}
      </div>
    </>
  );
}

const RATES = [[0.65, 'Chậm'], [0.85, 'Vừa']];
const synth = window.speechSynthesis;

function Listen({ prayer, onExit }) {
  const parts = useMemo(() => phrases(prayer.lines), []);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(RATES[0][0]);
  const [note, setNote] = useState('');
  const turn = useRef(0); // a stopped phrase still reports its end; only the latest turn counts
  const speech = useRef(null); // Safari drops the events of a phrase nobody holds
  const current = useRef(null);

  const stop = () => { turn.current += 1; synth?.cancel(); setPlaying(false); };
  const play = (i, speed = rate) => {
    const mine = ++turn.current;
    const voices = synth?.getVoices() || [];
    const voice = voices.find((v) => /^vi\b/i.test(v.lang.replace('_', '-')));
    if (!synth || (voices.length && !voice)) { setPlaying(false); return setNote('Máy này chưa có giọng đọc tiếng Việt.'); }
    if (synth.speaking || synth.pending) synth.cancel();
    const u = speech.current = new SpeechSynthesisUtterance(parts[i].text);
    u.lang = 'vi-VN';
    if (voice) u.voice = voice;
    u.rate = speed;
    u.onend = () => setTimeout(() => {
      if (mine !== turn.current) return;
      if (i + 1 < parts.length) play(i + 1, speed);
      else { setPlaying(false); setAt(0); }
    }, parts[i].rest);
    u.onerror = () => { if (mine === turn.current) { setPlaying(false); setNote('Không đọc được, bấm Nghe để thử lại.'); } };
    setNote('');
    setAt(i);
    setPlaying(true);
    synth.speak(u);
  };
  useEffect(() => stop, []);
  useEffect(() => { current.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [at]);

  return (
    <>
      <Top onExit={onExit} note={`Câu ${at + 1}/${parts.length}`} share={(at + 1) / parts.length} />
      <div className="scroll in">
        <h2>{prayer.title}</h2>
        {parts.map((p, i) => (
          <button key={i} ref={i === at ? current : null} className="phrase" aria-current={i === at ? 'true' : undefined} onClick={() => play(i)}>{p.text}</button>
        ))}
      </div>
      <div className="dock grid">
        {note && <p role="status">{note}</p>}
        <div className="full"><Segments label="Tốc độ đọc" options={RATES} value={rate} onChange={(r) => { setRate(r); if (playing) play(at, r); }} /></div>
        <button className="plain" disabled={at === 0} onClick={() => play(at - 1)}>Câu trước</button>
        <button className="plain" disabled={at === parts.length - 1} onClick={() => play(at + 1)}>Câu sau</button>
        <button className="primary full" onClick={() => (playing ? stop() : play(at))}>{playing ? 'Dừng' : 'Nghe'}</button>
      </div>
    </>
  );
}

function Done({ title, line, again, onExit }) {
  return (
    <>
      <div className="scroll center in">
        <h1>{title}</h1>
        <p>{line}</p>
      </div>
      <div className="dock">
        <button className="primary" onClick={again}>Làm lại</button>
        <button className="ghost" onClick={onExit}>Về trang chính</button>
      </div>
    </>
  );
}

function App() {
  const [tab, setTab] = useState('quiz');
  const [picked, setPicked] = useState(() => new Set(DATA.lessons.map((l) => l.n)));
  const [level, setLevel] = useState('Vừa');
  const [mode, setMode] = useState('pick');
  const [weak, setWeak] = useState(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(weak)); } catch { /* storage blocked */ } }, [weak]);
  const [view, setView] = useState({ name: 'home', round: 0 });

  const go = (name, prayer, review) => setView((v) => ({ name, prayer, review, round: v.round + 1 }));
  const home = () => go('home');

  // keys 1-4 pick an answer on a computer
  useEffect(() => {
    const key = (e) => { if (/^[1-4]$/.test(e.key)) document.querySelectorAll('.answer, .word')[e.key - 1]?.click(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);

  return (
      <div className={`app ${view.name}`}>
        <main key={view.round}>
          {view.name === 'home' && <Home {...{ tab, setTab, picked, setPicked, level, setLevel, mode, setMode }} weak={weak} forget={() => setWeak({})} startQuiz={(review) => go('quiz', null, review)} startCloze={(p) => go('cloze', p)} startListen={(p) => go('listen', p)} />}
          {view.name === 'listen' && <Listen prayer={view.prayer} onExit={home} />}
          {view.name === 'quiz' && <Quiz lessons={picked} review={view.review} weak={weak} mark={(n, ok) => setWeak((w) => remember(w, n, ok))} onExit={home}
            again={() => (view.review && !Object.keys(weak).length ? home() : go('quiz', null, view.review))} />}
          {view.name === 'cloze' && <Cloze prayer={view.prayer} level={level} typing={mode === 'type'} onExit={home} again={() => go('cloze', view.prayer)} />}
        </main>
      </div>
  );
}

// GitHub Pages lets a phone keep the old page for a while; a new ?v= address skips that copy.
// Offline, from a file, or with no version.txt, this does nothing.
fetch(`version.txt?${Date.now()}`, { cache: 'no-store' })
  .then((r) => (r.ok ? r.text() : ''))
  .then((text) => {
    const v = text.trim();
    if (/^\d+$/.test(v) && v !== __BUILD__ && !location.search.includes(v)) location.replace(`?v=${v}`);
  })
  .catch(() => {});

createRoot(document.getElementById('root')).render(<App />);
