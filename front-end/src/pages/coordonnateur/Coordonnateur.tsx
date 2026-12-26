import { useEffect, useState } from 'react';
import api from '@/api/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableRow, TableBody, TableCell, TableHead, TableHeader } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface Inscrit {
  id: number;
  formation: string;
  cne: string;
  nom: string;
  prenom: string;
  sujet: string;
  responsable: string;
  depot: string | null;
  valider: boolean;
}

export default function Coordonnateur() {
  const [recherche, setRecherche] = useState('');
  const [formation, setFormation] = useState('');
  const [inscrits, setInscrits] = useState<Inscrit[]>();
  const [erreur, setErreur] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let actif = true;
    setInscrits(undefined);
    setErreur(false);
    api.get<Inscrit[]>('/api/coordonnateur/inscrits/')
      .then(r => { if (actif) setInscrits(r.data); })
      .catch(() => { if (actif) setErreur(true); });
    return () => { actif = false; };
  }, [revision]);
  const formations = [...new Set(inscrits?.map(i => i.formation))];
  const visibles = inscrits?.filter(i => (!formation || formation === i.formation) &&
    [i.cne, i.nom, i.prenom, i.sujet, i.responsable, i.formation].join(' ').toLowerCase()
      .includes(recherche.trim().toLowerCase()));
  return <main className="mx-auto max-w-7xl space-y-6 px-5 py-10">
    <h1 className="text-2xl font-semibold">Coordination de formation doctorale</h1>
    <Card>
      <CardHeader className="gap-3">
        <CardTitle>Inscrits {formations.length === 1 && ' / ' + formations[0]}</CardTitle>
        <div className="flex flex-wrap gap-3">
          <Input className="max-w-md" value={recherche} placeholder="CNE, candidat, sujet ou responsable"
            onChange={e => setRecherche(e.target.value)} />
          {formations.length > 1 && <select className="rounded border p-2" aria-label="Formation"
            onChange={e => setFormation(e.target.value)}>
            <option value="">Toutes mes formations</option>
            {formations.map(t => <option key={t}>{t}</option>)}
          </select>}
          <Button variant="outline" disabled={!erreur && !inscrits} onClick={() => setRevision(n => n + 1)}>Actualiser</Button>
        </div>
      </CardHeader>
      <CardContent>
        {erreur ? <p role="alert">Acc?s refus? ou inscriptions indisponibles.</p> :
          !visibles ? <p>Chargement...</p> : !visibles.length ? <p>Aucune inscription valid?e.</p> :
          <Table>
            <TableHeader><TableRow>
              {['CNE', 'Candidat', 'Sujet', 'Responsable', 'Formation', 'D?p?t', '?tat'].map(t =>
                <TableHead key={t}>{t}</TableHead>)}
            </TableRow></TableHeader>
            <TableBody>{visibles.map(i => <TableRow key={i.id}>
              <TableCell>{i.cne}</TableCell><TableCell>{i.prenom} {i.nom}</TableCell>
              <TableCell>{i.sujet}</TableCell><TableCell>{i.responsable}</TableCell>
              <TableCell>{i.formation}</TableCell><TableCell>{i.depot || '-'}</TableCell>
              <TableCell><Badge variant="secondary">{i.valider ? 'Valid?e' : 'En attente'}</Badge></TableCell>
            </TableRow>)}</TableBody>
          </Table>}
      </CardContent>
    </Card>
  </main>;
}
