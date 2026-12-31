import { useState } from 'react';
import api from '@/api/api';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';

export default function DownloadPV({ path, label }: { path: string; label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function download() {
    setBusy(true);
    setError('');
    try {
      const response = await api.get<Blob>(path, { responseType: 'blob', timeout: 120000 });
      if (response.status === 204) {
        setError('Aucune commission avec sujet dans ce laboratoire.');
        return;
      }
      if (await response.data.slice(0, 5).text() !== '%PDF-') {
        throw new Error('Document invalide');
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(response.data);
      link.download = path.split('?')[0].split('/').filter(Boolean).join('-') + '.pdf';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      const raisons: Record<number, string> = {
        401: 'Session expirée. Reconnectez-vous.',
        403: 'Accès refusé. Vérifiez la participation et la responsabilité du sujet.',
        404: 'Commission ou sujet introuvable.',
        409: 'Plusieurs laboratoires sont associés au compte. Contactez la direction.',
        500: 'La production du PDF a échoué.',
      };
      setError(raisons[status ?? 0] || "Téléchargement indisponible.");
    } finally {
      setBusy(false);
    }
  }
  return <div className="my-2">
    <Button size="sm" variant="outline" disabled={busy} onClick={download}>
      <Download className="mr-2 h-4 w-4" />{busy ? 'Génération...' : label}
    </Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}
