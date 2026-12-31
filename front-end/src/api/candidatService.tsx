import { apiClient } from './api';
import { Diplome } from '@/models/Diplome';
import { Annexe } from '@/models/Annexe';

export interface CandidatResponse {
  id: number; cne: string; pays: string; nom: string; prenom: string; email: string; cin: string;
  nomCandidatAr: string | undefined; prenomCandidatAr: string | undefined; adresse: string;
  adresseAr: string | undefined; sexe: string; villeDeNaissance: string; villeDeNaissanceAr: string | undefined;
  ville: string; dateDeNaissance: string; typeDeHandiCape: string; academie: string | undefined;
  telCandidat: string; pathCv: string | undefined; pathPhoto: string | undefined;
  etatDossier: number | undefined; situation_familiale: string | undefined; fonctionnaire: string | undefined;
}

export type CandidatFileType = 'photo' | 'cv';

export interface DiplomeResponse {
  id: number; intitule: string; type: string; dateCommission: string; mention: string; pays: string;
  etablissement: string; specialite: string; ville: string; province: string; moyen_generale: number; annexes: Annexe[];
}

export type DiplomeDocumentType = 'DIPLOME' | 'RELEVE';

export interface ResultDTO<T> {
  results: T[]; count?: number; next?: string | null; previous?: string | null;
}

export interface ConfigResponse {
  maxSujetPostuler: number;
  dateDebutPostulerSujetCandidat: string;
  dateFinPostulerSujetCandidat: string;
  dateDebutModifierSujetProf: string;
  dateFinModifierSujetProf: string;
}

export interface NotificationResponse {
  id: number; type?: string, sujet?: { id?: number; titre: string }; sujetTitre?: string; dateCommission?: string; heure?: string; lieu?: string;
  commission?: { dateCommission: string; heure: string; lieu: string; };
}

export interface PostulationResponse {
  id: number;
  sujet?: { id: number; titre: string; professeur?: { nom: string; prenom: string }; formationDoctorale?: { id: number; titre: string; ced?: { titre: string } }; laboratoire?: string; };
  sujetId?: number; sujetTitre?: string; professeurNom?: string; professeurPrenom?: string;
  pathFile?: string; confirmed?: boolean; etat?: string; accepted?: boolean; rejected?: boolean; selected?: boolean;
}

export interface SujetResponse {
  laboId?: number; cedId?: number;
  description?: string;
  id: number; titre?: string; intitule?: string; professeurNom?: string; professeurPrenom?: string;
  professeur?: { id: number; nom: string; prenom: string }; formationDoctoraleTitre?: string;
  formationDoctorale?: { id: number; titre: string; ced?: { titre: string } }; cedTitre?: string; laboratoireTitre?: string; laboratoire?: string;
}

const API_BASE = '/api/candidat';

// --- PROFIL ---
export const getCandidatInfo = async (): Promise<CandidatResponse> => {
  const response = await apiClient.get<CandidatResponse>(`${API_BASE}/info/`);
  return response.data;
};

export const updateCandidatInfo = async (data: Partial<CandidatResponse>): Promise<CandidatResponse> => {
  const response = await apiClient.put<CandidatResponse>(`${API_BASE}/info/`, data);
  return response.data;
};

export const uploadCandidatFile = async (type: CandidatFileType, file: File): Promise<CandidatResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post<CandidatResponse>(`${API_BASE}/info/${type}`, formData);
  return response.data;
};

export const getCandidatFile = async (type: CandidatFileType): Promise<Blob> => {
  const response = await apiClient.get<Blob>(`${API_BASE}/info/${type}/file`, { responseType: 'blob' });
  return response.data;
};

// --- PARCOURS ---
export const getCandidatParcours = async (): Promise<ResultDTO<DiplomeResponse>> => {
  const response = await apiClient.get<ResultDTO<DiplomeResponse>>(`${API_BASE}/parcours/`);
  return response.data;
};

export const addDiplome = async (diplome: Partial<Diplome>): Promise<ResultDTO<DiplomeResponse>> => {
  const response = await apiClient.post<ResultDTO<DiplomeResponse>>(`${API_BASE}/parcours/`, diplome);
  return response.data;
};

export const updateDiplome = async (id: number, diplome: Partial<Diplome>): Promise<DiplomeResponse> => {
  const response = await apiClient.patch<DiplomeResponse>(`${API_BASE}/parcours/${id}/`, diplome);
  return response.data;
};

export const deleteDiplome = async (id: number): Promise<void> => {
  await apiClient.delete(`${API_BASE}/parcours/${id}/`);
};

export const uploadDiplomeFile = async (id: number, type: DiplomeDocumentType, file: File): Promise<Annexe> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post<Annexe>(`${API_BASE}/parcours/${id}/annexes/${type}`, formData);
  return response.data;
};

export const getDiplomeFile = async (id: number, type: DiplomeDocumentType): Promise<Blob> => {
  const response = await apiClient.get<Blob>(`${API_BASE}/parcours/${id}/annexes/${type}`, { responseType: 'blob' });
  return response.data;
};

// --- CONFIGURATION ---
export const getBaseConfig = async (): Promise<ConfigResponse> => {
  const response = await apiClient.get<ConfigResponse>(`${API_BASE}/get-base-config/`);
  return response.data;
};

// --- NOTIFICATIONS ---
export const getCandidatNotifications = async (): Promise<ResultDTO<NotificationResponse>> => {
  const response = await apiClient.get<ResultDTO<NotificationResponse>>(`${API_BASE}/notifications`);
  return response.data;
};

// --- POSTULATIONS ---
export const getCandidatPostulations = async (): Promise<ResultDTO<PostulationResponse>> => {
  const response = await apiClient.get<ResultDTO<PostulationResponse>>(`${API_BASE}/postules/`);
  return response.data;
};

export const createPostulation = async (sujetId: number): Promise<PostulationResponse> => {
  const response = await apiClient.post<PostulationResponse>(`${API_BASE}/postules/`, { sujet: sujetId });
  return response.data;
};

export const deletePostulation = async (id: number): Promise<void> => {
  await apiClient.delete(`${API_BASE}/postules/${id}`);
};

export const confirmPostulations = async (postulationIds: number[]): Promise<ResultDTO<PostulationResponse>> => {
  const response = await apiClient.post<ResultDTO<PostulationResponse>>(`${API_BASE}/postules/confirm`, { postulationIds });
  return response.data;
};

// --- SUJETS ---
export const getPublishedSubjects = async (limit = 10, offset = 0): Promise<ResultDTO<SujetResponse>> => {
  const response = await apiClient.get<ResultDTO<SujetResponse>>(`${API_BASE}/get-published-subjects?limit=${limit}&offset=${offset}`);
  return response.data;
};
export const chooseFinalSujet = async (postulationId: number): Promise<{ message: string }> => {
  const response = await apiClient.post<{ message: string }>(`${API_BASE}/postules/final-choice`, { postulationId });
  return response.data;
};

export default {
  getCandidatInfo, updateCandidatInfo, uploadCandidatFile, getCandidatFile,
  getCandidatParcours, addDiplome, updateDiplome, deleteDiplome, uploadDiplomeFile, getDiplomeFile,
  getBaseConfig, getCandidatNotifications, getCandidatPostulations, createPostulation,
  deletePostulation, confirmPostulations, getPublishedSubjects, chooseFinalSujet
};