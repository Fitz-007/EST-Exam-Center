'use client';
import { useEffect, useState, useCallback, useTransition } from 'react';
import { Catalog } from './catalog';
import { migrateProfile, promote, semestersFor, yearLabel, yearProgress, type Year, type AcademicProfile } from '../lib/academics';
import { answered, dayKey, expectedText, grade, result, streak, type Attempt, type Exam, type Store } from '../lib/model';
import { Icon, Owl } from './owl';
import { Instructions, Quiz } from './quiz';
import { Rich } from './rich';
import { signOut } from './actions/auth';
import { saveAttempt, submitAttempt, recordActivity } from './actions/exam';

type Screen = 'home' | 'exams' | 'progress' | 'rewards' | 'profile' | 'instructions' | 'quiz' | 'result';
const nav = [
  ['home', 'Accueil', 'home'], ['exams', 'Examens', 'book'], ['progress', 'Progrès', 'chart'],
  ['rewards', 'Récompenses', 'award'], ['profile', 'Profil', 'user'],
] as const;

function fmtTime(n: number) { return Math.floor(n / 60) + ' min'; }
function xpFor(exams: Exam[], store: Store) {
  const ids = new Set(store.attempts.filter(a => a.submitted).map(a => a.examId));
  return ids.size * 20;
}
function badgesFor(store: Store) {
  const completed = store.attempts.filter(a => a.submitted).length;
  return [
    { title: 'Premier pas', desc: 'Terminer un examen', earned: completed >= 1, icon: 'book' },
    { title: 'En rythme', desc: 'Réviser 3 jours de suite', earned: streak(store.days) >= 3, icon: 'flame' },
    { title: 'Explorateur', desc: 'Terminer 5 examens différents', earned: new Set(store.attempts.filter(a => a.submitted).map(a => a.examId)).size >= 5, icon: 'crown' },
  ];
}

type CenterProps = {
  exams: Exam[];
  serverProfile?: AcademicProfile;
  serverAttempts?: Attempt[];
  serverDays?: string[];
  userId?: string;
  isAdmin?: boolean;
};

export default function Center({ exams, serverProfile, serverAttempts, serverDays, userId, isAdmin: adminUser }: CenterProps) {
  const isOnline = !!userId;
  const initial: Store = {
    attempts: serverAttempts ?? [],
    profile: serverProfile ?? { firstName: '', lastName: '', year: '', cohortStart: null, promotedAt: null },
    days: serverDays ?? [],
  };

  const [store, setStore] = useState<Store>(initial);
  const [ready, setReady] = useState(!!serverProfile);
  const [screen, setScreen] = useState<Screen>('exams');
  const [chosen, setChosen] = useState(exams[0]?.id ?? '');
  const [active, setActive] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [, startTransition] = useTransition();

  // For offline fallback (no Supabase config)
  useEffect(() => {
    if (isOnline) return;
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem('cap-revisions-local-v1');
        if (saved) {
          const data = JSON.parse(saved) as Store;
          if (Array.isArray(data.attempts) && data.profile && Array.isArray(data.days)) {
            setStore({ ...data, profile: migrateProfile(data.profile as unknown as Record<string, unknown>) });
          }
        }
      } catch { setStorageError(true); }
      setReady(true);
    });
  }, [isOnline]);

  // Save to localStorage when offline
  useEffect(() => {
    if (!ready || isOnline) return;
    try { localStorage.setItem('cap-revisions-local-v1', JSON.stringify(store)); }
    catch { queueMicrotask(() => setStorageError(true)); }
  }, [store, ready, isOnline]);

  // Promotion check
  useEffect(() => {
    if (!ready) return;
    const check = () => setStore(s => {
      const profile = promote(s.profile);
      return profile === s.profile ? s : { ...s, profile };
    });
    const timer = window.setInterval(check, 60000);
    window.addEventListener('focus', check);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', check); };
  }, [ready]);

  // Timer for quiz elapsed (1s in exam mode for display, 5s in practice)
  useEffect(() => {
    if (screen !== 'quiz' || !active) return;
    const currentAttempt = store.attempts.find(a => a.id === active);
    const interval = currentAttempt?.mode === 'exam' ? 1000 : 5000;
    const increment = currentAttempt?.mode === 'exam' ? 1 : 5;
    const timer = window.setInterval(() => setStore(s => ({
      ...s,
      attempts: s.attempts.map(a => a.id === active && !a.submitted ? { ...a, elapsed: a.elapsed + increment } : a),
    })), interval);
    return () => window.clearInterval(timer);
  }, [screen, active]);

  // Auto-save to Supabase
  const syncAttempt = useCallback((attempt: Attempt) => {
    if (!isOnline) return;
    startTransition(() => { saveAttempt(attempt); });
  }, [isOnline, startTransition]);

  const navigate = (s: Screen) => { setScreen(s); window.scrollTo(0, 0); };
  const exam = exams.find(e => e.id === chosen) ?? exams[0];
  const attempt = store.attempts.find(a => a.id === active);
  const draft = (id: string) => store.attempts.find(a => a.examId === id && !a.submitted);
  const completed = new Set(store.attempts.filter(a => a.submitted).map(a => a.examId)).size;
  const submitted = store.attempts.filter(a => a.submitted);
  const scores = submitted.flatMap(a => { const e = exams.find(x => x.id === a.examId); return e ? [result(e, a).percent] : []; });
  const average = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const xp = xpFor(exams, store);
  const days = streak(store.days);

  const openExam = (e: Exam) => {
    setChosen(e.id);
    const d = draft(e.id);
    if (d) { setActive(d.id); navigate('quiz'); }
    else navigate('instructions');
  };

  const start = (mode: 'practice' | 'exam') => {
    const a: Attempt = {
      id: crypto.randomUUID(), examId: exam.id, mode, answers: {},
      checked: [], flags: [], position: 0, elapsed: 0, started: new Date().toISOString(),
    };
    setStore(s => ({ ...s, attempts: [...s.attempts, a], days: [...new Set([...s.days, dayKey()])] }));
    setActive(a.id);
    navigate('quiz');
    syncAttempt(a);
    if (isOnline) startTransition(() => { recordActivity(); });
  };

  const update = (a: Attempt) => {
    setStore(s => ({
      ...s,
      attempts: s.attempts.map(x => x.id === a.id && !x.submitted ? { ...a, elapsed: Math.max(a.elapsed, x.elapsed) } : x),
    }));
  };

  const handleSubmit = () => {
    if (!attempt) return;
    const submittedAttempt = { ...attempt, submitted: new Date().toISOString() };
    setStore(s => ({
      ...s,
      attempts: s.attempts.map(a => a.id === active ? submittedAttempt : a),
      days: [...new Set([...s.days, dayKey()])],
    }));
    navigate('result');
    if (isOnline) {
      const r = result(exam, submittedAttempt);
      startTransition(() => { submitAttempt(submittedAttempt, r.earned, r.possible); });
    }
  };

  const handleRestart = () => {
    if (!attempt) return;
    const a: Attempt = {
      id: crypto.randomUUID(), examId: exam.id, mode: attempt.mode, answers: {},
      checked: [], flags: [], position: 0, elapsed: 0, started: new Date().toISOString(),
      questionTimes: {},
    };
    setStore(s => ({ ...s, attempts: [...s.attempts.filter(x => x.id !== active), a] }));
    setActive(a.id);
    syncAttempt(a);
  };

  const handlePostpone = () => {
    if (attempt && isOnline) syncAttempt(attempt);
    navigate('exams');
  };

  // Periodic sync for quiz progress
  useEffect(() => {
    if (!isOnline || screen !== 'quiz' || !active) return;
    const timer = window.setInterval(() => {
      const current = store.attempts.find(a => a.id === active);
      if (current && !current.submitted) syncAttempt(current);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [isOnline, screen, active, store.attempts, syncAttempt]);

  const showResult = (a: Attempt) => { setChosen(a.examId); setActive(a.id); navigate('result'); };
  const currentNav = ['quiz', 'instructions', 'result'].includes(screen) ? 'exams' : screen;

  const statTiles = <div className="stats-grid">
    {[
      ['flame', 'orange', String(days), 'jours de suite'],
      ['bolt', 'yellow', String(xp), 'XP gagnés'],
      ['crown', 'purple', String(completed), 'examens terminés'],
      ['chart', 'blue', scores.length ? average + ' %' : '—', 'score moyen'],
    ].map(([icon, color, value, label]) => (
      <div className="stat-tile" key={label}>
        <span className={`stat-icon ${color}`}><Icon name={icon} size={25}/></span>
        <div><strong>{value}</strong><span>{label}</span></div>
      </div>
    ))}
  </div>;

  const totalAnswered = submitted.reduce((n, a) => n + Object.values(a.answers).filter(answered).length, 0);
  const grading = submitted.flatMap(a => {
    const e = exams.find(x => x.id === a.examId);
    return e ? e.questions.filter(q => answered(a.answers[q.id])).map(q => grade(q, a.answers[q.id])).filter(g => g !== null) : [];
  });
  const accuracy = grading.length ? Math.round(grading.filter(Boolean).length / grading.length * 100) : 0;
  const displayName = [store.profile.firstName, store.profile.lastName].filter(Boolean).join(' ') || 'Étudiant';
  const studentYear = store.profile.year;

  if (!ready) return <div className="setup-page">Chargement...</div>;
  if (!studentYear) {
    // This shouldn't happen with server-side auth, but fallback
    const { AcademicSetup } = require('./academic-setup');
    return <AcademicSetup save={(profile: AcademicProfile) => setStore(s => ({ ...s, profile }))} />;
  }

  return <div className={`app-shell ${store.theme === 'dark' ? 'dark' : ''} ${screen === 'quiz' ? 'taking-quiz' : ''}`}>
    <aside className="sidebar">
      <button className="brand" onClick={() => navigate('exams')}><span className="brand-mark"><Owl/></span><span>Cap Révisions<small>EST DE SAFI</small></span></button>
      <div className="side-label">ESPACE ÉTUDIANT</div>
      <nav className="side-nav">{nav.map(([key, label, icon]) => <button key={key} className={currentNav === key ? 'active' : ''} onClick={() => navigate(key)}><Icon name={icon}/>{label}</button>)}</nav>
      {adminUser && <a href="/admin" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', margin: '4px 6px', borderRadius: 12, background: 'var(--green)', color: 'white', fontWeight: 800, fontSize: 14, textDecoration: 'none', justifyContent: 'center' }}><Icon name="crown" size={18}/>Administration</a>}
      <div className="side-bottom">
        <span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span>
        <div><strong>{displayName}</strong><small>{isOnline ? 'Connecté' : 'Profil local'}</small></div>
      </div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div>
          <span className="mobile-brand"><Owl/></span>
          <span className="top-muted">Espace étudiant</span>
          <span className="slash">/</span>
          <strong>{currentNav === 'exams' ? 'Centre d\'examens' : nav.find(n => n[0] === currentNav)?.[1]}</strong>
        </div>
        <div className="top-actions">
          <button className="theme-toggle" aria-label={store.theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre'} onClick={() => setStore(s => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }))}>{store.theme === 'dark' ? '☀' : '☾'}</button>
          <button className="top-profile" onClick={() => navigate('profile')}><span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span><span>{displayName}</span></button>
          {isOnline && <form action={signOut}><button className="secondary small" type="submit">Déconnexion</button></form>}
        </div>
      </header>
      {storageError && !isOnline && <div className="notice" role="alert">Le stockage local est indisponible. Tes modifications peuvent être perdues à la fermeture.</div>}
      <div className="content">
        {(screen === 'exams' || screen === 'home') && <>
          <section className="hero">
            <div className="hero-copy">
              <span className="hero-tag"><span/> {studentYear === '1' ? '1RE ANNÉE · GI' : '2E ANNÉE · GIIA2'}</span>
              <h1>{screen === 'home' ? 'Bienvenue dans ton espace' : 'Centre d\'examens'}</h1>
              <p>Explore les modules de ta filière et suis tes progrès.</p>
              {screen === 'home' && <button className="primary" onClick={() => navigate('exams')}>EXPLORER LES EXAMENS <Icon name="arrow" size={16}/></button>}
            </div>
            <div className="hero-art"><span className="spark s1">✦</span><span className="spark s2">✧</span><span className="spark s3">✦</span><Owl/></div>
          </section>
          {statTiles}
          <Catalog key={studentYear} year={studentYear as Year} exams={exams} attempts={store.attempts} open={openExam} review={showResult}/>
        </>}
        {screen === 'instructions' && <Instructions exam={exam} start={start} back={() => navigate('exams')}/>}
        {screen === 'quiz' && attempt && <Quiz key={attempt.id} exam={exam} attempt={attempt} update={update} close={() => { if (isOnline && !attempt.submitted) syncAttempt(attempt); navigate('exams'); }} submit={handleSubmit} restart={handleRestart} postpone={handlePostpone}/>}
        {screen === 'result' && attempt && (() => { const r = result(exam, attempt); const totalTime = attempt.elapsed; const fmtT = (s: number) => { const m = Math.floor(s / 60); const sec = s % 60; return `${m}m ${String(sec).padStart(2, '0')}s`; }; return <div className="narrow">
          <button className="text-button" onClick={() => navigate('exams')}>← Retour au centre</button>
          <div className="instruction-card result-hero">
            <div className="celebration" aria-hidden="true">{['✦','✧','★','✦','★','✧'].map((s, i) => <span key={i}>{s}</span>)}</div>
            <Owl className="instruction-owl"/>
            <span className="eyebrow">EXAMEN TERMINÉ</span>
            <h1>Bravo pour tes efforts !</h1>
            <p>{exam.subject} · {exam.title}</p>
            <div className="big-score">{r.finalPercent} %</div>
            <p>{r.earned} / {r.possible} points · {(r.possible ? r.earned / r.possible * 20 : 0).toFixed(2)} / 20</p>
            {r.timeBonusPct > 0 && <p className="time-bonus">⚡ Bonus rapidité : +{r.timeBonusPct} %</p>}
            <p className="muted">Temps total : {fmtT(totalTime)} · {r.correct} / {exam.questions.length} questions correctes</p>
            {submitted.find(a => a.examId === exam.id)?.id === attempt.id && <span className="xp-reward">+20 XP</span>}
            {r.ungraded > 0 && <p className="muted">Certaines réponses ouvertes sont à comparer manuellement au corrigé.</p>}
          </div>
          <h2>Correction détaillée</h2>
          {exam.questions.map(q => { const qt = r.questionTimes[q.id] ?? 0; return <div key={q.id} className="review-card">
            <div className="review-card-head">
              <span className={`status-pill ${grade(q, attempt.answers[q.id]) === true ? 'complete' : 'in-progress'}`}>Question {q.id} · {grade(q, attempt.answers[q.id]) === null ? 'À comparer' : grade(q, attempt.answers[q.id]) ? 'Juste' : 'À revoir'}</span>
              {qt > 0 && <span className="question-time-badge">⏱ {fmtT(qt)}</span>}
            </div>
            {q.raw.statement && <Rich text={q.raw.statement}/>}
            {q.raw.title && <h3>{q.raw.title}</h3>}
            <Rich text={q.prompt}/>{q.raw.code && <pre className="code-block">{q.raw.code}</pre>}
            <p><strong>Ta réponse</strong> · {Array.isArray(attempt.answers[q.id]) ? (attempt.answers[q.id] as string[]).join(' · ') : attempt.answers[q.id] || 'Sans réponse'}</p>
            <div><strong>Réponse attendue</strong></div><Rich text={expectedText(q)}/>
            <div><strong>Explication</strong></div><Rich text={q.why}/>
          </div>; })}
        </div>; })()}
        {(screen === 'progress' || screen === 'profile' || screen === 'rewards') && <>
          <div className="page-heading"><span className="eyebrow">ESPACE ÉTUDIANT</span><h1>{screen === 'progress' ? 'Tes progrès' : screen === 'rewards' ? 'Récompenses' : 'Ton profil'}</h1></div>
          {statTiles}
          {screen === 'profile' && <div className="panel"><h2>Mon bilan</h2>
            <p>{totalAnswered} questions répondues · {accuracy} % de réponses correctes</p>
            <p>Meilleur score · {scores.length ? Math.max(...scores) + ' %' : '—'}</p>
            <p>Examens en cours · {store.attempts.filter(a => !a.submitted).length}</p>
          </div>}
          {screen === 'profile' && <div className="panel"><h2>Informations personnelles</h2>
            <p className="muted">{isOnline ? 'Profil synchronisé avec ton compte.' : 'Ce profil est enregistré sur cet appareil.'}</p>
            <label className="profile-field">Prénom<input disabled value={store.profile.firstName}/></label>
            <label className="profile-field">Nom<input disabled value={store.profile.lastName}/></label>
            <label className="profile-field">Année / Filière<input disabled value={yearLabel(studentYear as Year)}/></label>
            <p className="muted">Mise à jour automatique le 1er juillet.</p>
            {isOnline && <form action={signOut} style={{ marginTop: 12 }}><button className="secondary" type="submit">Se déconnecter</button></form>}
          </div>}
          {screen === 'rewards' ? <div className="reward-grid">{badgesFor(store).map(b => <div key={b.title} className="panel"><span className="stat-icon yellow"><Icon name={b.icon}/></span><h3>{b.title}</h3><p>{b.desc}</p><span className="status-pill">{b.earned ? 'Obtenu' : 'À débloquer'}</span></div>)}</div> :
            screen !== 'profile' && <><div className="panel"><h2>Progression de l'année</h2>
              <p>{yearProgress(studentYear as Year, exams, store.attempts).percent} % des modules disponibles terminés</p>
              {semestersFor(studentYear as Year).map(semester => {
                const p = yearProgress(studentYear as Year, exams, store.attempts, semester);
                return <div className="subject-progress" key={semester}><div><strong>Semestre {semester}</strong><span>{p.done} / {p.total} modules</span></div><div className="track"><span style={{ width: p.percent + '%' }}/></div></div>;
              })}</div><div className="panel"><h2>Historique des scores</h2>
              {!submitted.length && <p className="muted">Termine un examen pour afficher ton historique.</p>}
              <div className="score-chart" aria-label="Historique des scores">{scores.slice(-20).map((s, i) => <div key={i} style={{ height: Math.max(3, s) + '%' }} title={s + ' %'}/>)}</div>
              {[...submitted].reverse().map(a => <button className="history-row" key={a.id} onClick={() => showResult(a)}><span>{exams.find(e => e.id === a.examId)?.subject} · {new Date(a.submitted!).toLocaleDateString('fr-FR')}</span><Icon name="arrow" size={18}/></button>)}
              <p className="muted">Temps de révision · {fmtTime(store.attempts.reduce((n, a) => n + a.elapsed, 0))}</p>
            </div></>}
        </>}
      </div>
    </main>
    <nav className="mobile-nav">{nav.map(([key, label, icon]) => <button key={key} className={currentNav === key ? 'active' : ''} onClick={() => navigate(key)}><Icon name={icon}/><span>{label}</span></button>)}</nav>
  </div>;
}
