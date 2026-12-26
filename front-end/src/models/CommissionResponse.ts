import type { Sujet } from './Sujet';
export interface CommissionResponse {
  id: number;
  dateCommission: string;
  heure: string;
  statut?: string;
  valider: boolean;
  lieu: string;
  labo: number;
  participants: unknown[];
  sujets: Sujet[];
}