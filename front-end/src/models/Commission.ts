import { Professeur } from "./Professeur";
import { Sujet } from "./Sujet";


export interface Commission {

   id:number;
   dateCommission:string;
   heure:string; 
   statut?: string;
   valider: boolean;
   lieu:string;
   labo:number; 
   participants:Professeur[];
   sujetsResponsable?: number[];
   sujets: Sujet[];
}