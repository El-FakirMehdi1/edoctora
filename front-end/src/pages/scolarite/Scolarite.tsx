import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  Search,
  FileCheck,
  CheckCircle,
  Inbox,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/layout/Header';
import { CandidatsTable, CandidatDetailsDialog } from './components';
import scolariteService, { ScolariteDossier } from '@/api/scolariteService';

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
    } catch (error: any) {
      const message = error?.response?.data?.message || "Une erreur s'est produite";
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
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Header Section */}
      <section className="py-8 lg:py-16 bg-gradient-to-r from-primary/5 to-secondary/5 mt-20">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto text-center"
          >
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">
              Espace Scolarité
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Réception et validation des dossiers des candidats acceptés
            </p>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 lg:px-8 py-8">
        {/* Info Banner */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="mb-6 border-primary/20 bg-primary/5">
            <CardContent className="py-4">
              <p className="text-center text-primary font-medium">
                Double-cliquez sur une ligne pour recevoir le dossier, valider l'inscription ou ajouter un commentaire
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Main Content Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-6 h-6" />
                  Dossiers d'inscription
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchDossiers}
                  disabled={loading}
                  className="flex items-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  Actualiser
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Search */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher par nom, CNE, email, sujet ou formation..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Candidats Table */}
              <div className="overflow-x-auto">
                <CandidatsTable
                  dossiers={affiches}
                  onViewDetails={handleViewDetails}
                  loading={loading}
                />
              </div>

              {!loading && filtres.length > 0 && (
                <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
                  <span>{filtres.length} candidat(s) accepté(s)</span>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" disabled={pageCourante <= 1} onClick={() => setPage(pageCourante - 1)}>
                      Précédent
                    </Button>
                    <span>Page {pageCourante} / {totalPages}</span>
                    <Button variant="outline" size="sm" disabled={pageCourante >= totalPages} onClick={() => setPage(pageCourante + 1)}>
                      Suivant
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Statistics Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-4"
        >
          <Card>
            <CardContent className="p-6 text-center">
              <div className="flex justify-center mb-2">
                <Users className="w-8 h-8 text-blue-600" />
              </div>
              <div className="text-3xl font-bold text-blue-600">{dossiers.length}</div>
              <div className="text-sm text-muted-foreground mt-2">Candidats acceptés</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="flex justify-center mb-2">
                <FileCheck className="w-8 h-8 text-yellow-600" />
              </div>
              <div className="text-3xl font-bold text-yellow-600">{aRecevoir}</div>
              <div className="text-sm text-muted-foreground mt-2">Dossiers à recevoir</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="flex justify-center mb-2">
                <Inbox className="w-8 h-8 text-indigo-600" />
              </div>
              <div className="text-3xl font-bold text-indigo-600">{recus}</div>
              <div className="text-sm text-muted-foreground mt-2">Dossiers reçus</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="flex justify-center mb-2">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <div className="text-3xl font-bold text-green-600">{valides}</div>
              <div className="text-sm text-muted-foreground mt-2">Inscriptions validées</div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <CandidatDetailsDialog
        open={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
        dossier={selectedDossier}
        onRecevoir={handleRecevoir}
        onValider={handleValider}
        onCommenter={handleCommenter}
        loading={actionLoading}
      />
    </div>
  );
};

export default Scolarite;
