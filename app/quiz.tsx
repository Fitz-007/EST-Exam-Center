'use client';
import { useState, useEffect, useRef } from 'react';
import { answered, expectedText, fieldsFor, grade, pack, unpack, type Attempt, type Exam, type Value } from '../lib/model';
import { Icon, Owl } from './owl';
import { Rich } from './rich';
import { Visual } from './visual';

function fmtTimer(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function Quiz({ exam, attempt, update, close, submit, restart, postpone }: {
  exam: Exam; attempt: Attempt; update: (a: Attempt) => void; close: () => void; submit: () => void;
  restart: () => void; postpone: () => void;
}) {
  const [nav, setNav] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const questionStart = useRef(Date.now());

  const q = exam.questions[attempt.position] ?? exam.questions[0];
  const fields = fieldsFor(q);
  const values = unpack(fields, attempt.answers[q.id]);
  const checked = attempt.checked.includes(q.id);
  const feedback = attempt.mode === 'practice' && checked;
  const g = grade(q, attempt.answers[q.id]);
  const count = exam.questions.filter(x => answered(attempt.answers[x.id])).length;

  useEffect(() => { questionStart.current = Date.now(); }, [attempt.position]);

  const trackTime = () => {
    const elapsed = Math.round((Date.now() - questionStart.current) / 1000);
    const prev = attempt.questionTimes?.[q.id] ?? 0;
    return { ...attempt.questionTimes, [q.id]: prev + elapsed };
  };

  const change = (i: number, value: Value) => {
    const next = [...values]; next[i] = value;
    update({ ...attempt, answers: { ...attempt.answers, [q.id]: pack(fields, next) }, checked: attempt.checked.filter(id => id !== q.id) });
  };
  const go = (n: number) => {
    const times = trackTime();
    questionStart.current = Date.now();
    update({ ...attempt, position: n, questionTimes: times });
    setNav(false);
    window.scrollTo(0, 0);
  };
  const flag = () => update({ ...attempt, flags: attempt.flags.includes(q.id) ? attempt.flags.filter(id => id !== q.id) : [...attempt.flags, q.id] });

  const next = () => {
    if (attempt.mode === 'practice' && !checked) {
      update({ ...attempt, checked: [...attempt.checked, q.id] }); return;
    }
    if (attempt.position < exam.questions.length - 1) go(attempt.position + 1);
    else handleEnd();
  };

  const handleEnd = () => {
    const unanswered = exam.questions.length - count;
    if (unanswered > 0) {
      if (!window.confirm(`Il reste ${unanswered} question(s) sans réponse. Terminer quand même ?`)) return;
    } else {
      if (!window.confirm('Terminer cet examen ?')) return;
    }
    update({ ...attempt, questionTimes: trackTime() });
    submit();
  };

  const handleRestart = () => {
    if (!window.confirm('Recommencer depuis le début ? Toutes tes réponses seront effacées.')) return;
    restart();
  };

  const handlePostpone = () => {
    update({ ...attempt, questionTimes: trackTime() });
    postpone();
  };

  const group = exam.groups.find(x => x.title === q.group || x.label === q.group);
  const isExam = attempt.mode === 'exam';
  const qTime = attempt.questionTimes?.[q.id] ?? 0;

  return <div className="quiz-shell">
    <header className="quiz-top">
      <button className="icon-button" onClick={() => setShowControls(!showControls)} aria-label="Menu"><Icon name="menu"/></button>
      <div className="track"><span style={{ width: `${count / exam.questions.length * 100}%` }}/></div>
      {isExam && <span className="quiz-timer"><Icon name="clock" size={16}/> {fmtTimer(attempt.elapsed)}</span>}
      <button className="secondary small" onClick={() => setNav(!nav)}>{attempt.position + 1} / {exam.questions.length}</button>
    </header>

    {showControls && <div className="quiz-controls-panel">
      <button className="quiz-control-btn restart" onClick={handleRestart}><Icon name="restart" size={18}/> Recommencer</button>
      <button className="quiz-control-btn end" onClick={handleEnd}><Icon name="check" size={18}/> Terminer</button>
      <button className="quiz-control-btn postpone" onClick={handlePostpone}><Icon name="pause" size={18}/> Reporter</button>
    </div>}

    {nav && <div className="navigator"><h3>Navigation des questions</h3><div className="number-grid">{exam.questions.map((item, i) =>
      <button key={item.id} className={`number ${i === attempt.position ? 'current' : ''} ${answered(attempt.answers[item.id]) ? 'answered' : ''}`} onClick={() => go(i)}>{i + 1}{attempt.flags.includes(item.id) ? ' ⚑' : ''}</button>
    )}</div></div>}

    <div className="quiz-meta">
      <span className="eyebrow">{exam.subject} · {isExam ? 'Examen' : 'Entraînement'}</span>
      {isExam && qTime > 0 && <span className="question-time">⏱ {fmtTimer(qTime)} sur cette question</span>}
      <span className="saved">● Enregistré</span>
    </div>

    <section className="question-card">
      <div className="question-head"><span className="pill">Question {q.id}</span><button className="flag" aria-pressed={attempt.flags.includes(q.id)} onClick={flag}><Icon name="flag" size={18}/> {attempt.flags.includes(q.id) ? 'Signalée' : 'Signaler'}</button></div>
      {group?.context && <div className="context"><Rich text={group.context}/></div>}
      <Visual tag={group?.visual}/>
      {q.raw.statement && <Rich text={q.raw.statement}/>}
      {q.raw.title && <h2>{q.raw.title}</h2>}
      <div className="question-prompt"><Rich text={q.prompt}/></div>
      {q.raw.code && <pre className="code-block"><code>{q.raw.code}</code></pre>}
      {q.raw.hint && <p className="muted">{q.raw.hint}</p>}
      <div className="fields">{fields.map((f, i) => <div key={i} className="field">
        {f.label && <div className="field-label"><Rich text={f.label}/></div>}
        {(f.kind === 'single' || f.kind === 'multi') ? <div className="answers">{(f.options ?? []).map((option, k) => {
          const active = f.kind === 'multi' ? Array.isArray(values[i]) && (values[i] as string[]).includes(option) : values[i] === option;
          return <button key={k} className={`answer-tile ${active ? 'selected' : ''}`} disabled={feedback} onClick={() => {
            if (f.kind === 'multi') {
              const list = Array.isArray(values[i]) ? values[i] as string[] : [];
              change(i, active ? list.filter(x => x !== option) : [...list, option]);
            } else change(i, option);
          }} aria-pressed={active}><span className="letter">{String.fromCharCode(65 + k)}</span><Rich text={option}/></button>;
        })}</div> : f.kind === 'select' ?
          <select value={String(values[i] ?? '')} disabled={feedback} onChange={e => change(i, e.target.value)} aria-label={f.label ?? 'Réponse'}><option value="">Choisir une réponse</option>{f.options?.map((o, k) => <option key={k} value={o}>{o}</option>)}</select> :
          q.type === 'open' ? <textarea value={String(values[i] ?? '')} disabled={feedback} placeholder="Rédiger ta réponse" aria-label="Réponse" onChange={e => change(i, e.target.value)}/> :
          <input value={String(values[i] ?? '')} disabled={feedback} placeholder="Saisir ta réponse" aria-label={f.label ?? 'Réponse'} onChange={e => change(i, e.target.value)}/>}
      </div>)}</div>
      {q.raw.format && <p className="muted">{q.raw.format}</p>}
    </section>
    {feedback && <div className={`feedback ${g === true ? 'good' : 'bad'}`} role="status">
      <h3>{g === null ? 'À comparer avec le corrigé' : g ? 'Bravo !' : 'Bien essayé !'}</h3>
      <p><strong>Réponse attendue</strong> · {expectedText(q)}</p>
      <Rich text={q.why || 'Réponse attendue : ' + JSON.stringify(q.answer)}/>
    </div>}
    <div className="quiz-actions">
      <button className="secondary" disabled={attempt.position === 0} onClick={() => go(attempt.position - 1)}>PRÉCÉDENT</button>
      <button className="primary" disabled={attempt.mode === 'practice' && !checked && !answered(attempt.answers[q.id])} onClick={next}>
        {attempt.mode === 'practice' && !checked ? 'VÉRIFIER' : attempt.position === exam.questions.length - 1 ? 'TERMINER' : 'CONTINUER'} <Icon name="arrow" size={18}/>
      </button>
    </div>
  </div>;
}

export function Instructions({ exam, resume, start, back }: { exam: Exam; resume?: Attempt; start: (mode: 'practice' | 'exam') => void; back: () => void }) {
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  return <div className="narrow">
    <button className="text-button" onClick={back}>← Retour au centre</button>
    <div className="instruction-card">
      <Owl className="instruction-owl"/>
      <span className="eyebrow">{exam.subject} · {exam.year === 1 ? '1re' : '2e'} année</span>
      <h1>{exam.title}</h1>
      <p>{exam.questions.length} questions · Correction et score à la fin</p>
      {!resume && <><h3>Choisis ton mode</h3><div className="mode-options">
        {(['practice', 'exam'] as const).map(m => <button key={m} className={`mode ${mode === m ? 'selected' : ''}`} onClick={() => setMode(m)} aria-pressed={mode === m}>
          <strong>{m === 'practice' ? 'Entraînement' : 'Examen'}</strong><span>{m === 'practice' ? 'Vérifie chaque réponse avec une explication.' : 'Découvre les corrections après la remise. Chronomètre actif.'}</span>
        </button>)}
      </div></>}
      <button className="primary wide" onClick={() => start(resume?.mode ?? mode)}>{resume ? 'CONTINUER' : 'COMMENCER'} <Icon name="arrow" size={18}/></button>
    </div>
  </div>;
}
