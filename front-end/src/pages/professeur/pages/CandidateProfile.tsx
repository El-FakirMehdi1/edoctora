import { useQuery } from '@tanstack/react-query';
import { FileText, GraduationCap, UserRound } from 'lucide-react';
import api from '@/api/api';
import DocumentsCandidat from '@/components/DocumentsCandidat';
import { Button } from '@/components/ui/button';
import type { CandidatResponse } from '@/models/CandidatResponse';
import type { Diplome } from '@/models/Diplome';

const formatDate = (date?: string) => date
  ? date.slice(0, 10).split('-').reverse().join('/')
  : null;

export default function CandidateProfile({ cne }: { cne: string }) {
  const dossier = useQuery({
    queryKey: ['professeur', 'dossier', cne],
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      const id = encodeURIComponent(cne);
      const [person, studies] = await Promise.all([
        api.get<CandidatResponse>('/api/get-candidat-by-cne/' + id),
        api.get<{ results: Diplome[] }>('/api/get-candidat-diplome-by-cne/' + id),
      ]);
      return { person: person.data, studies: studies.data.results };
    },
  });

  if (dossier.isPending) return <p role="status">Chargement du dossier…</p>;
  if (dossier.isError) return (
    <div role="alert" className="space-y-3">
      <p>Impossible de charger le dossier de ce candidat.</p>
      <Button variant="outline" onClick={() => dossier.refetch()}>Réessayer</Button>
    </div>
  );

  const { person, studies } = dossier.data;
  const details = [
    ['CNE', person.cne], ['CIN', person.cin],
    ['Nom en arabe', [person.prenomCandidatAr, person.nomCandidatAr].filter(Boolean).join(' ')],
    ['Date de naissance', formatDate(person.dateDeNaissance)],
    ['Lieu de naissance', [person.villeDeNaissance, person.villeDeNaissanceAr].filter(Boolean).join(' · ')],
    ['Ville', person.ville], ['Pays', person.pays], ['Académie', person.academie],
    ['E-mail', person.email], ['Téléphone', person.telCandidat],
    ['Adresse', person.adresse], ['Adresse en arabe', person.adresseAr],
    ['Fonctionnaire', person.fonctionnaire], ['Situation familiale', person.situation_familiale],
    ['Sexe', person.sexe], ['Handicap déclaré', person.typeDeHandiCape],
    ['Commentaire de la scolarité', person.commentaireScolarite],
  ];

  return (
    <div className="space-y-5 text-sm">
      <section>
        <h3 className="mb-3 flex items-center gap-2 font-sans text-base font-semibold">
          <GraduationCap className="h-5 w-5 text-primary" /> Parcours et moyennes
        </h3>
        {!studies.length && <p className="text-muted-foreground">Aucun diplôme renseigné.</p>}
        <ol className="space-y-2">
          {[...studies].sort((a, b) => (b.dateCommission ?? '').localeCompare(a.dateCommission ?? '')).map(d => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
              <div className="min-w-0 flex-1 basis-48 break-words">
                <p className="text-xs font-semibold text-primary">{[d.type, formatDate(d.dateCommission)].filter(Boolean).join(' · ')}</p>
                <p className="my-1 font-semibold">{d.intitule}</p>
                <p className="text-slate-600">{[d.specialite, d.etablissement, d.ville, d.province !== d.ville && d.province, d.pays].filter(Boolean).join(' · ')}</p>
                {d.mention && <p className="mt-1 text-slate-600">Mention {d.mention}</p>}
              </div>
              <div className="rounded-lg bg-blue-50 px-3 py-2 text-center font-semibold text-primary">
                {d.moyen_generale == null ? 'Moyenne non renseignée' : (
                  <><span className="text-lg tabular-nums">{d.moyen_generale.toLocaleString('fr-FR')}</span> / 20</>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h3 className="flex items-center gap-2 font-sans text-base font-semibold">
          <FileText className="h-4 w-4 text-primary" /> Documents et relevés de notes
        </h3>
        <DocumentsCandidat cne={cne} />
      </section>
      <details className="rounded-xl border bg-white p-4" open>
        <summary className="cursor-pointer font-semibold">
          <UserRound className="mx-2 inline h-4 w-4 text-primary" /> Informations personnelles
        </summary>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {details.filter(([, value]) => value != null && value !== '').map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-1 [overflow-wrap:anywhere]" dir="auto">{String(value)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
