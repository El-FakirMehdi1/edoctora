import client from './api';

// Les projections CED restent limitées aux champs autorisés par le serveur.
interface LigneCed {
  id: number;
  nom: string;
  prenom: string;
  sujet: string;
}

export interface CandidatureCed extends LigneCed {
  candidatureId: number;
  cne: string;
  email: string;
  telCandidat: string;
  decision: string | null;
}

export interface EvaluationCed extends LigneCed {
  noteDossier: number | null;
  noteEntretien: number | null;
  decision: string;
  publier: boolean;
}

export interface InscritCed extends LigneCed {
  dateDiposeDossier: string;
  remarque: string;
  valider: boolean;
}

const decisions: Record<string, string> = {
  LP: 'Admis', LA: 'En attente',
  REJECT: 'Refusé', NOT_ADMIS: 'Refusé', ABSENT: 'Absent'
};

export function pourTableau<T extends LigneCed>(ligne: T) {
  const { sujet, ...champs } = ligne;
  return { ...champs, candidat: { nom: ligne.nom, prenom: ligne.prenom }, sujet: { titre: sujet } };
}

export function candidature(c: CandidatureCed) {
  const ligne = pourTableau(c);
  return {
    ...ligne,
    id: c.candidatureId,
    candidat: { ...ligne.candidat, cne: c.cne, email: c.email, telCandidat: c.telCandidat },
    decision: c.decision && (decisions[c.decision] ?? c.decision)
  };
}

export function evaluation(e: EvaluationCed) {
  return { ...pourTableau(e), decision: decisions[e.decision] ?? e.decision };
}

const projections = {
  '/api/get-ced-candidats/': candidature,
  '/api/get-ced-resultats/': evaluation,
  '/api/get-ced-inscriptions/': pourTableau<InscritCed>,
};

// Salma attend les objets imbriqués des tableaux. Ne pas demander les entités complètes
// au serveur, qui applique le périmètre du directeur connecté.
export default {
  async get<T>(url: string, config?: Parameters<typeof client.get>[1]) {
    const response = await client.get<T>(url, config);
    const adapter = projections[url as keyof typeof projections];
    if (!adapter) return response;
    const page = response.data as { results?: LigneCed[] };
    if (!Array.isArray(page?.results)) return response;
    return {
      ...response,
      data: { ...page, results: page.results.map(adapter as (ligne: LigneCed) => unknown) } as T
    };
  }
};
