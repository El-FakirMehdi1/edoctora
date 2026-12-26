import { useEffect, useState } from 'react';
import api from '@/api/api';
import { Button } from '@/components/ui/button';

type Piece = { cle: string; libelle: string };

export default function DocumentsCandidat({ cne }: { cne: string }) {
  const base = '/api/dossiers/' + encodeURIComponent(cne) + '/documents';
  const [pieces, setPieces] = useState<Piece[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setPieces(undefined);
    setError('');
    api.get<Piece[]>(base).then(r => { if (active) setPieces(r.data); })
      .catch(() => { if (active) setError('Documents indisponibles pour ce dossier.'); });
    return () => { active = false; };
  }, [base]);
  async function ouvrir(piece: Piece) {
    setBusy(true);
    setError('');
    try {
      const { data, headers } = await api.get<Blob>(base + '/' + piece.cle, { responseType: 'blob' });
      const lien = document.createElement('a');
      lien.href = URL.createObjectURL(data);
      lien.download = String(headers['content-disposition'] || '').match(/filename="([^"]+)"/)?.[1] || 'document';
      lien.click();
      setTimeout(() => URL.revokeObjectURL(lien.href), 30000);
    } catch {
      setError('Acc?s refus? ou document introuvable.');
    } finally {
      setBusy(false);
    }
  }
  return <div className="my-3 flex flex-wrap gap-2">
    {error && <p role="alert">{error}</p>}
    {!pieces && !error && <p>Chargement des documents...</p>}
    {pieces?.length === 0 && <p>Aucun document d?pos?.</p>}
    {pieces?.map(p => <Button key={p.cle} disabled={busy} size="sm" variant="outline"
      onClick={() => ouvrir(p)}>{p.libelle}</Button>)}
  </div>;
}
