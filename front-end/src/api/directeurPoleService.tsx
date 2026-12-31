import apiClient, { api } from './api';

import { Postuler } from '../models/Postuler';
import { Sujet } from '../models/Sujet';
import { Commission } from '../models/Commission';
import { Inscription } from '../models/Inscription';
import Result from '../models/Result';


// =========================================
// MODELES DU CALENDRIER
// =========================================

export interface DirecteurPoleCalendrier {
    id: number;
    action: string;
    diffuse?: boolean;
    heureDebut?: string;
    heureFin?: string;
    dateDebut: string;
    dateFin: string;
    pour: string;
}

export interface CalendrierRequest {
    action: string;
    heureDebut?: string;
    heureFin?: string;
    dateDebut: string;
    dateFin: string;
    pour: string;
}

export interface PublicationResponse {
    id: number;
    publier: boolean;
    message: string;
}


// =========================================
// MODELES DES RAPPORTS DE COMMISSION
// =========================================

export interface ResultatCommission {
    examinerId: number;
    nomCandidat: string | null;
    prenomCandidat: string | null;
    sujet: string;
    formationDoctorale: string | null;
    noteDossier: number | null;
    noteEntretien: number | null;
    decision: string | null;
    valider: boolean;
    publier: boolean;
}

export interface RapportCommission {
    commissionId: number;
    dateCommission: string;
    heure: string;
    lieu: string;
    statutCommission: string;
    nombreEvaluations: number;
    nombreResultatsValides: number;
    resultatsTousValides: boolean;
    resultats: ResultatCommission[];
}


// =========================================
// NOUVEAUX MODELES DE PUBLICATION LP / LA
// =========================================

export interface FormationPublication {
    id: number;
    titre: string;
    cedId: number;
    cedTitre: string;
}

export interface FiltrePublication {
    cedId: number;
    formationId: number;
    dateDebut: string;
    dateFin: string;
}

export interface ResultatPublication {
    id: number;
    candidatId: number;
    nom: string;
    prenom: string;
    sujet: string;
    decision: string;
    valider: boolean;
    publier: boolean;
}

export interface ApercuPublication {
    nombreEvaluations: number;
    nombreValides: number;
    nombreNonValides: number;
    publicationAutorisee: boolean;
    listePrincipale: ResultatPublication[];
    listeAttente: ResultatPublication[];
}

export interface ReponsePublication {
    message: string;
    nombrePublies: number;
    typeListe: 'LP' | 'LA';
}


// =========================================
// 1. CONSULTER LES CANDIDATS
// =========================================

export const getAllCandidats =
    async (): Promise<Result<Postuler>> => {

        const response = await api.get(
            '/api/get-all-candidats/',
            {}
        );

        return response.data as Result<Postuler>;
    };


// =========================================
// 2. CONSULTER LES SUJETS
// =========================================

export const getAllSujets =
    async (): Promise<Result<Sujet>> => {

        const response = await api.get(
            '/api/get-all-sujets/',
            {}
        );

        return response.data as Result<Sujet>;
    };


// =========================================
// 3. CONSULTER LES COMMISSIONS
// Compatibilite avec le code existant
// =========================================

export const getAllCommissions =
    async (): Promise<Result<Commission>> => {

        const response = await api.get(
            '/api/get-all-commissions/',
            {}
        );

        return response.data as Result<Commission>;
    };


// =========================================
// 4. CONSULTER LES INSCRITS
// =========================================

export const getAllInscriptions =
    async (): Promise<Result<Inscription>> => {

        const response = await api.get(
            '/api/get-all-inscriptions/',
            {}
        );

        return response.data as Result<Inscription>;
    };


// =========================================
// 6. PUBLICATION INDIVIDUELLE D'UN SUJET
// =========================================

interface SujetCatalogue {
    id: number;
    titre: string;
    publie: boolean;
    eligible: boolean;
}

export async function sujetsAPublier() {
    const { data } = await apiClient.get<SujetCatalogue[]>('/api/publication/sujets');
    return data.filter(s => !s.publie && s.eligible);
}

export async function publierSujets(ids: number[]) {
    const { data } = await apiClient.patch<{ nombrePublies: number }>('/api/publier-sujets/', ids);
    return { ...data, message: data.nombrePublies + ' sujet(s) publié(s)' };
}

export function motifPublicationSujet(error: unknown) {
    const { status, data } = (error as {
        response?: { status?: number; data?: { message?: string; detail?: string } }
    })?.response ?? {};
    if (status === 409) {
        const message = data?.message || data?.detail;
        if (message && message.endsWith(': SUJETS')) {
            return 'Publication des sujets fermée. Vérifiez la diffusion et les dates dans Calendrier.';
        }
        return message || 'Conflit de publication. Vérifiez la période, la formation et les candidatures du sujet.';
    }
    if (status === 403) return 'Cette action est réservée au directeur du Pôle.';
    if (status === 404) return 'Ce sujet est introuvable. Actualisez la liste.';
    return 'Impossible de modifier la publication du sujet.';
}

export const changerPublicationSujet = async (

    id: Sujet['id'],

    publier: boolean

): Promise<PublicationResponse> => {

    const response =
        await apiClient.patch<PublicationResponse>(
            `/api/publier-sujets/${id}/?publier=${publier}`,
            null
        );

    return response.data;
};


// =========================================
// 7. UTILITAIRE : PARAMETRES DE PUBLICATION
// =========================================

const parametresPublication = (
    filtre: FiltrePublication
): string => {

    return new URLSearchParams({

        cedId: String(filtre.cedId),

        formationId: String(filtre.formationId),

        dateDebut: filtre.dateDebut,

        dateFin: filtre.dateFin

    }).toString();
};


// =========================================
// 8. RECUPERER LES FORMATIONS DISPONIBLES
// =========================================

export const getFormationsPublication =
    async (): Promise<FormationPublication[]> => {

        const response =
            await apiClient.get<FormationPublication[]>(

                '/api/pole/publication/formations'

            );

        return response.data;
    };


// =========================================
// 9. CONSULTER L'APERCU DES LISTES LP ET LA
// =========================================

export const getApercuPublication =
    async (

        filtre: FiltrePublication

    ): Promise<ApercuPublication> => {

        const parametres =
            parametresPublication(filtre);

        const response =
            await apiClient.get<ApercuPublication>(

                `/api/pole/publication/apercu?${parametres}`

            );

        return response.data;
    };


// =========================================
const publierListe = async (typeListe: 'LP' | 'LA', ids: number[]): Promise<ReponsePublication> => {
    const { data } = await apiClient.post<{ nombrePublies: number }>(
        '/api/flux/publication/' + typeListe, ids
    );
    return { ...data, typeListe, message: data.nombrePublies + ' publication(s)' };
};

export const publierListePrincipale = (ids: number[]) => publierListe('LP', ids);
export const publierListeAttente = (ids: number[]) => publierListe('LA', ids);

// 12. GESTION DU CALENDRIER
// =========================================

// Consulter le calendrier

export const getBrouillons = async () =>
    (await apiClient.get<DirecteurPoleCalendrier[]>('/api/pole/periodes')).data;

export const diffuserCalendrier = async () => {
    await apiClient.post('/api/pole/periodes/diffuser');
};

export const getCalendrier =
    async (): Promise<DirecteurPoleCalendrier[]> => {

        const response =
            await apiClient.get<DirecteurPoleCalendrier[]>(

                '/api/professeur/calendrier'

            );

        return response.data;
    };


// Ajouter une periode

export const ajouterCalendrier = async (

    calendrier: CalendrierRequest

): Promise<DirecteurPoleCalendrier> => {

    const response =
        await apiClient.post<DirecteurPoleCalendrier>(

            '/api/professeur/calendrier',

            calendrier
        );

    return response.data;
};


// Modifier une periode

export const modifierCalendrier = async (

    id: number,

    calendrier: CalendrierRequest

): Promise<DirecteurPoleCalendrier> => {

    const response =
        await apiClient.put<DirecteurPoleCalendrier>(

            `/api/professeur/calendrier/${id}`,

            calendrier
        );

    return response.data;
};


// Supprimer une periode

export const supprimerCalendrier = async (

    id: number

): Promise<void> => {

    await apiClient.delete(

        `/api/professeur/calendrier/${id}`

    );
};


// =========================================
// 13. UTILITAIRE DE TELECHARGEMENT
// =========================================

const telechargerFichier = (

    fichier: Blob,

    nomFichier: string

): void => {

    const url = URL.createObjectURL(fichier);

    const lien = document.createElement('a');

    lien.href = url;

    lien.download = nomFichier;

    document.body.appendChild(lien);

    lien.click();

    lien.remove();

    setTimeout(() => {

        URL.revokeObjectURL(url);

    }, 1000);
};


// =========================================
// 14. TELECHARGER LE RAPPORT D'INSCRIPTION
// =========================================

export const telechargerRapportInscription =
    async (): Promise<void> => {

        const response =
            await apiClient.get<Blob>(

                '/api/download-pole-registration-report/',

                {
                    responseType: 'blob'
                }
            );

        telechargerFichier(

            response.data,

            'rapport-inscriptions-pole.csv'
        );
    };


// =========================================
// 15. CONSULTER TOUS LES RAPPORTS
// DES COMMISSIONS
// =========================================

export const getRapportsCommissions =
    async (): Promise<RapportCommission[]> => {

        const response =
            await apiClient.get<RapportCommission[]>(

                '/api/pole/rapports-commissions'

            );

        return response.data;
    };


// =========================================
// 16. CONSULTER UN RAPPORT DE COMMISSION
// =========================================

export const getRapportCommission = async (

    commissionId: number

): Promise<RapportCommission> => {

    const response =
        await apiClient.get<RapportCommission>(

            `/api/pole/rapports-commissions/${commissionId}`

        );

    return response.data;
};


// =========================================
// 17. TELECHARGER LE RAPPORT PDF
// D'UNE COMMISSION
// =========================================

export const telechargerRapportCommissionPdf =
    async (

        commissionId: number

    ): Promise<void> => {

        const response =
            await apiClient.get<Blob>(

                `/api/pole/rapports-commissions/${commissionId}/pdf`,

                {
                    responseType: 'blob'
                }
            );

        telechargerFichier(

            response.data,

            `Rapport-Commission-${commissionId}.pdf`
        );
    };


// =========================================
// 18. PV GLOBAL DES COMMISSIONS
// =========================================

export type CategorieDecisionPv =
    | 'LP'
    | 'LA'
    | 'REFUSE'
    | 'NON_DECIDEE'
    | 'AUTRE';

export interface CompteursPvGlobal {
    commissions: number;
    evaluations: number;
    admisLp: number;
    listeAttente: number;
    refuses: number;
    nonDecidees: number;
}

export interface CommissionPvGlobal {
    commissionId: number;
    dateCommission: string | null;
    heure: string | null;
    lieu: string | null;
    statut: string | null;
    laboratoireId: number | null;
    laboratoire: string | null;
    cedId: number | null;
    ced: string | null;
    nombreEvaluations: number;
}

export interface LignePvGlobal {
    examinerId: number;
    commissionId: number;
    cedId: number | null;
    ced: string | null;
    laboratoireId: number | null;
    laboratoire: string | null;
    sujet: string | null;
    formationDoctorale: string | null;
    professeurEncadrant: string | null;
    candidat: string | null;
    decision: string | null;
    categorieDecision: CategorieDecisionPv;
    incoherenceCed: boolean;
}

export interface PvGlobal {
    compteurs: CompteursPvGlobal;
    commissions: CommissionPvGlobal[];
    lignes: LignePvGlobal[];
    ceds: { id: number; titre: string }[];
    laboratoires: { id: number; nom: string; cedId: number | null }[];
    incoherences: string[];
}

export const getPvGlobal =
    async (): Promise<PvGlobal> => {

        const response =
            await apiClient.get<PvGlobal>(
                '/api/pole/pv-global'
            );

        return response.data;
    };


// =========================================
// 19. TELECHARGER LE PV GLOBAL (PDF)
// Toujours complet, indépendamment des filtres
// =========================================

export const telechargerPvGlobalPdf =
    async (): Promise<void> => {

        const response =
            await apiClient.get<Blob>(
                '/api/pole/pv-global/pdf',
                {
                    responseType: 'blob'
                }
            );

        telechargerFichier(
            response.data,
            'PV-global-commissions.pdf'
        );
    };


// =========================================
// EXPORT DU SERVICE DIRECTEUR DE POLE
// =========================================

const directeurPoleService = {

    // Consultation

    getAllCandidats,

    getAllSujets,

    getAllCommissions,

    getAllInscriptions,


    // Publication des sujets



    sujetsAPublier,
    publierSujets,
    changerPublicationSujet,


    // Publication des resultats LP / LA

    getFormationsPublication,

    getApercuPublication,

    publierListePrincipale,

    publierListeAttente,


    // Calendrier

    getCalendrier,
    getBrouillons,
    diffuserCalendrier,

    ajouterCalendrier,

    modifierCalendrier,

    supprimerCalendrier,


    // Rapport d'inscription

    telechargerRapportInscription,


    // Rapports des commissions

    getRapportsCommissions,

    getRapportCommission,

    telechargerRapportCommissionPdf,


    // PV global

    getPvGlobal,

    telechargerPvGlobalPdf

};

export default directeurPoleService;
