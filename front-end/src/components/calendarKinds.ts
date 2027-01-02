const groups = [
  ['Sujets', ['SUJETS', 'PROPOSITION']],
  ['Candidatures', ['CANDIDATURES', 'COMPTES', 'MODIFICATION']],
  ['Sélection', ['CONVOCATIONS', 'ENTRETIENS']],
  ['Évaluations', ['NOTES']],
  ['Résultats', ['LP', 'LA', 'RESULTATS']],
  ['Inscriptions', ['CHOIX', 'DEPOT', 'INSCRIPTION', 'INSCRIPTION_LA', 'INSCRIPTION_LP']],
] as const
export const kindOf = (code: string) =>
  groups.find(([, keys]) => keys.some((k) => k === code))?.[0] || 'Autres'
