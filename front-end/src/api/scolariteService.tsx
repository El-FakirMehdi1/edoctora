import { api } from './api';
import Result from '../models/Result';

// Une ligne de la page Scolarité : un candidat accepté pour un sujet
export interface ScolariteDossier {
  candidatId: number;
  cne: string;
  nom: string;
  prenom: string;
  email: string;
  telCandidat?: string;
  sujetId: number;
  sujetTitre: string;
  formationDoctorale?: string;
  directeurNom?: string;
  directeurPrenom?: string;
  inscriptionId?: number;
  dateDiposeDossier?: string;
  valider?: boolean;
  remarque?: string;
  statut: 'A_RECEVOIR' | 'RECU' | 'VALIDEE';
}

// GET /api/scolarite/dossiers/
export const getDossiers = async (): Promise<Result<ScolariteDossier>> => {
  const response = await api.get('/api/scolarite/dossiers/', {});
  return response.data as Result<ScolariteDossier>;
};

// 1. Recevoir le dossier
export const recevoirDossier = async (candidatId: number, sujetId: number): Promise<ScolariteDossier> => {
  const response = await api.post('/api/scolarite/dossiers/recevoir/', { candidatId, sujetId }, {});
  return response.data as ScolariteDossier;
};

// 2. Valider l'inscription (ou annuler la validation)
export const validerInscription = async (inscriptionId: number, valider: boolean): Promise<ScolariteDossier> => {
  const response = await api.patch(`/api/scolarite/inscriptions/${inscriptionId}/valider/`, { valider }, {});
  return response.data as ScolariteDossier;
};

// 3. Commenter le dossier
export const commenterDossier = async (inscriptionId: number, remarque: string): Promise<ScolariteDossier> => {
  const response = await api.patch(`/api/scolarite/inscriptions/${inscriptionId}/commentaire/`, { remarque }, {});
  return response.data as ScolariteDossier;
};

export default { getDossiers, recevoirDossier, validerInscription, commenterDossier };
