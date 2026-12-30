import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BookOpen, CalendarDays, CheckCircle, FileText, Loader2, Lock, Plus, Send, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input'; (à remettre avec le champ projet de thèse)
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  getCandidatPostulations, 
  deletePostulation,
  confirmPostulations,
  getBaseConfig,
  getPeriodeMessage,
  getErrorMessage,
  ConfigResponse,
  PostulationResponse
} from '@/api/candidatService';

interface SelectedSujet {
  id: number;
  postulerId?: number;
  titre: string;
  professeur: {
    nom: string;
    prenom: string;
  };
  formationDoctorale: {
    titre: string;
    ced: {
      titre: string;
    };
  };
  laboratoire: string;
  pathFile?: string;
  confirmed?: boolean;
}

const SujetsChoisisPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isConfirming, setIsConfirming] = useState(false);
  const [selectedSujets, setSelectedSujets] = useState<SelectedSujet[]>([]);
  const [maxSujets, setMaxSujets] = useState(3);
  const [config, setConfig] = useState<ConfigResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Fetch configuration for max subjects
        try {
          const config = await getBaseConfig();
          setConfig(config);
          setMaxSujets(config.max_sujet_postuler || 3);
        } catch (configErr) {
          console.error('Error fetching config:', configErr);
        }

        // Fetch candidate's existing postulations
        const postulationsResponse = await getCandidatPostulations();
        const postulations = postulationsResponse.results || [];
        
        // Map postulations to selected sujets
        const selectedFromApi: SelectedSujet[] = postulations.map((p: PostulationResponse) => ({
          id: p.sujet?.id || p.sujetId || 0,
          postulerId: p.id,
          titre: p.sujet?.titre || p.sujetTitre || '',
          professeur: {
            nom: p.sujet?.professeur?.nom || p.professeurNom || '',
            prenom: p.sujet?.professeur?.prenom || p.professeurPrenom || ''
          },
          formationDoctorale: {
            titre: p.sujet?.formationDoctorale?.titre || '',
            ced: { titre: p.sujet?.formationDoctorale?.ced?.titre || '' }
          },
          laboratoire: p.sujet?.laboratoire || '',
          pathFile: p.pathFile,
          confirmed: p.confirmed
        }));
        setSelectedSujets(selectedFromApi);

      } catch (err: unknown) {
        console.error('Error fetching postulations:', err);
        setError(getErrorMessage(err, 'Impossible de charger vos candidatures.'));
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleRemoveSujet = async (sujetId: number) => {
    const sujet = selectedSujets.find(s => s.id === sujetId);
    
    setError(null);

    if (sujet?.postulerId) {
      try {
        await deletePostulation(sujet.postulerId);
        setSelectedSujets(prev => prev.filter(s => s.id !== sujetId));
        setSuccessMessage('Candidature supprimée avec succès.');
        setTimeout(() => setSuccessMessage(null), 3000);
      } catch (err: unknown) {
        console.error('Error deleting postulation:', err);
        setError(getErrorMessage(err, 'Impossible de supprimer cette candidature.'));
      }
    } else {
      setSelectedSujets(prev => prev.filter(s => s.id !== sujetId));
    }
  };

  const handleConfirmSelection = async () => {
    setShowConfirmDialog(false);
    setIsConfirming(true);
    setError(null);
    setSuccessMessage(null);

    try {
      // Get all unconfirmed postulation IDs
      const unconfirmedPostulationIds = selectedSujets
        .filter(s => s.postulerId && !s.confirmed)
        .map(s => s.postulerId as number);

      if (unconfirmedPostulationIds.length === 0) {
        setError('Aucun sujet à confirmer.');
        setIsConfirming(false);
        return;
      }

      await confirmPostulations(unconfirmedPostulationIds);
      
      // Update local state to mark all as confirmed
      setSelectedSujets(prev => prev.map(s => ({ ...s, confirmed: true })));
      setSuccessMessage('Vos candidatures ont été confirmées avec succès ! Vous recevrez une notification pour les prochaines étapes.');
    } catch (err: unknown) {
      console.error('Error confirming postulations:', err);
      setError(getErrorMessage(err, 'Impossible de confirmer vos candidatures. Veuillez réessayer.'));
    } finally {
      setIsConfirming(false);
    }
  };

  const isOpen = config?.candidature_ouverte === true;
  const isParcoursComplet = config?.parcours_complet === true;
  const hasUnconfirmedSujets = selectedSujets.some(s => !s.confirmed);
  const allConfirmed = selectedSujets.length > 0 && selectedSujets.every(s => s.confirmed);

  if (isLoading) {
    return <div className="cd-loading" role="status"><Loader2 className="cd-spin" /> Chargement de vos candidatures...</div>;
  }

  return (
    <div className="cd-page">
      <div className="cd-head">
        <div>
          <h2 className="cd-title">Sujets choisis</h2>
          <p className="cd-lead">{selectedSujets.length} sujet(s) sur {maxSujets}. Confirmez vos choix pour envoyer vos candidatures.</p>
        </div>
        {allConfirmed && <span className="cd-tag cd-tag-ok"><CheckCircle className="cd-tag-icon" /> Tous confirmés</span>}
      </div>

      <div className={isOpen ? 'cd-note cd-note-ok' : 'cd-note cd-note-error'}>
        {isOpen ? <CalendarDays className="cd-note-icon" /> : <Lock className="cd-note-icon" />}
        <p>{getPeriodeMessage(config)}{config && !isOpen && ' Vos choix ne sont pas modifiables.'}</p>
      </div>

      {config && !isParcoursComplet && (
        <div className="cd-note cd-note-warn">
          <AlertCircle className="cd-note-icon" />
          <p>
            Votre parcours est incomplet : vous ne pouvez pas confirmer vos choix.{' '}
            <Link to="/candidat-dashboard/parcours" className="cd-link">Compléter mon parcours</Link>
          </p>
        </div>
      )}

      {error && <div className="cd-note cd-note-error" role="alert"><AlertCircle className="cd-note-icon" /><p>{error}</p></div>}
      {successMessage && <div className="cd-note cd-note-ok" role="status"><CheckCircle className="cd-note-icon" /><p>{successMessage}</p></div>}

      {/* Un emplacement par choix possible */}
      <div className="cd-grid cd-slots">
        {Array.from({ length: Math.max(maxSujets, selectedSujets.length) }).map((_, index) => {
          const sujet = selectedSujets[index];
          if (!sujet) {
            return (
              <div key={`libre-${index}`} className="cd-slot cd-slot-vide">
                <p>Emplacement {index + 1} libre</p>
                {isOpen && (
                  <Link to="/candidat-dashboard/postuler" className="cd-link cd-actions"><Plus className="cd-icon" /> Choisir un sujet</Link>
                )}
              </div>
            );
          }
          return (
            <article key={sujet.id} className="cd-slot cd-tilt">
              <span className="cd-slot-num cd-plan-2">{index + 1}</span>
              <h3 className="cd-sujet-title cd-plan-1">{sujet.titre}</h3>
              <p className="cd-meta"><User className="cd-icon" /> {sujet.professeur.prenom} {sujet.professeur.nom}</p>
              {sujet.formationDoctorale.titre && <p className="cd-meta"><BookOpen className="cd-icon" /> {sujet.formationDoctorale.titre}</p>}
              {sujet.pathFile && <p className="cd-meta"><FileText className="cd-icon" /> Projet de thèse : {sujet.pathFile}</p>}
              {sujet.confirmed
                ? <span className="cd-tag cd-tag-ok"><CheckCircle className="cd-tag-icon" /> Confirmé</span>
                : <span className="cd-tag cd-tag-warn"><AlertCircle className="cd-tag-icon" /> À confirmer</span>}
              {/* Projet de thèse : à remettre quand l'envoi existe
              {!sujet.confirmed && (
                <Input type="file" accept="application/pdf" />
              )}
              */}
              <div className="cd-sujet-foot cd-plan-1">
                <Button variant="outline" size="sm" disabled={!isOpen} onClick={() => handleRemoveSujet(sujet.id)}>
                  {isOpen ? <Trash2 className="cd-icon" /> : <Lock className="cd-icon" />} Retirer
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Confirmation */}
      {hasUnconfirmedSujets && (
        <section className="cd-card cd-head">
          <div>
            <h3 className="cd-card-title">Confirmer mes choix</h3>
            <p className="cd-card-desc">Vous pourrez encore les modifier jusqu'à la fermeture des candidatures.</p>
          </div>
          <Button size="lg" onClick={() => setShowConfirmDialog(true)} disabled={isConfirming || !isOpen || !isParcoursComplet}>
            {isConfirming ? <Loader2 className="cd-icon animate-spin" /> : <Send className="cd-icon" />}
            {isConfirming ? 'Confirmation...' : 'Confirmer mes choix'}
          </Button>
        </section>
      )}

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="cd-dialog">
          <DialogHeader>
            <DialogTitle>Confirmer vos choix</DialogTitle>
            <DialogDescription>
              Vous pourrez encore les modifier jusqu'à la fermeture des candidatures.
            </DialogDescription>
          </DialogHeader>
          <ul className="cd-choice-list">
            {selectedSujets.filter(s => !s.confirmed).map((sujet) => (
              <li key={sujet.id} className="cd-choice-item"><CheckCircle className="cd-icon" /> {sujet.titre}</li>
            ))}
          </ul>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>Annuler</Button>
            <Button onClick={handleConfirmSelection}><Send className="cd-icon" /> Confirmer mes choix</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SujetsChoisisPage;
