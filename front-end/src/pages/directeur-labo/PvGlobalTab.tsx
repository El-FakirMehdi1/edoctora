import { useState, useEffect } from 'react';
import api from '@/api/api';
import DownloadPV from '@/components/DownloadPV';
import { Card, CardContent } from '@/components/ui/card';

export default function PvGlobalTab() {
  const [labos, setLabos] = useState<{id: number; nom: string}[]>([]);
  const [id, setId] = useState('');
  const [erreur, setErreur] = useState(false);
  useEffect(() => {
    let actif = true;
    api.get<{id: number; nom: string}[]>('/api/labo/pv/laboratoires/').then(({ data }) => {
      if (!actif) return;
      setLabos(data);
      if (data.length === 1) setId(String(data[0].id));
      if (!data.length) setErreur(true);
    }).catch(() => { if (actif) setErreur(true); });
    return () => { actif = false; };
  }, []);
  return (
    <Card>
      <CardContent className="space-y-3 p-6">
        <h3 className="font-semibold">Procès-verbal du laboratoire</h3>
        <p className="text-sm text-muted-foreground">Résultats transmis et validés par le laboratoire, par professeur, sujet et commission.</p>
        {erreur && <p role="alert">Laboratoires indisponibles ou accès refusé.</p>}
        {!erreur && !labos.length && <p>Chargement des laboratoires...</p>}
        {labos.length > 1 && <select aria-label="Laboratoire" className="rounded border p-2"
            value={id} onChange={e => setId(e.target.value)}>
          <option value="">Choisir un laboratoire</option>
          {labos.map(l => <option value={l.id} key={l.id}>{l.nom}</option>)}
        </select>}
        {id && <DownloadPV path={'/api/labo/pv/?laboId=' + id} label="Télécharger le PV global (PDF)" />}
      </CardContent>
    </Card>
  );
}
