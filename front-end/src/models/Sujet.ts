import { FormationDoctorale } from "./FormationDoctorale";
import { Professeur } from "./Professeur";


export interface Sujet {
    
    id: number;
    cedId?: number;
    cedTitre?: string;
    laboId?: number;
    laboratoire?: string;
    professeur: Professeur;
    coDirecteur: Professeur | null;
    titre: string;
    description: string;
    formationDoctorale: FormationDoctorale;
    publier: boolean;   

}