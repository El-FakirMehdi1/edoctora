import { useQuery } from '@tanstack/react-query'
import api from '@/api/api'

export const etapes: Record<string,string> = {
  RESULTATS:'Résultats', MODIFICATION:'Modification des candidatures',
  COMPTES:"Création des comptes",
  INSCRIPTION_LP:"Inscription des admis (LP)", INSCRIPTION_LA:"Inscription liste d’attente (LA)",
  PROPOSITION:'Proposition des sujets', SUJETS:'Publication des sujets', CANDIDATURES:'Candidatures, modifications et confirmation',
  CONVOCATIONS:'Convocations', ENTRETIENS:'Entretiens',
  NOTES:'Évaluations', LP:'Publication LP et autres décisions', LA:'Publication LA',
  CHOIX:'Choix final', DEPOT:'Dépôt des dossiers', INSCRIPTION:'Inscription administrative'
}
export const groupes=[
  ['Proposition et publication des sujets',['PROPOSITION','SUJETS']],
  ['Candidatures',['CANDIDATURES']],
  ['Sélection des candidats',['CONVOCATIONS','ENTRETIENS','NOTES']],
  ['Publication des résultats',['LP','LA']],
  ['Inscription définitive',['CHOIX','DEPOT','INSCRIPTION']],
] as const

export type Periode={id?:number;action:string;dateDebut:string;dateFin:string;heureDebut:string;heureFin:string;etat:string;diffuse:boolean;pour:string}

export function usePeriodes(){
  return useQuery({queryKey:['fenetres'],queryFn:async()=>(await api.get<Periode[]>('/api/campagne')).data,refetchInterval:30000})
}
