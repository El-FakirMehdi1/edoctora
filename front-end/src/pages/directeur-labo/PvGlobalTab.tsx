import DownloadPV from '@/components/DownloadPV';
import { Card, CardContent } from '@/components/ui/card';

export default function PvGlobalTab() {
  return (
    <Card>
      <CardContent className="space-y-3 p-6">
        <h3 className="font-semibold">Proc?s-verbal du laboratoire</h3>
        <p className="text-sm text-muted-foreground">Toutes les commissions, par sujet, avec les notes et les d?cisions enregistr?es.</p>
        <DownloadPV path="/api/labo/pv/" label="T?l?charger le PV global (PDF)" />
      </CardContent>
    </Card>
  );
}
