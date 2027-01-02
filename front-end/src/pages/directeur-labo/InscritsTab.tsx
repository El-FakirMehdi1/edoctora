import { usePagination } from '@/components/usePagination'
import { usePerimetre } from '@/components/usePerimetre'
import { useEffect, useState } from 'react';
import api from '@/api/api';
import type { Inscription } from '@/models/Inscription';

const headings=['CNE','Nom','Prénom','Sujet','Responsable','Formation','Dépôt du dossier','Validation']
export default function InscritsTab({ searchTerm }: { searchTerm: string }) {
  const [rows, setRows] = useState<Inscription[]>();
  const [error, setError] = useState(false);
  const perimetre = usePerimetre('labo');
  useEffect(() => {
    let active = true;
    api.get<Inscription[]>('/api/directeur-labo/inscrits/')
      .then(r => { if (active) setRows(r.data); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  const donnees = (rows||[]).filter(i => i.valider && perimetre.sujet(i.sujet?.id)).map(i => [i.candidat?.cne, i.candidat?.nom, i.candidat?.prenom, i.sujet?.titre,
    [i.sujet?.professeur?.prenom, i.sujet?.professeur?.nom].filter(Boolean).join(' '),
    i.sujet?.formationDoctorale?.titre, i.dateDiposeDossier, 'Validée']);
  const visibles = donnees.filter(row => row.join(' ').toLowerCase().includes(searchTerm.trim().toLowerCase()));
  const {pageRows,pagination}=usePagination(visibles,15,[searchTerm,perimetre.choix])
  if(error)return <p role="alert">Chargement des inscriptions impossible.</p>
  if(!rows)return <p>Chargement…</p>
  return <>
    <p>{visibles.length} inscriptions validées</p>
    {pagination}
    <div className="my-4 flex flex-wrap gap-4">
      {perimetre.filtres}
    </div>
    {!visibles.length ? <p>Aucune inscription trouvée.</p> :
      <table className="w-full text-left text-sm">
        <thead><tr>{headings.map(t =>
          <th className="p-3" key={t}>{t}</th>)}</tr></thead>
        <tbody>{pageRows.map((row, index) => <tr className="border-t" key={index}>
          {row.map((v, i) => <td data-field={headings[i]} key={i} className="p-3">{v || '-'}</td>)}
        </tr>)}</tbody>
      </table>}
  </>;
}
