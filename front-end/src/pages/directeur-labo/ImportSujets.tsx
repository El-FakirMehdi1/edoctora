import { useState } from 'react';
import api from '@/api/api';
import { Button } from '@/components/ui/button';

type Ligne = { numero: number; titre: string; responsable: string; formation: string; erreur: string };
type Bilan = { lignes: Ligne[]; importes: number; rejetes: number };

export default function ImportSujets({ refresh }: { refresh: () => void }) {
  const [file, setFile] = useState<File>();
  const [bilan, setBilan] = useState<Bilan>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const modele = 'titre,description,email_professeur,email_codirecteur,formation_doctorale';
  async function importer(fichier: File, confirmer: boolean) {
    setBusy(true);
    setError('');
    setBilan(undefined);
    try {
      const form = new FormData();
      form.append('file', fichier);
      const { data } = await api.post<Bilan>('/api/directeur-labo/sujets/import/', form, {
        params: { confirmer }, headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBilan(data);
      if (data.importes > 0) refresh();
    } catch (err) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message
        || 'Import impossible. Vérifiez le fichier UTF-8 (1 Mo maximum) et vos droits.');
    } finally {
      setBusy(false);
    }
  }
  return <details className="my-3 rounded-md border p-4">
    <summary className="cursor-pointer font-medium">Importer CSV</summary>
    <div className="my-3 flex flex-wrap items-center gap-4">
      <a className="underline" download="sujets.csv" href={'data:text/csv;charset=utf-8,' + encodeURIComponent(modele + '\n')}>Modèle CSV</a>
      <input aria-label="Fichier de sujets" type="file" accept=".csv" disabled={busy} onChange={event => {
        const selected = event.target.files?.[0];
        event.target.value = '';
        if (selected) {
          setFile(selected);
          void importer(selected, false);
        }
      }} />
    </div>
    {busy && <p role="status">Traitement en cours...</p>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {bilan && <>
      <p>{bilan.importes} importés - {bilan.rejetes} lignes invalides - {bilan.lignes.length} lignes au total</p>
      <div className="my-3 max-h-64 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead><tr><th>Ligne</th><th>Titre</th><th>Responsable</th><th>Formation</th><th>Contrôle</th></tr></thead>
          <tbody>{bilan.lignes.map(l => <tr className="border-t" key={l.numero}>
            <td>{l.numero}</td><td>{l.titre}</td><td>{l.responsable}</td><td>{l.formation}</td>
            <td className={l.erreur ? 'text-destructive' : ''}>{l.erreur || 'Valide'}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {file && !bilan.rejetes && !bilan.importes &&
        <Button disabled={busy} onClick={() => importer(file, true)}>Confirmer l'importation</Button>}
    </>}
  </details>;
}
