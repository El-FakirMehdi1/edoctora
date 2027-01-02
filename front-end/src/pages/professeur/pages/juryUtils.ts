import type { EvaluationRequest } from "@/api/professeurService";
import type { Candidat } from "@/models/Candidat";

export const decisions = {
  LP: "Liste principale",
  LA: "Liste d’attente",
  NOT_ADMIS: "Non admis",
  REJECT: "Rejeté",
  ABSENT: "Absent",
};
export type Decision = NonNullable<EvaluationRequest["decision"]>;
export function decisionLabel(value?: string) {
  return decisions[value as Decision] || value || "En attente";
}
export function nom(person: Partial<Candidat>) {
  return (
    [person.prenom, person.nom].filter(Boolean).join(" ") ||
    [person.prenomCandidatAr, person.nomCandidatAr].filter(Boolean).join(" ") ||
    person.cne
  );
}
export function matches(text: string, query: string) {
  const normalize = (s: string) =>
    s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return normalize(text).includes(normalize(query.trim()));
}
