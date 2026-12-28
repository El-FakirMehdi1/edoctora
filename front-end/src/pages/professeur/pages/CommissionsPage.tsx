import { usePerimetre } from '@/components/usePerimetre'
import DownloadPV from '@/components/DownloadPV';

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Users,
  Search,
  Send,
  ClipboardCheck,
  Save,
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  ProfesseurService,
  PostulerCandidateResponse,
  EvaluationRequest,
} from '@/api/professeurService';

import { Commission } from '@/models/Commission';
import { ExaminerResponse } from '@/models/ExaminerResponse';

type EvaluationDraft = {
  noteDossier: number;
  noteEntretien: number;
  decision: NonNullable<EvaluationRequest['decision']> | '';
};

const CommissionsPage: React.FC = () => {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // =========================
  // CONVOCATION STATES
  // =========================

  const [activeCommission, setActiveCommission] =
    useState<Commission | null>(null);

  const [selectedSujetId, setSelectedSujetId] = useState('');

  const [candidats, setCandidats] =
    useState<PostulerCandidateResponse[]>([]);

  const [selectedPostulerIds, setSelectedPostulerIds] =
    useState<number[]>([]);

  const [loadingCandidats, setLoadingCandidats] = useState(false);
  const [sending, setSending] = useState(false);

  // =========================
  // EXAMINER STATES
  // =========================

  const [evaluationCommission, setEvaluationCommission] =
    useState<Commission | null>(null);

  const [evaluationSujetId, setEvaluationSujetId] = useState('');

  const [examiners, setExaminers] = useState<ExaminerResponse[]>([]);

  const [evaluationDrafts, setEvaluationDrafts] =
    useState<Record<number, EvaluationDraft>>({});

  const [loadingExaminers, setLoadingExaminers] = useState(false);

  const [savingExaminerId, setSavingExaminerId] =
    useState<number | null>(null);

  useEffect(() => {
    fetchCommissions();
  }, []);

  // =========================
  // LOAD COMMISSIONS
  // =========================

  const fetchCommissions = async () => {
    setLoading(true);

    try {
      const response = await ProfesseurService.getCommissions();
      setCommissions(response.results || []);
    } catch (error) {
      console.error('Error fetching commissions:', error);
      setCommissions([]);
    } finally {
      setLoading(false);
    }
  };

  const perimetre = usePerimetre('professeur')
  const filteredCommissions = commissions.filter(commission => (perimetre.tous || commission.sujets?.some(s=>perimetre.sujet(s.id))) && (
    commission.lieu?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    commission.dateCommission?.includes(searchTerm)
  ));

  const getStatusBadge = (valider: boolean) => {
    return valider ? (
      <Badge className="bg-green-500">Validée</Badge>
    ) : (
      <Badge variant="secondary">En attente</Badge>
    );
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);

      return date.toLocaleDateString('fr-FR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // =========================
  // CONVOCATION FUNCTIONS
  // =========================

  const openConvocation = (commission: Commission) => {
    setActiveCommission(commission);
    setSelectedSujetId('');
    setCandidats([]);
    setSelectedPostulerIds([]);
  };

  const closeConvocation = () => {
    setActiveCommission(null);
    setSelectedSujetId('');
    setCandidats([]);
    setSelectedPostulerIds([]);
  };

  const fetchCandidatsBySujet = async () => {
    if (!activeCommission || !selectedSujetId) {
      alert('Veuillez sélectionner un sujet.');
      return;
    }

    setLoadingCandidats(true);
    setCandidats([]);
    setSelectedPostulerIds([]);

    try {
      const response =
        await ProfesseurService.getCandidatsBySujetAndCommission(
          activeCommission.id,
          Number(selectedSujetId)
        );

      setCandidats(response.results || []);
    } catch (error) {
      console.error('Error fetching candidats:', error);
      alert('Erreur lors du chargement des candidats.');
    } finally {
      setLoadingCandidats(false);
    }
  };

  const toggleCandidat = (postulerId: number, checked: boolean) => {
    setSelectedPostulerIds(previous =>
      checked
        ? [...previous, postulerId]
        : previous.filter(id => id !== postulerId)
    );
  };

  const handleSendConvocations = async () => {
    if (!activeCommission || !selectedSujetId) {
      return;
    }

    if (selectedPostulerIds.length === 0) {
      alert('Veuillez sélectionner au moins un candidat.');
      return;
    }

    setSending(true);

    try {
      await ProfesseurService.sendConvocations(
        activeCommission.id,
        Number(selectedSujetId),
        selectedPostulerIds
      );

      alert('Les convocations ont été envoyées avec succès !');

      closeConvocation();
    } catch (error) {
      console.error('Error sending convocations:', error);
      alert("Erreur lors de l'envoi des convocations.");
    } finally {
      setSending(false);
    }
  };

  // =========================
  // EXAMINER FUNCTIONS
  // =========================

  const openEvaluation = (commission: Commission) => {
    setEvaluationCommission(commission);
    setEvaluationSujetId('');
    setExaminers([]);
    setEvaluationDrafts({});
  };

  const closeEvaluation = () => {
    setEvaluationCommission(null);
    setEvaluationSujetId('');
    setExaminers([]);
    setEvaluationDrafts({});
  };

  // Charger les évaluations d'un sujet dans une commission
  const fetchExaminers = async () => {
    if (!evaluationCommission || !evaluationSujetId) {
      alert('Veuillez sélectionner un sujet.');
      return;
    }

    setLoadingExaminers(true);
    setExaminers([]);
    setEvaluationDrafts({});

    try {
      const data =
        await ProfesseurService.getExaminersByCommissionAndSujet(
          evaluationCommission.id,
          Number(evaluationSujetId)
        );

      setExaminers(data);

      const drafts: Record<number, EvaluationDraft> = {};

      data.forEach(examiner => {
        const allowedDecisions = [
          'REJECT',
          'NOT_ADMIS',
          'LP',
          'LA',
          'ABSENT',
        ];

        drafts[examiner.id] = {
          noteDossier: examiner.noteDossier ?? Number.NaN,
          noteEntretien: examiner.noteEntretien ?? Number.NaN,
          decision: allowedDecisions.includes(examiner.decision)
            ? examiner.decision as NonNullable<EvaluationRequest['decision']>
            : '',
        };
      });

      setEvaluationDrafts(drafts);

    } catch (error) {
      console.error('Error fetching examiners:', error);
      alert('Erreur lors du chargement des évaluations.');
    } finally {
      setLoadingExaminers(false);
    }
  };

  // Modifier une note ou une décision localement
  const updateDraft = (
    examinerId: number,
    field: keyof EvaluationDraft,
    value: number | string
  ) => {
    setEvaluationDrafts(previous => ({
      ...previous,
      [examinerId]: {
        ...previous[examinerId],
        [field]: value,
      },
    }));
  };

  // Enregistrer une évaluation
  const handleSaveEvaluation = async (examiner: ExaminerResponse) => {
    if (!evaluationCommission || !evaluationSujetId) {
      return;
    }

    const draft = evaluationDrafts[examiner.id];

    if (!draft) return;
    const absenceSansNotes = draft.decision === 'ABSENT'
      && Number.isNaN(draft.noteDossier)
      && Number.isNaN(draft.noteEntretien);

    if (
      draft.noteDossier < 0 ||
      draft.noteDossier > 20 ||
      draft.noteEntretien < 0 ||
      draft.noteEntretien > 20
    ) {
      alert('Les notes doivent être comprises entre 0 et 20.');
      return;
    }

    if (
      !absenceSansNotes && (!Number.isFinite(draft.noteDossier) ||
      !Number.isFinite(draft.noteEntretien))
    ) {
      alert('Veuillez saisir des notes valides.');
      return;
    }

    setSavingExaminerId(examiner.id);

    try {
      const evaluation: EvaluationRequest = {
        noteDossier: absenceSansNotes ? null : draft.noteDossier,
        noteEntretien: absenceSansNotes ? null : draft.noteEntretien,
        decision: draft.decision || null,
      };

      const updated = await ProfesseurService.updateEvaluation(
        evaluationCommission.id,
        Number(evaluationSujetId),
        examiner.id,
        evaluation
      );

      // Mettre à jour l'affichage avec la réponse du Backend
      setExaminers(previous =>
        previous.map(item =>
          item.id === examiner.id ? updated : item
        )
      );

      alert('Évaluation enregistrée avec succès !');

    } catch (error) {
      console.error('Error saving evaluation:', error);
      alert("Erreur lors de l'enregistrement de l'évaluation.");
    } finally {
      setSavingExaminerId(null);
    }
  };

  // =========================
  // LOADING
  // =========================

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // =========================
  // RENDER
  // =========================

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Mes Commissions
          </CardTitle>
        </CardHeader>

        <CardContent>
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

            <Input
              placeholder="Rechercher par lieu ou date..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {perimetre.filtres}
        {filteredCommissions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Aucune commission trouvée</p>
              <p className="text-sm mt-1">
                Vous n'êtes participant à aucune commission pour le moment
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Heure</TableHead>
                    <TableHead>Lieu</TableHead>
                    <TableHead>Participants</TableHead>
                    <TableHead>Sujets</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredCommissions.map(commission => (
                    <TableRow key={commission.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          {formatDate(commission.dateCommission)}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          {commission.heure}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          {commission.lieu}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-muted-foreground" />
                          {commission.participants?.length || 0} participant(s)
                        </div>
                      </TableCell>

                      <TableCell>
                        {commission.sujets?.length || 0} sujet(s)
                        {commission.sujets?.filter(s => commission.sujetsResponsable?.includes(s.id) && perimetre.sujet(s.id)).map(s => (
                          <DownloadPV key={s.id} label={'PV ? ' + s.titre}
                            path={`/api/commissions/${commission.id}/sujets/${s.id}/pv/`} />
                        ))}
                      </TableCell>

                      <TableCell>
                        {getStatusBadge(commission.valider)}
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            onClick={() => openConvocation(commission)}
                            disabled={!commission.valider || !commission.sujetsResponsable?.length}
                          >
                            <Send className="w-4 h-4 mr-2" />
                            Convoquer
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEvaluation(commission)}
                            disabled={!commission.valider || !commission.sujetsResponsable?.length}
                          >
                            <ClipboardCheck className="w-4 h-4 mr-2" />
                            Examiner
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Mobile cards */}
          <div className="md:hidden space-y-4 mt-4">
            {filteredCommissions.map(commission => (
              <Card key={commission.id} className="bg-muted/30">
                <CardContent className="pt-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-semibold">
                        {formatDate(commission.dateCommission)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {commission.heure}
                      </p>
                    </div>

                    {getStatusBadge(commission.valider)}
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <span>{commission.lieu}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <span>
                        {commission.participants?.length || 0} participant(s)
                      </span>
                    </div>

                    <div>
                      {commission.sujets?.length || 0} sujet(s)
                        {commission.sujets?.filter(s => commission.sujetsResponsable?.includes(s.id) && perimetre.sujet(s.id)).map(s => (
                          <DownloadPV key={s.id} label={'PV ? ' + s.titre}
                            path={`/api/commissions/${commission.id}/sujets/${s.id}/pv/`} />
                        ))}
                    </div>

                    <Button
                      className="w-full mt-3"
                      onClick={() => openConvocation(commission)}
                      disabled={!commission.valider || !commission.sujetsResponsable?.length}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Convoquer
                    </Button>

                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => openEvaluation(commission)}
                      disabled={!commission.valider || !commission.sujetsResponsable?.length}
                    >
                      <ClipboardCheck className="w-4 h-4 mr-2" />
                      Examiner
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* =========================
          CONVOCATION DIALOG
      ========================= */}

      <Dialog
        open={!!activeCommission}
        onOpenChange={open => {
          if (!open) closeConvocation();
        }}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Convoquer les candidats
            </DialogTitle>

            <DialogDescription>
              {activeCommission && (
                <>
                  Commission du{' '}
                  {formatDate(activeCommission.dateCommission)}
                  {' - '}
                  {activeCommission.heure}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <h3 className="font-semibold">
              1. Sélectionner un sujet
            </h3>

            <select
              className="w-full border rounded-md p-2 bg-background"
              value={selectedSujetId}
              onChange={e => {
                setSelectedSujetId(e.target.value);
                setCandidats([]);
                setSelectedPostulerIds([]);
              }}
            >
              <option value="">-- Choisir un sujet --</option>

              {activeCommission?.sujets?.filter(s => activeCommission.sujetsResponsable?.includes(s.id)).map(sujet => (
                <option key={sujet.id} value={sujet.id}>
                  {sujet.titre}
                </option>
              ))}
            </select>

            <Button
              onClick={fetchCandidatsBySujet}
              disabled={!selectedSujetId || loadingCandidats}
            >
              {loadingCandidats
                ? 'Chargement...'
                : 'Afficher les candidats'}
            </Button>
          </div>

          {candidats.length > 0 && (
            <div className="space-y-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">
                  2. Sélectionner les candidats
                </h3>

                <Badge>
                  {selectedPostulerIds.length} sélectionné(s)
                </Badge>
              </div>

              <div className="space-y-2">
                {candidats.map(item => (
                  <div
                    key={item.postulerId}
                    className="flex items-center gap-3 border rounded-lg p-3"
                  >
                    <Checkbox
                      checked={selectedPostulerIds.includes(item.postulerId)}
                      onCheckedChange={checked =>
                        toggleCandidat(
                          item.postulerId,
                          checked === true
                        )
                      }
                    />

                    <div className="flex-1">
                      <p className="font-medium">
                        {item.candidat.prenomCandidatAr || ''}{' '}
                        {item.candidat.nomCandidatAr || ''}
                      </p>

                      <p className="text-sm text-muted-foreground">
                        CNE : {item.candidat.cne}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <DialogFooter>
                <Button
                  onClick={handleSendConvocations}
                  disabled={selectedPostulerIds.length === 0 || sending}
                >
                  <Send className="w-4 h-4 mr-2" />

                  {sending
                    ? 'Envoi en cours...'
                    : `Envoyer ${selectedPostulerIds.length} convocation(s)`}
                </Button>
              </DialogFooter>
            </div>
          )}

          {!loadingCandidats &&
            selectedSujetId &&
            candidats.length === 0 && (
              <div className="text-center py-6 text-muted-foreground">
                Aucun candidat n'a postulé à ce sujet.
              </div>
            )}
        </DialogContent>
      </Dialog>

      {/* =========================
          EXAMINER DIALOG
      ========================= */}

      <Dialog
        open={!!evaluationCommission}
        onOpenChange={open => {
          if (!open) closeEvaluation();
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Évaluation des candidats
            </DialogTitle>

            <DialogDescription>
              {evaluationCommission && (
                <>
                  Commission du{' '}
                  {formatDate(evaluationCommission.dateCommission)}
                  {' - '}
                  {evaluationCommission.heure}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {/* Select sujet */}
          <div className="space-y-3">
            <h3 className="font-semibold">
              1. Sélectionner un sujet
            </h3>

            <select
              className="w-full border rounded-md p-2 bg-background"
              value={evaluationSujetId}
              onChange={e => {
                setEvaluationSujetId(e.target.value);
                setExaminers([]);
                setEvaluationDrafts({});
              }}
            >
              <option value="">-- Choisir un sujet --</option>

              {evaluationCommission?.sujets?.filter(s => evaluationCommission.sujetsResponsable?.includes(s.id)).map(sujet => (
                <option key={sujet.id} value={sujet.id}>
                  {sujet.titre}
                </option>
              ))}
            </select>

            <Button
              onClick={fetchExaminers}
              disabled={!evaluationSujetId || loadingExaminers}
            >
              {loadingExaminers
                ? 'Chargement...'
                : 'Afficher les candidats'}
            </Button>
          </div>

          {/* Examiner list */}
          {examiners.length > 0 && (
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-semibold">
                2. Évaluer les candidats
              </h3>

              <p className="text-sm">Après enregistrement, transmettez la section depuis Résultats. Pour une absence, vous pouvez laisser les deux notes vides.</p>
              {examiners.map(examiner => {
                const draft = evaluationDrafts[examiner.id];

                if (!draft) return null;
                const verrouille = examiner.transmis || examiner.valider || examiner.publier;

                return (
                  <Card key={examiner.id}>
                    <CardContent className="pt-4 space-y-4">
                      {/* Candidate information */}
                      <div className="flex flex-col gap-1">
                        <p className="font-semibold">
                          {examiner.candidat?.prenomCandidatAr || examiner.candidat?.prenom || ''}{' '}
                          {examiner.candidat?.nomCandidatAr || examiner.candidat?.nom || ''}
                        </p>

                        <p className="text-sm text-muted-foreground">
                          CNE : {examiner.cne || examiner.candidat?.cne}
                        </p>

                        <p className="text-sm text-muted-foreground">
                          Sujet : {examiner.sujet?.titre}
                        </p>
                      </div>

                      {verrouille && <p>Évaluation transmise au laboratoire · lecture seule</p>}
                      <fieldset disabled={verrouille} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Note dossier */}
                        <div className="space-y-2">
                          <label className="text-sm font-medium">
                            Note dossier / 20
                          </label>

                          <Input
                            aria-label="Note dossier sur 20"
                            type="number"
                            min="0"
                            max="20"
                            step="0.5"
                            value={Number.isFinite(draft.noteDossier) ? draft.noteDossier : ''}
                            onChange={e =>
                              updateDraft(
                                examiner.id,
                                'noteDossier',
                                e.target.value === ''
                                  ? Number.NaN
                                  : Number(e.target.value)
                              )
                            }
                          />
                        </div>

                        {/* Note entretien */}
                        <div className="space-y-2">
                          <label className="text-sm font-medium">
                            Note entretien / 20
                          </label>

                          <Input
                            aria-label="Note entretien sur 20"
                            type="number"
                            min="0"
                            max="20"
                            step="0.5"
                            value={Number.isFinite(draft.noteEntretien) ? draft.noteEntretien : ''}
                            onChange={e =>
                              updateDraft(
                                examiner.id,
                                'noteEntretien',
                                e.target.value === ''
                                  ? Number.NaN
                                  : Number(e.target.value)
                              )
                            }
                          />
                        </div>
                      </div>

                      {/* Decision */}
                      <div className="space-y-2">
                        <label className="text-sm font-medium">
                          Décision
                        </label>

                        <select
                          aria-label="Décision du candidat"
                          className="w-full border rounded-md p-2 bg-background"
                          value={draft.decision}
                          onChange={e =>
                            updateDraft(
                              examiner.id,
                              'decision',
                              e.target.value
                            )
                          }
                        >
                          <option value="">En cours (brouillon)</option>
                          <option value="REJECT">Refusé</option>
                          <option value="NOT_ADMIS">Non admis</option>
                          <option value="LP">Liste principale (LP)</option>
                          <option value="LA">Liste d’attente (LA)</option>
                          <option value="ABSENT">Absent</option>
                        </select>
                      </div>

                      {/* Save */}
                      <div className="flex justify-end">
                        <Button
                          onClick={() => handleSaveEvaluation(examiner)}
                          disabled={savingExaminerId === examiner.id}
                        >
                          <Save className="w-4 h-4 mr-2" />

                          {savingExaminerId === examiner.id
                            ? 'Enregistrement...'
                            : 'Enregistrer le brouillon'}
                        </Button>
                      </div>
                      </fieldset>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {!loadingExaminers &&
            evaluationSujetId &&
            examiners.length === 0 && (
              <div className="text-center py-6 text-muted-foreground">
                Aucun candidat à évaluer pour ce sujet dans cette commission.
              </div>
            )}

        </DialogContent>
      </Dialog>
    </>
  );
};

export default CommissionsPage;
