// Early bird settings (camp_early_bird): the percents shown on the Summer Camps price lists and the words that keep a
// price table out. Shown in Admin only, never on the /camps page managers get. Every change saves right away and the
// price lists on screen follow it.
import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function EarlyBirdSettings({ rows, onChange }) {
  const [percent, setPercent] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const sales = rows.filter(r => r.rule_type === 'sale').sort((a, b) => a.sort - b.sort || a.id - b.id);
  const words = rows.filter(r => r.rule_type === 'leave_out').sort((a, b) => a.sort - b.sort || a.id - b.id);

  const save = async (query) => {
    setBusy(true); setErr(null);
    const { data, error } = await query.select();
    // a save that changed no row is a failed save, not a quiet success
    const e = error ? error.message : !data || !data.length ? 'nothing was saved' : null;
    if (!e) {
      const { data: fresh, error: e2 } = await supabase.from('camp_early_bird').select('*').order('sort');
      if (e2) setErr(e2.message); else onChange(fresh || []);
    } else setErr(e);
    setBusy(false);
    return !e;
  };
  const table = () => supabase.from('camp_early_bird');
  const nextSort = (list) => Math.max(0, ...list.map(r => r.sort)) + 10;
  const flip = (r) => save(table().update({ is_active: !r.is_active }).eq('id', r.id));
  const remove = (r) => {
    if (!window.confirm(`Remove "${r.rule_type === 'sale' ? r.label : r.word}"?`)) return;
    save(table().delete().eq('id', r.id));
  };
  const p = Number(percent);
  const badPercent = !(p > 0 && p < 100) || sales.some(s => Number(s.percent) === p);
  const w = word.trim().toLowerCase();
  const badWord = !w || words.some(x => x.word.toLowerCase() === w);
  const addSale = async (e) => { e.preventDefault(); if (badPercent) return;
    if (await save(table().insert({ rule_type: 'sale', percent: p, label: `Early bird ${p}% off`, sort: nextSort(sales) }))) setPercent(''); };
  const addWord = async (e) => { e.preventDefault(); if (badWord) return;
    if (await save(table().insert({ rule_type: 'leave_out', word: w, sort: nextSort(words) }))) setWord(''); };

  const item = (r, text) => (
    <span key={r.id} className={`cdt-ebitem${r.is_active ? '' : ' off'}`}>
      <label><input type="checkbox" checked={r.is_active} disabled={busy} onChange={() => flip(r)} /> {text}</label>
      <button type="button" disabled={busy} onClick={() => remove(r)} aria-label={`Remove ${text}`}>✕</button>
    </span>
  );

  return (
    <details className="cdt-ebset">
      <summary>Early bird settings</summary>
      <div className="cdt-ebrow"><b>Prices shown</b>{sales.map(r => item(r, r.label))}
        <form onSubmit={addSale}><input type="number" min="1" max="99" step="any" value={percent} onChange={e => setPercent(e.target.value)} placeholder="20" aria-label="Percent off" /> % off
          <button type="submit" className="cdt-ghost" disabled={busy || badPercent}>Add</button></form></div>
      <div className="cdt-ebrow"><b>Left out when the name has</b>{words.map(r => item(r, r.word))}
        <form onSubmit={addWord}><input type="text" value={word} onChange={e => setWord(e.target.value)} placeholder="word" aria-label="Word to leave out" />
          <button type="submit" className="cdt-ghost" disabled={busy || badWord}>Add</button></form></div>
      <p className="cdt-note">Untick to turn one off.</p>
      {err && <div className="cdt-err">Did not save: {err}</div>}
    </details>
  );
}
