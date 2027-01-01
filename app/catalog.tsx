'use client';
import { useEffect, useState } from 'react';
import { modulesFor, moduleProgress, publishedExams, semestersFor, type Module, type Year } from '../lib/academics';
import { answered, result, type Attempt, type Exam } from '../lib/model';
import { Icon } from './owl';

type Filters = { semester: string; module: string; status: string; search: string };
const defaults: Filters = { semester: 'all', module: 'all', status: 'all', search: '' };
function readFilters(): Filters {
  const p = new URLSearchParams(window.location.search);
  return { semester: p.get('semestre') ?? 'all', module: p.get('module') ?? 'all', status: p.get('statut') ?? 'all', search: p.get('q') ?? '' };
}
export function Catalog({ year, exams, attempts, open, review }: {
  year: Year; exams: Exam[]; attempts: Attempt[]; open: (e: Exam) => void; review: (a: Attempt) => void;
}) {
  const [filters, setFilters] = useState<Filters>(defaults);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<'path' | 'grid'>('path');
  const semesters = semestersFor(year);
  useEffect(() => {
    const restore = () => setFilters(readFilters());
    queueMicrotask(() => { restore(); setLoaded(true); });
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const p = new URLSearchParams();
    if (filters.semester !== 'all' && semestersFor(year).includes(Number(filters.semester))) p.set('semestre', filters.semester);
    if (filters.module !== 'all' && modulesFor(year).some(m => m.slug === filters.module)) p.set('module', filters.module);
    if (filters.status !== 'all') p.set('statut', filters.status);
    if (filters.search) p.set('q', filters.search);
    const query = p.toString();
    window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : ''));
  }, [filters, loaded, year]); // semesters are derived from year
  const state = (e: Exam) => {
    const list = attempts.filter(a => a.examId === e.id);
    return list.some(a => !a.submitted) ? 'progress' : list.some(a => a.submitted) ? 'done' : 'new';
  };
  const visibleExams = (m: Module) => publishedExams(m, exams).filter(e => filters.status === 'all' || state(e) === filters.status);
  const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const filtered = modulesFor(year).filter(m => {
    if (filters.semester !== 'all' && m.semester !== Number(filters.semester)) return false;
    if (filters.module !== 'all' && m.slug !== filters.module) return false;
    const all = publishedExams(m, exams);
    if (filters.status === 'empty' && all.length) return false;
    if (!['all', 'empty'].includes(filters.status) && !visibleExams(m).length) return false;
    return normalize(m.name + ' ' + all.map(e => e.title).join(' ')).includes(normalize(filters.search));
  });
  function Card({ module: m }: { module: Module }) {
    const all = publishedExams(m, exams);
    const progress = moduleProgress(m, exams, attempts);
    const inProgress = all.some(e => state(e) === 'progress');
    const complete = progress.total > 0 && progress.done === progress.total;
    const label = !all.length ? 'Pas encore disponible' : inProgress ? 'En cours' : complete ? 'Terminé' : 'À commencer';
    return <article className={`exam-card module-card ${!all.length ? 'unavailable' : ''}`}>
      <div className="card-top"><span className={`subject-icon color-${m.semester}`}>{all.length ? m.icon : <Icon name="clock" size={20}/>}</span><span className={`status-pill ${complete ? 'complete' : inProgress ? 'in-progress' : ''}`}>{label}</span></div>
      <span className="pill semester-pill">{year === '1' ? '1re' : '2e'} année • S{m.semester}</span>
      <h3 className="module-name">{m.name}</h3>
      {!all.length ? <>
        <p className="card-meta">Entraînement par cours</p><p className="card-meta">0 examen • Bientôt disponible</p>
        <div className="card-progress"><div className="track"/><span>0 %</span></div>
        <button className="primary" disabled><Icon name="book" size={16}/> PAS ENCORE</button>
      </> : <>
        <div className="card-progress"><div className="track"><span style={{ width: progress.percent + '%' }}/></div><span>{progress.percent} %</span></div>
        {(filters.status === 'all' ? all : visibleExams(m)).map(e => {
          const list = attempts.filter(a => a.examId === e.id);
          const draft = list.find(a => !a.submitted), last = list.filter(a => a.submitted).at(-1);
          const pct = draft ? Math.round(e.questions.filter(q => answered(draft.answers[q.id])).length / e.questions.length * 100) : last ? 100 : 0;
          const best = last ? Math.max(...list.filter(a => a.submitted).map(a => result(e, a).percent)) : null;
          return <div className="module-exam" key={e.id}>
            <h4>{e.title}</h4><p className="card-meta">{e.questions.length} questions • {list.length} tentative(s)</p>
            {all.length > 1 && <div className="card-progress"><div className="track"><span style={{ width: pct + '%' }}/></div><span>{pct} %</span></div>}
            {best !== null && <p className="card-meta">Meilleur score · {best} %</p>}
            <div className="card-actions"><button className="primary" onClick={() => open(e)}>{draft ? 'CONTINUER' : last ? 'REFAIRE L’EXAMEN' : 'COMMENCER'} <Icon name="arrow" size={16}/></button>
              {last && <button className="text-button" onClick={() => review(last)}>VOIR LA CORRECTION</button>}</div>
          </div>;
        })}
      </>}
    </article>;
  }
  return <section className="catalog">
    <div className="section-heading"><div><span className="eyebrow">BIBLIOTHÈQUE</span><h2>Parcours des modules</h2><p>Explore les semestres de ta filière.</p></div>
      <div className="view-toggle"><button aria-pressed={view === 'path'} className={view === 'path' ? 'on' : ''} onClick={() => setView('path')}><Icon name="path" size={19}/> Parcours</button><button aria-pressed={view === 'grid'} className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')}><Icon name="grid" size={19}/> Grille</button></div>
    </div>
    <div className="filters">
      <label className="search"><Icon name="search" size={20}/><input placeholder="Rechercher un module ou examen..." value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}/></label>
      <select aria-label="Semestre" value={filters.semester} onChange={e => setFilters(f => ({ ...f, semester: e.target.value, module: 'all' }))}><option value="all">Tous les semestres</option>{semesters.map(s => <option key={s} value={s}>S{s}</option>)}</select>
      <select aria-label="Module" value={filters.module} onChange={e => setFilters(f => ({ ...f, module: e.target.value }))}><option value="all">Tous les modules</option>{modulesFor(year, filters.semester === 'all' ? undefined : Number(filters.semester)).map(m => <option key={m.slug} value={m.slug}>{m.name}</option>)}</select>
      <select aria-label="Statut" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}><option value="all">Tous les statuts</option><option value="new">À commencer</option><option value="progress">En cours</option><option value="done">Terminé</option><option value="empty">Pas encore disponible</option></select>
    </div>
    <div className="count-label">{filtered.length} module(s)</div>
    {!filtered.length && <div className="empty">Aucun module ne correspond à ces filtres.</div>}
    {semesters.filter(s => filtered.some(m => m.semester === s)).map(s => <section className="year-section" key={s}>
      <div className={`year-banner year-${s % 2 ? 1 : 2}`}><span className="banner-icon"><Icon name="book" size={24}/></span><div><small>{year === '1' ? '1RE ANNÉE · GI' : '2E ANNÉE · GIIA2'}</small><h3>Semestre {s}</h3></div><span className="banner-count">{filtered.filter(m => m.semester === s).length} modules</span></div>
      {view === 'grid' ? <div className="exam-grid module-grid">{filtered.filter(m => m.semester === s).map(m => <Card key={m.slug} module={m}/>)}</div> :
        <div className="path-list module-path">{filtered.filter(m => m.semester === s).map((m, i) => <div className={`path-row ${i % 2 ? 'alternate' : ''}`} key={m.slug}>
          <div className={`node ${!publishedExams(m, exams).length ? 'muted-node' : moduleProgress(m, exams, attempts).percent === 100 ? 'finished' : ''}`}><Icon name={publishedExams(m, exams).length ? 'book' : 'chart'} size={25}/></div>
          <Card module={m}/>
        </div>)}</div>}
    </section>)}
  </section>;
}
