import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/lora/600.css';
import '@fontsource/great-vibes/400.css';
import './style.css';
import DATA from './data.json';
import { LEVELS, checkTyped, choices, makeCloze, options, remember, roundOrder, vocab } from './logic.js';

// kept in this browser only; storage may be blocked, then the app just forgets
const KEY = 'giaoly-cau-hay-sai';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

const allWords = vocab(DATA.prayers.flatMap((p) => p.lines));
const rise = { hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: 0.2 } } };
const stagger = {};
const press = { whileTap: { scale: 0.97 } };

function Petals() {
  return (
    <div className="petals" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDuration: `${7 + (i % 5)}s`, animationDelay: `${-i * 0.9}s`, scale: String(0.6 + (i % 3) * 0.25) }} />
      ))}
    </div>
  );
}

function Cover({ onOpen }) {
  return (
    <motion.div className="cover" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="art">
        <span className="seal" aria-hidden="true" />
      </div>
      <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>Sách Giáo Lý</motion.h1>
      <motion.p className="sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>Học thuộc 14 bài và các kinh</motion.p>
      <motion.button {...press} className="primary" onClick={onOpen} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>Mở sách</motion.button>
    </motion.div>
  );
}

function Top({ onExit, note }) {
  return (
    <div className="top">
      <button className="back" onClick={onExit}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Quay về
      </button>
      <span>{note}</span>
    </div>
  );
}

function Segments({ id, label, options, value, onChange }) {
  return (
    <motion.div variants={rise} className="levels" role="group" aria-label={label}>
      {options.map(([k, text]) => (
        <button key={k} aria-pressed={value === k} onClick={() => onChange(k)}>
          {value === k && <motion.b layoutId={id} />}
          <span>{text}</span>
        </button>
      ))}
    </motion.div>
  );
}

function Home({ tab, setTab, picked, setPicked, level, setLevel, mode, setMode, weak, forget, startQuiz, startCloze }) {
  const weakCount = DATA.questions.filter((q) => weak[q.n]).length;
  const count = DATA.questions.filter((q) => picked.has(q.lesson)).length;
  const all = picked.size === DATA.lessons.length;
  const flip = (n) => { const next = new Set(picked); next.delete(n) || next.add(n); setPicked(next); };
  return (
    <>
      <div className="scroll" key={tab}>
        <motion.div initial="hidden" animate="shown" variants={stagger}>
          <motion.h1 variants={rise}>{tab === 'quiz' ? 'Học thuộc giáo lý' : 'Học thuộc kinh'}</motion.h1>
          {tab === 'quiz' ? (
            <>
              <motion.div variants={rise} className="between">
                <p>Đã chọn {picked.size} bài, {count} câu</p>
                <button className="ghost" onClick={() => setPicked(new Set(all ? [] : DATA.lessons.map((l) => l.n)))}>{all ? 'Bỏ chọn' : 'Chọn tất cả'}</button>
              </motion.div>
              {weakCount > 0 && (
                <motion.div variants={rise}>
                  <motion.button {...press} className="item review" onClick={() => startQuiz(true)}>
                    <span>Ôn {weakCount} câu hay sai<small>Đúng ngay trong 2 lượt thì câu đó được bỏ ra</small></span>
                  </motion.button>
                  <button className="ghost" onClick={forget}>Xóa danh sách câu sai</button>
                </motion.div>
              )}
              {DATA.lessons.map((l) => (
                <motion.button {...press} variants={rise} key={l.n} className="item check" aria-pressed={picked.has(l.n)} onClick={() => flip(l.n)}>
                  <i aria-hidden="true" />
                  <span><small>Bài {l.n}</small>{l.title}</span>
                </motion.button>
              ))}
            </>
          ) : (
            <>
              <Segments id="level" label="Mức ẩn chữ" options={Object.keys(LEVELS).map((k) => [k, `${k} ${LEVELS[k] * 100}%`])} value={level} onChange={setLevel} />
              <Segments id="mode" label="Cách điền" options={[['pick', 'Chọn chữ'], ['type', 'Tự gõ']]} value={mode} onChange={setMode} />
              {DATA.prayers.map((p) => (
                <motion.button {...press} variants={rise} key={p.title} className="item" onClick={() => startCloze(p)}>
                  <span>{p.title}<small>{vocab(p.lines).length} chữ</small></span>
                </motion.button>
              ))}
            </>
          )}
        </motion.div>
      </div>
      {tab === 'quiz' && (
        <div className="dock">
          <motion.button {...press} className="primary" disabled={!count} onClick={() => startQuiz(false)}>{count ? `Bắt đầu ${count} câu` : 'Chọn ít nhất một bài'}</motion.button>
        </div>
      )}
      <nav>
        {[['quiz', 'Giáo lý'], ['kinh', 'Kinh']].map(([id, label]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            {tab === id && <motion.b layoutId="tab" />}
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

function Quiz({ lessons, review, weak, mark, onExit, again, report }) {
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
    report((done + ok) / total);
  };
  const next = () => {
    setQueue(opts[pick].correct ? queue.slice(1) : [...queue.slice(1), q]);
    setPick(null);
    setTurn(turn + 1);
  };

  if (!q) return <Done title="Xong lượt này" line={`Đúng ngay lần đầu ${total - missed.current.size}/${total} câu.`} again={again} onExit={onExit} />;
  return (
    <>
      <Top onExit={onExit} note={`Đã đúng ${done}/${total}`} />
      <div className="scroll">
        <AnimatePresence mode="wait">
          <motion.div key={turn} initial="hidden" animate="shown" exit={{ opacity: 0, x: -40 }} variants={stagger}>
            <motion.p variants={rise}>Bài {q.lesson}</motion.p>
            <motion.h2 variants={rise}>{q.text}</motion.h2>
            {opts.map((o, i) => {
              const state = pick === null ? '' : o.correct ? 'right' : i === pick ? 'wrong' : 'dim';
              return (
                <motion.div variants={rise} key={i}>
                  <motion.button {...press} className={`item answer ${state}`} disabled={pick !== null} onClick={() => choose(i)}
                    animate={state === 'wrong' ? { x: [0, -10, 9, -6, 3, 0] } : state === 'right' ? { scale: [1, 1.03, 1] } : {}}>
                    <i>{'ABCD'[i]}</i>
                    <span>{o.text}</span>
                  </motion.button>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {pick !== null && (
          <motion.div className="dock" initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }}>
            <p role="status">{opts[pick].correct ? 'Đúng rồi.' : 'Chưa đúng. Câu này sẽ được hỏi lại.'}</p>
            <motion.button {...press} className="primary" onClick={next}>Câu tiếp</motion.button>
          </motion.div>
        )}
      </AnimatePresence>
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
        <motion.button {...press} className="primary" onMouseDown={hold}>Kiểm tra</motion.button>
      </div>
    </form>
  );
}

function Cloze({ prayer, level, typing, onExit, again, report }) {
  const model = useMemo(() => makeCloze(prayer.lines, LEVELS[level]), []);
  const blanks = useMemo(() => model.flatMap((l) => l.parts).filter((p) => p.blank), [model]);
  const [at, setAt] = useState(0);
  const [errors, setErrors] = useState(0);
  const [wrong, setWrong] = useState([]);
  const current = useRef(null);
  const near = useMemo(() => vocab(prayer.lines), []);
  const opts = useMemo(() => (blanks[at] ? choices(blanks[at].word, near, allWords) : []), [at]);
  // braces: newer Chrome returns a promise here, which React would call as a cleanup
  useEffect(() => { current.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [at]);

  const advance = () => {
    setAt(at + 1);
    setWrong([]);
    report((at + 1) / blanks.length);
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
      <Top onExit={onExit} note={`${at}/${blanks.length} chỗ, sai ${errors}`} />
      <div className="scroll">
        <h2>{prayer.title}</h2>
        <div className="prayer">
          {model.map((line, i) => (
            <p key={i} className={line.sub ? 'sub' : ''}>
              {line.parts.map((part, j) => {
                if (typeof part === 'string') return part;
                if (!part.blank) return part.word;
                if (part.at < at) return <motion.em key={j} initial={{ scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{part.word}</motion.em>;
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
            <motion.button {...press} className="primary full" onClick={again}>Làm lại, ẩn chỗ khác</motion.button>
            <button className="ghost full" onClick={onExit}>Về trang chính</button>
          </>
        ) : typing ? (
          <TypeBox n={at + 1} word={blanks[at].word} onRight={advance} onMiss={() => setErrors(errors + 1)} onReveal={() => { setErrors(errors + 1); advance(); }} />
        ) : opts.map((w, i) => (
          <motion.button key={`${at}-${w}`} {...press} className={wrong.includes(w) ? 'word wrong' : 'word'} onClick={() => choose(w)}
            initial={{ opacity: 0, y: 14 }} animate={wrong.includes(w) ? { opacity: 1, y: 0, x: [0, -8, 7, -4, 0] } : { opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
            {w}
          </motion.button>
        ))}
      </div>
    </>
  );
}

function Done({ title, line, again, onExit }) {
  return (
    <>
      <div className="scroll center">
        <motion.h1 initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring' }}>{title}</motion.h1>
        <p>{line}</p>
      </div>
      <div className="dock">
        <motion.button {...press} className="primary" onClick={again}>Làm lại</motion.button>
        <button className="ghost" onClick={onExit}>Về trang chính</button>
      </div>
    </>
  );
}

function App() {
  const [opened, setOpened] = useState(false);
  const [tab, setTab] = useState('quiz');
  const [picked, setPicked] = useState(() => new Set(DATA.lessons.map((l) => l.n)));
  const [level, setLevel] = useState('Vừa');
  const [mode, setMode] = useState('pick');
  const [weak, setWeak] = useState(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(weak)); } catch { /* storage blocked */ } }, [weak]);
  const [view, setView] = useState({ name: 'home', round: 0 });
  const [share, setShare] = useState(1);

  const go = (name, prayer, review) => { setShare(name === 'home' ? 1 : 0); setView((v) => ({ name, prayer, review, round: v.round + 1 })); };
  const report = setShare;
  const home = () => go('home');

  // keys 1-4 pick an answer on a computer
  useEffect(() => {
    const key = (e) => { if (/^[1-4]$/.test(e.key)) document.querySelectorAll('.answer, .word')[e.key - 1]?.click(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app ${view.name}${share === 1 && view.name !== 'home' ? ' won' : ''}`}>
        <motion.main inert={!opened} key={view.round} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
          {view.name === 'home' && <Home {...{ tab, setTab, picked, setPicked, level, setLevel, mode, setMode }} weak={weak} forget={() => setWeak({})} startQuiz={(review) => go('quiz', null, review)} startCloze={(p) => go('cloze', p)} />}
          {view.name === 'quiz' && <Quiz lessons={picked} review={view.review} weak={weak} mark={(n, ok) => setWeak((w) => remember(w, n, ok))} onExit={home} report={report}
            again={() => (view.review && !Object.keys(weak).length ? home() : go('quiz', null, view.review))} />}
          {view.name === 'cloze' && <Cloze prayer={view.prayer} level={level} typing={mode === 'type'} onExit={home} again={() => go('cloze', view.prayer)} report={report} />}
        </motion.main>
        <AnimatePresence>{!opened && <Cover key="cover" onOpen={() => setOpened(true)} />}</AnimatePresence>
        {share === 1 && view.name !== 'home' && <Petals />}
      </div>
    </MotionConfig>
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
