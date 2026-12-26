import { useEffect, useState } from 'react';
import api from '@/api/api';
import type { Inscription } from '@/models/Inscription';

export default function InscritsTab({ searchTerm }: { searchTerm: string }) {
  const [rows, setRows] = useState<Inscription[]>();
  const [error, setError] = useState(false);
  const [etat, setEtat] = useState('');
  const [formation, setFormation] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api.get<Inscription[]>('/api/directeur-labo/inscrits/', { signal: controller.signal })
      .then(r => setRows(r.data))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);
  if (error) return <p role="alert">Impossible de charger les inscriptions.</p>;
  if (!rows) return <p>Chargement des inscriptions...</p>;
  const donnees = rows.map(i => [i.candidat?.cne, i.candidat?.nom, i.candidat?.prenom, i.sujet?.titre,
    [i.sujet?.professeur?.prenom, i.sujet?.professeur?.nom].filter(Boolean).join(' '),
    i.sujet?.formationDoctorale?.titre, i.dateDiposeDossier, i.valider ? 'Valid?e' : 'En attente']);
  const visibles = donnees.filter(row => (!etat || row[7] === etat) && (!formation || row[5] === formation)
    && row.join(' ').toLowerCase().includes(searchTerm.trim().toLowerCase()));
  return <>
    <div className="my-4 flex flex-wrap gap-4">
      <select className="rounded border p-2" aria-label="?tat du dossier" onChange={e => setEtat(e.target.value)}>
        <option value="">Tous les ?tats</option><option>Valid?e</option><option>En attente</option>
      </select>
      <select className="rounded border p-2" aria-label="Formation" onChange={e => setFormation(e.target.value)}>
        <option value="">Toutes les formations</option>
        {[...new Set(donnees.map(r => r[5]).filter(Boolean))].map(t => <option key={t}>{t}</option>)}
      </select>
    </div>
    {!visibles.length ? <p>Aucune inscription trouv?e.</p> :
      <table className="w-full text-left text-sm">
        <thead><tr>{['CNE','Nom','Pr?nom','Sujet','Responsable','Formation','D?p?t du dossier','Validation'].map(t =>
          <th className="p-3" key={t}>{t}</th>)}</tr></thead>
        <tbody>{visibles.map((row, index) => <tr className="border-t" key={index}>
          {row.map((v, i) => <td key={i} className="p-3">{v || '-'}</td>)}
        </tr>)}</tbody>
      </table>}
  </>;
}
