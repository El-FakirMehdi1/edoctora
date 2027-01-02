import DocumentsCandidat from '@/components/DocumentsCandidat';
import api from '@/api/api';
import { useQuery } from '@tanstack/react-query';
import type { Candidat } from '@/models/Candidat';
import React, { useState, useEffect } from 'react';
import { CheckCircle, GraduationCap, Inbox, MessageSquare, Save, Undo2, User } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScolariteDossier } from '@/api/scolariteService';
import { StatutBadge } from './CandidatsTable';

interface CandidatDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dossier: ScolariteDossier | null;
  onRecevoir: (dossier: ScolariteDossier) => void;
  onValider: (dossier: ScolariteDossier, valider: boolean) => void;
  onCommenter: (dossier: ScolariteDossier, remarque: string) => void;
  loading?: boolean;
}

const Info: React.FC<{ label: string; value?: string; large?: boolean }> = ({ label, value, large }) => (
  <div className={large ? 'sc-info-large' : undefined}>
    <dt className="sc-info-label">{label}</dt>
    <dd className="sc-info-value">{value || '-'}</dd>
  </div>
);

export const CandidatDetailsDialog: React.FC<CandidatDetailsDialogProps> = ({
  open,
  onOpenChange,
  dossier,
  onRecevoir,
  onValider,
  onCommenter,
  loading = false,
}) => {
  const details = useQuery({
    queryKey: ['scolarite-candidat', dossier?.cne],
    enabled: open && !!dossier?.cne,
    gcTime: 0,
    retry: false,
    queryFn: async () => (await api.get<Candidat>('/api/get-candidat-by-cne/' + encodeURIComponent(dossier.cne))).data
  });
  const [remarque, setRemarque] = useState('');

  useEffect(() => {
    if (dossier) {
      setRemarque(dossier.remarque || '');
    }
  }, [dossier]);

  if (!dossier) return null;

  const dossierRecu = dossier.statut !== 'A_RECEVOIR';
  const validee = dossier.statut === 'VALIDEE';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* [&>button] : la croix de fermeture vient du composant partagé, on la passe en blanc ici seulement */}
      <DialogContent className="sc-dialog sc-dialog-cadre flex flex-col gap-0 p-0 max-w-3xl max-h-[90vh] overflow-hidden [&>button]:text-white [&>button]:opacity-100">
        <div className="sc-dialog-head">
          <DialogTitle className="sc-dialog-title">Dossier d'inscription</DialogTitle>
          <DialogDescription className="sc-dialog-sub text-base text-inherit">
            {dossier.prenom} {dossier.nom}, CNE {dossier.cne}
          </DialogDescription>
        </div>

        <div className="sc-dialog-body">
          <div className="sc-dialog-etat">
            <StatutBadge statut={dossier.statut} />
            {dossier.dateDiposeDossier && <span>Dossier reçu le {dossier.dateDiposeDossier}</span>}
          </div>

          <section className="sc-block">
            <h3 className="sc-block-title"><User className="sc-block-icon" aria-hidden="true" /> Candidat</h3>
            <dl className="sc-infos">
              <Info label="Nom" value={dossier.nom} />
              <Info label="Prénom" value={dossier.prenom} />
              <Info label="CNE" value={dossier.cne} />
              <Info label="Téléphone" value={dossier.telCandidat} />
              <Info label="Email" value={dossier.email} large />
              {details.data && <>
                <Info label="CIN" value={details.data.cin} />
                <Info label="Date de naissance" value={details.data.dateDeNaissance} />
                <Info label="Lieu de naissance" value={details.data.villeDeNaissance} />
                <Info label="Sexe" value={details.data.sexe} />
                <Info label="Adresse" value={details.data.adresse} large />
              </>}
            </dl>
            {details.error && <p role="alert">Informations complémentaires indisponibles.</p>}
            {open && dossier.cne && <DocumentsCandidat key={dossier.cne} cne={dossier.cne} />}
          </section>

          <section className="sc-block">
            <h3 className="sc-block-title"><GraduationCap className="sc-block-icon" aria-hidden="true" /> Sujet accepté</h3>
            <dl className="sc-infos">
              <Info label="Sujet" value={dossier.sujetTitre} large />
              <Info label="Formation doctorale" value={dossier.formationDoctorale} />
              <Info
                label="Directeur de thèse"
                value={
                  dossier.directeurNom && dossier.directeurPrenom
                    ? `${dossier.directeurPrenom} ${dossier.directeurNom}`
                    : undefined
                }
              />
            </dl>
          </section>

          {dossierRecu && (
            <section className="sc-block">
              <h3 className="sc-block-title">
                <MessageSquare className="sc-block-icon" aria-hidden="true" />
                <label htmlFor="sc-remarque">Commentaire</label>
              </h3>
              <textarea
                id="sc-remarque"
                className="sc-input sc-textarea"
                placeholder="Ajoutez un commentaire sur le dossier"
                value={remarque}
                maxLength={255}
                onChange={(e) => setRemarque(e.target.value)}
                aria-describedby="sc-remarque-compteur"
              />
              <div className="sc-comment-foot">
                <span id="sc-remarque-compteur" className="sc-count">{remarque.length}/255 caractères</span>
                <button type="button" className="sc-btn sc-btn-clair" disabled={loading} onClick={() => onCommenter(dossier, remarque)}>
                  <Save className="sc-icon" aria-hidden="true" /> Enregistrer le commentaire
                </button>
              </div>
            </section>
          )}
        </div>

        <div className="sc-dialog-foot">
          <button type="button" className="sc-btn sc-btn-clair" onClick={() => onOpenChange(false)} disabled={loading}>
            Fermer
          </button>
          {!dossierRecu && (
            <button type="button" className="sc-btn" onClick={() => onRecevoir(dossier)} disabled={loading}>
              <Inbox className="sc-icon" aria-hidden="true" /> Recevoir le dossier
            </button>
          )}
          {dossierRecu && !validee && (
            <button type="button" className="sc-btn sc-btn-valider" onClick={() => onValider(dossier, true)} disabled={loading}>
              <CheckCircle className="sc-icon" aria-hidden="true" /> Valider l'inscription
            </button>
          )}
          {validee && (
            <button type="button" className="sc-btn sc-btn-annuler" onClick={() => onValider(dossier, false)} disabled={loading}>
              <Undo2 className="sc-icon" aria-hidden="true" /> Annuler la validation
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CandidatDetailsDialog;
