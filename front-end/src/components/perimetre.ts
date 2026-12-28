import type { Fiche } from './Publication'

export const niveaux = [
  ['cedId','ced','CED'],
  ['laboId','laboratoire','Laboratoire'],
  ['profId','professeur','Professeur'],
  ['id','titre','Sujet'],
  ['formationId','formation','Formation doctorale'],
] as const
export type Choix = Partial<Record<typeof niveaux[number][0], string>>
export type AcademicSubject = Partial<Pick<Fiche,'id'|'titre'|'ced'|'cedId'|'profId'|'professeur'|'laboId'|'laboratoire'|'formationId'|'formation'>>
export type Branche = { sujet: AcademicSubject }

export function correspond({sujet}: Branche, choix: Choix) {
  return niveaux.every(([id]) => !choix[id] || String(sujet[id]) === choix[id])
}
