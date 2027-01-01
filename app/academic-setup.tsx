'use client';
import { useState } from 'react';
import { cohortStart, yearLabel, type AcademicProfile, type Year } from '../lib/academics';
import { Owl, Icon } from './owl';
export function AcademicSetup({ save }: { save: (p: AcademicProfile) => void }) {
  const [firstName, setFirst] = useState('');
  const [lastName, setLast] = useState('');
  const [year, setYear] = useState<Year | ''>('');
  return <main className="setup-page"><form className="instruction-card setup-card" onSubmit={e => {
    e.preventDefault();
    if (firstName.trim() && lastName.trim() && year) save({ firstName: firstName.trim(), lastName: lastName.trim(), year, cohortStart: cohortStart(), promotedAt: null });
  }}>
    <Owl className="instruction-owl"/><span className="eyebrow">CAP RÉVISIONS · EST DE SAFI</span>
    <h1>Ton profil étudiant</h1><p>Renseigne ton année pour découvrir tes modules.</p>
    <label className="profile-field">Prénom<input required value={firstName} onChange={e => setFirst(e.target.value)} autoComplete="given-name"/></label>
    <label className="profile-field">Nom<input required value={lastName} onChange={e => setLast(e.target.value)} autoComplete="family-name"/></label>
    <label className="profile-field">Année / Filière<select required value={year} onChange={e => setYear(e.target.value as Year | '')}>
      <option value="">Choisir une année</option><option value="1">{yearLabel('1')}</option><option value="2">{yearLabel('2')}</option>
    </select></label>
    <button className="primary wide" type="submit">ACCÉDER AUX MODULES <Icon name="arrow" size={18}/></button>
    <p className="muted setup-note">Profil enregistré sur cet appareil.</p>
  </form></main>;
}
