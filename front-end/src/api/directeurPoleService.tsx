import apiClient, { api } from './api';

import { Postuler } from '../models/Postuler';
import { Sujet } from '../models/Sujet';
import { Commission } from '../models/Commission';
import { Inscription } from '../models/Inscription';
import Result from '../models/Result';

// Modèle du calendrier

export interface DirecteurPoleCalendrier {
  id: number;
  action: string;
  dateDebut: string;
  dateFin: string;
  pour: string;
}

// Données utilisées pour ajouter ou modifier une période

export interface CalendrierRequest {
  action: string;
  dateDebut: string;
  dateFin: string;
  pour: string;
}

// 1. Consulter les candidats

export const getAllCandidats = async (): Promise<Result<Postuler>> => {

  const response = await api.get('/api/get-all-candidats/', {});

  return response.data as Result<Postuler>;
};

// 2. Consulter les sujets

export const getAllSujets = async (): Promise<Result<Sujet>> => {

  const response = await api.get('/api/get-all-sujets/', {});

  return response.data as Result<Sujet>;
};

// Consulter les commissions - compatibilité existante

export const getAllCommissions = async (): Promise<Result<Commission>> => {

  const response = await api.get('/api/get-all-commissions/', {});

  return response.data as Result<Commission>;
};

// 3. Consulter les inscrits

export const getAllInscriptions = async (): Promise<Result<Inscription>> => {

  const response = await api.get('/api/get-all-inscriptions/', {});

  return response.data as Result<Inscription>;
};

// Publication des sujets - fonctionnalité existante

export const publierSujets = async (): Promise<{ message: string }> => {

  const response = await api.patch('/api/publier-sujets/', {}, {});

  return response.data as { message: string };
};

// 4. Publier la liste d'attente

export const publierListeAttente = async (): Promise<{ message: string }> => {

  const response = await api.post('/api/publier-liste-attente/', {}, {});

  return response.data as { message: string };
};

// 5. Publier la liste principale

export const publierListePrincipale = async (): Promise<{ message: string }> => {

  const response = await api.post('/api/publier-liste-principale/', {}, {});

  return response.data as { message: string };
};

// =========================================
// GESTION DU CALENDRIER - CRUD
// =========================================

// Consulter le calendrier

export const getCalendrier = async (): Promise<DirecteurPoleCalendrier[]> => {

  const response = await apiClient.get<DirecteurPoleCalendrier[]>(
      '/api/professeur/calendrier'
  );

  return response.data;
};

// Ajouter une période

export const ajouterCalendrier = async (
    calendrier: CalendrierRequest
): Promise<DirecteurPoleCalendrier> => {

  const response = await apiClient.post<DirecteurPoleCalendrier>(
      '/api/professeur/calendrier',
      calendrier
  );

  return response.data;
};

// Modifier une période

export const modifierCalendrier = async (
    id: number,
    calendrier: CalendrierRequest
): Promise<DirecteurPoleCalendrier> => {

  const response = await apiClient.put<DirecteurPoleCalendrier>(
      `/api/professeur/calendrier/${id}`,
      calendrier
  );

  return response.data;
};

// Supprimer une période

export const supprimerCalendrier = async (
    id: number
): Promise<void> => {

  await apiClient.delete(
      `/api/professeur/calendrier/${id}`
  );
};

// Télécharger le rapport d'inscription

export const telechargerRapportInscription = async (): Promise<void> => {

  const response = await apiClient.get<Blob>(
      '/api/download-pole-registration-report/',
      {
        responseType: 'blob'
      }
  );

  const url = URL.createObjectURL(response.data);

  const lien = document.createElement('a');

  lien.href = url;
  lien.download = 'rapport-inscriptions-pole.csv';

  document.body.appendChild(lien);
  lien.click();
  lien.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Export du service

const directeurPoleService = {

  getAllCandidats,

  getAllSujets,

  getAllCommissions,

  getAllInscriptions,

  publierSujets,

  publierListeAttente,

  publierListePrincipale,

  getCalendrier,

  ajouterCalendrier,

  modifierCalendrier,

  supprimerCalendrier,

  telechargerRapportInscription

};

export default directeurPoleService;