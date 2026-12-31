export type Fiche = {
  id:number; titre:string; description:string; profId:number; professeur:string
  laboId:number; laboratoire:string; cedId:number; ced:string; formationId:number
  formation:string; dateDepot:string|null; publie:boolean; eligible:boolean
}
export type Ligne = { id:number; sujet:Fiche; candidat?:string; candidatId?:number; publie:boolean; eligible:boolean; datePublication?:string; decision?:string; dossier?:number; entretien?:number; etat?:string; commission?:number }
export function erreur(e:unknown){
  const r=(e as {response?:{data?:{message?:string};status:number}})?.response
  return r?.data?.message || (r?.status===403?'Accès refusé.':'Opération impossible. Vérifiez les droits et le calendrier.')
}
