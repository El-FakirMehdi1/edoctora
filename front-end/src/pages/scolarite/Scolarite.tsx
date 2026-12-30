import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  FileCheck,
  CheckCircle,
  Inbox,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Toaster } from '@/components/ui/toaster';
import Header from '@/components/layout/Header';
import { CandidatsTable, CandidatDetailsDialog } from './components';
import { StatCard } from './components/StatCard';
import scolariteService, { ScolariteDossier } from '@/api/scolariteService';
import './scolarite-theme.css';

const PAR_PAGE = 10;

const Scolarite: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [page, setPage] = useState(1);
  const { toast } = useToast();

  const [dossiers, setDossiers] = useState<ScolariteDossier[]>([]);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedDossier, setSelectedDossier] = useState<ScolariteDossier | null>(null);

  const fetchDossiers = async () => {
    setLoading(true);
    try {
      const result = await scolariteService.getDossiers();
      setDossiers(result.results || []);
    } catch (error) {
      console.error('Error fetching dossiers:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors du chargement des dossiers",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDossiers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // index.html (partagé) n'a pas de balise viewport : sans elle, un téléphone affiche la version ordinateur.
  // On l'ajoute pour cette page, et on remet la largeur par défaut (980) en partant.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1';
    document.head.appendChild(meta);
    return () => {
      meta.content = 'width=980';
    };
  }, []);

  const handleViewDetails = (dossier: ScolariteDossier) => {
    setSelectedDossier(dossier);
    setIsDetailsDialogOpen(true);
  };

  // Met à jour la ligne dans la liste et dans la fenêtre ouverte
  const remplacer = (maj: ScolariteDossier) => {
    setDossiers(prev =>
      prev.map(d => (d.candidatId === maj.candidatId && d.sujetId === maj.sujetId ? maj : d))
    );
    setSelectedDossier(maj);
  };

  // Lance une action et affiche un message de succès ou d'erreur
  const executer = async (action: () => Promise<ScolariteDossier>, succes: string) => {
    setActionLoading(true);
    try {
      remplacer(await action());
      toast({ title: "Succès", description: succes });
    } catch (error) {
      const reponse = (error as { response?: { data?: { message?: string } } }).response;
      const message = reponse?.data?.message || "Une erreur s'est produite";
      toast({ title: "Erreur", description: message, variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRecevoir = (d: ScolariteDossier) =>
    executer(() => scolariteService.recevoirDossier(d.candidatId, d.sujetId), "Le dossier a été reçu");

  const handleValider = (d: ScolariteDossier, valider: boolean) =>
    executer(
      () => scolariteService.validerInscription(d.inscriptionId as number, valider),
      valider ? "L'inscription a été validée" : "La validation a été annulée"
    );

  const handleCommenter = (d: ScolariteDossier, remarque: string) =>
    executer(
      () => scolariteService.commenterDossier(d.inscriptionId as number, remarque),
      "Le commentaire a été enregistré"
    );

  const recherche = searchTerm.toLowerCase();
  const filtres = dossiers.filter(d =>
    [d.nom, d.prenom, d.cne, d.email, d.sujetTitre, d.formationDoctorale]
      .some(v => (v || '').toLowerCase().includes(recherche))
  );

  const totalPages = Math.max(1, Math.ceil(filtres.length / PAR_PAGE));
  const pageCourante = Math.min(page, totalPages);
  const affiches = filtres.slice((pageCourante - 1) * PAR_PAGE, pageCourante * PAR_PAGE);

  const aRecevoir = dossiers.filter(d => d.statut === 'A_RECEVOIR').length;
  const recus = dossiers.filter(d => d.statut === 'RECU').length;
  const valides = dossiers.filter(d => d.statut === 'VALIDEE').length;

  return (
    <>
      <Header />

      <main className="sc-app">
        <div className="sc-shell">
          <header className="sc-hero">
            <h1 className="sc-title">Espace Scolarité</h1>
            <p className="sc-lead">Réception et validation des dossiers des candidats acceptés</p>
          </header>

          {/* Statistiques */}
          <section className="sc-stats" aria-label="Statistiques des dossiers">
            <StatCard icon={Users} value={dossiers.length} label="Candidats acceptés" variante="total" />
            <StatCard icon={Inbox} value={aRecevoir} label="Dossiers à recevoir" variante="attente" />
            <StatCard icon={FileCheck} value={recus} label="Dossiers reçus" variante="recu" />
            <StatCard icon={CheckCircle} value={valides} label="Inscriptions validées" variante="valide" />
          </section>

          {/* Dossiers */}
          <section className="sc-panel" aria-labelledby="sc-titre-dossiers">
            <div className="sc-panel-head">
              <div>
                <h2 id="sc-titre-dossiers" className="sc-panel-title">Dossiers d'inscription</h2>
                <p className="sc-hint">Double-cliquez sur un dossier, ou utilisez son bouton, pour le recevoir, le valider ou le commenter.</p>
              </div>
              <button type="button" className="sc-btn sc-btn-clair" onClick={fetchDossiers} disabled={loading} aria-label="Actualiser la liste des dossiers">
                <RefreshCw className={loading ? 'sc-icon sc-spin' : 'sc-icon'} aria-hidden="true" />
                Actualiser
              </button>
            </div>

            <div className="sc-search">
              <Search className="sc-search-icon" aria-hidden="true" />
              <input
                type="search"
                className="sc-input sc-input-search"
                aria-label="Rechercher un dossier"
                placeholder="Rechercher par nom, CNE, email, sujet ou formation"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              />
            </div>

            <CandidatsTable
              dossiers={affiches}
              onViewDetails={handleViewDetails}
              loading={loading}
            />

            {!loading && filtres.length > 0 && (
              <nav className="sc-pager" aria-label="Pages de la liste">
                <span>{filtres.length} candidat(s) accepté(s)</span>
                <div className="sc-pager-actions">
                  <button type="button" className="sc-btn sc-btn-clair" aria-label="Page précédente" disabled={pageCourante <= 1} onClick={() => setPage(pageCourante - 1)}>
                    <ChevronLeft className="sc-icon" aria-hidden="true" /> Précédent
                  </button>
                  <span aria-live="polite">Page {pageCourante} / {totalPages}</span>
                  <button type="button" className="sc-btn sc-btn-clair" aria-label="Page suivante" disabled={pageCourante >= totalPages} onClick={() => setPage(pageCourante + 1)}>
                    Suivant <ChevronRight className="sc-icon" aria-hidden="true" />
                  </button>
                </div>
              </nav>
            )}
          </section>
        </div>
      </main>

      <CandidatDetailsDialog
        open={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
        dossier={selectedDossier}
        onRecevoir={handleRecevoir}
        onValider={handleValider}
        onCommenter={handleCommenter}
        loading={actionLoading}
      />

      {/* Affiche les messages de succès et d'erreur (toast) */}
      <Toaster />
    </>
  );
};

export default Scolarite;
