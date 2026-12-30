import React, { useState, useEffect } from 'react';
import { CheckCircle, Inbox, User, GraduationCap, MessageSquare, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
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

const Info: React.FC<{ label: string; value?: string }> = ({ label, value }) => (
  <div>
    <Label className="text-sm font-medium text-gray-500">{label}</Label>
    <div className="text-base">{value || '-'}</div>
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
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <FileText className="w-6 h-6" />
            Dossier d'inscription
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="bg-gray-50 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200 flex items-center gap-2">
              <User className="w-5 h-5" />
              Candidat
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Info label="CNE" value={dossier.cne} />
              <Info label="Email" value={dossier.email} />
              <Info label="Nom" value={dossier.nom} />
              <Info label="Prénom" value={dossier.prenom} />
              <Info label="Téléphone" value={dossier.telCandidat} />
            </div>
          </div>

          <div className="bg-blue-50 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 pb-2 border-b border-blue-200 flex items-center gap-2">
              <GraduationCap className="w-5 h-5" />
              Sujet accepté
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Info label="Sujet" value={dossier.sujetTitre} />
              </div>
              <Info label="Formation doctorale" value={dossier.formationDoctorale} />
              <Info
                label="Directeur de thèse"
                value={
                  dossier.directeurNom && dossier.directeurPrenom
                    ? `${dossier.directeurPrenom} ${dossier.directeurNom}`
                    : undefined
                }
              />
            </div>
          </div>

          <div className="bg-gray-100 p-4 rounded-lg flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium text-gray-500">État de l'inscription</Label>
              <div className="mt-1">
                <StatutBadge statut={dossier.statut} />
              </div>
              {dossier.dateDiposeDossier && (
                <div className="text-sm text-gray-500 mt-2">Dossier reçu le {dossier.dateDiposeDossier}</div>
              )}
            </div>
          </div>

          {dossierRecu && (
            <div className="bg-gray-50 p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200 flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Commentaire
              </h3>
              <Textarea
                placeholder="Ajoutez un commentaire sur le dossier..."
                value={remarque}
                maxLength={255}
                onChange={(e) => setRemarque(e.target.value)}
                className="w-full"
              />
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs text-gray-500">{remarque.length}/255</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  onClick={() => onCommenter(dossier, remarque)}
                >
                  Enregistrer le commentaire
                </Button>
              </div>
            </div>
          )}
        </div>

        <Separator />

        <DialogFooter className="flex flex-col sm:flex-row gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Fermer
          </Button>
          {!dossierRecu && (
            <Button onClick={() => onRecevoir(dossier)} disabled={loading} className="flex items-center gap-2">
              <Inbox className="w-4 h-4" />
              Recevoir le dossier
            </Button>
          )}
          {dossierRecu && !validee && (
            <Button
              onClick={() => onValider(dossier, true)}
              disabled={loading}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="w-4 h-4" />
              Valider l'inscription
            </Button>
          )}
          {validee && (
            <Button variant="destructive" onClick={() => onValider(dossier, false)} disabled={loading}>
              Annuler la validation
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CandidatDetailsDialog;
