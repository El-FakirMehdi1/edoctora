import { Badge } from '@/components/ui/badge';

export function decisionAdmission(valeur?: string | null) {
  const code = valeur?.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase().replace(/[ -]+/g, '_');
  switch (code) {
    case 'ACCEPTE': case 'ACCEPT': case 'ADMIS': case 'LP':
      return { code: 'LP', libelle: 'Liste principale', couleur: 'bg-emerald-700' };
    case 'LA': case 'ATTENTE': case 'LISTE_ATTENTE':
      return { code: 'LA', libelle: "Liste d’attente", couleur: 'bg-amber-700' };
    case 'REJECT': case 'REFUSE': case 'REJETE':
      return { code: 'REJECT', libelle: 'Refusé', couleur: 'bg-red-700' };
    case 'NOT_ADMIS': case 'NON_ADMIS':
      return { code: 'NOT_ADMIS', libelle: 'Non admis', couleur: 'bg-red-700' };
    case 'ABSENT': case 'ABSENCE':
      return { code: 'ABSENT', libelle: 'Absent', couleur: 'bg-slate-700' };
    case undefined: case '': case 'EN_ATTENTE': case 'EN_COURS': case 'PENDING':
      return { code: 'EN_ATTENTE', libelle: 'En cours', couleur: 'bg-slate-500' };
    default:
      return { code, libelle: valeur ?? 'En cours', couleur: 'bg-slate-600' };
  }
}

export default function DecisionBadge({ decision }: { decision?: string | null }) {
  const { code, libelle, couleur } = decisionAdmission(decision);
  return <Badge className={couleur + ' text-white'}>
    {code === 'LP' || code === 'LA' ? code + ' - ' : ''}{libelle}
  </Badge>;
}
