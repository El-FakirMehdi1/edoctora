
import React, { useState, useEffect } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  UserCheck,
  Search,
  ClipboardCheck,
  Save,
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import ConvocationDialog from './ConvocationDialog';
import { Button } from '@/components/ui/button';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
  EvaluationRequest,
} from '@/api/professeurService';

import { Commission } from '@/models/Commission';
import { ExaminerResponse } from '@/models/ExaminerResponse';

type EvaluationDraft = {
  noteDossier: number;
  noteEntretien: number;
  decision: NonNullable<EvaluationRequest['decision']> | '';
};

const formatDate = (value: string) =>
  new Date(value + 'T00:00:00').toLocaleDateString('fr-FR', { dateStyle: 'full' });

function CommissionDate({ commission }: { commission: Commission }) {
  const { dateCommission, heure, lieu } = commission;
  const date = new Date(dateCommission + 'T00:00:00');
  const month = date.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
  const weekday = date.toLocaleDateString('fr-FR', { weekday: 'long' });

  return (
    <div className="flex items-center gap-3">
      <time dateTime={dateCommission} aria-label={formatDate(dateCommission)}
        className="w-14 shrink-0 overflow-hidden rounded-lg border border-blue-100 bg-white text-center shadow-sm">
        <span className="block bg-primary py-1 text-[11px] font-semibold uppercase tracking-wider text-white">{month}</span>
        <span className="block pt-0.5 text-xl font-bold leading-6 tabular-nums text-slate-900">{dateCommission.slice(-2)}</span>
        <span className="block pb-1 text-[11px] leading-4 text-slate-500">{date.getFullYear()}</span>
      </time>
      <div className="min-w-0 space-y-1 text-sm text-slate-600">
        <p className="font-semibold capitalize text-slate-900">{weekday}</p>
        <p className="flex items-center gap-1.5 tabular-nums">
          <Clock aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
          <time dateTime={heure} title={heure}>{heure.slice(0, 5)}</time>
        </p>
        <p className="flex items-start gap-1.5">
          <MapPin aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="[overflow-wrap:anywhere]">{lieu}</span>
        </p>
      </div>
    </div>
  );
}

const CommissionsPage: React.FC = () => {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // =========================
  // CONVOCATION STATES
  // =========================

  const [activeCommission, setActiveCommission] =
    useState<Commission | null>(null);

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

  const query = searchTerm.trim().toLocaleLowerCase('fr');
  const filteredCommissions = commissions.filter(commission => {
    const sujets = commission.sujets ?? [];

    return [
      commission.lieu,
      commission.dateCommission,
      formatDate(commission.dateCommission),
      commission.heure,
      ...sujets.map(sujet => sujet.titre),
    ].some(value => value?.toLocaleLowerCase('fr').includes(query));
  });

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
      <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm">
        <CardHeader className="gap-4 space-y-0 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-primary">
              <Calendar className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl sm:text-2xl">Mes commissions</CardTitle>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-primary">
              {filteredCommissions.length}
            </span>
          </div>
          <div className="relative">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Rechercher une commission"
              placeholder="Sujet, date ou lieu…"
              value={searchTerm}
              onChange={event => setSearchTerm(event.target.value)}
              className="pl-10"
            />
          </div>
        </CardHeader>

        {filteredCommissions.length === 0 ? (
          <CardContent className="py-12 text-center text-muted-foreground">
            <Calendar className="mx-auto mb-3 h-9 w-9 opacity-50" />
            <p>{commissions.length ? 'Aucune commission ne correspond à votre recherche.' : 'Aucune commission pour le moment.'}</p>
          </CardContent>
        ) : (
          <Table className="block table-fixed lg:table" aria-label="Mes commissions">
            <TableHeader className="hidden lg:table-header-group">
              <TableRow className="border-y border-blue-100 bg-blue-50/70 hover:bg-blue-50/70">
                <TableHead scope="col" className="h-11 pl-6 font-semibold text-slate-700">Sujets</TableHead>
                <TableHead scope="col" className="h-11 w-[30%] font-semibold text-slate-700">Date</TableHead>
                <TableHead scope="col" className="h-11 w-[310px] pr-6 text-center font-semibold text-slate-700">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="block border-t lg:table-row-group lg:border-0">
              {filteredCommissions.map(commission => {
                const sujets = commission.sujets ?? [];
                const available = commission.valider && !!commission.sujetsResponsable?.length;
                return (
                  <TableRow key={commission.id} className="block space-y-4 border-slate-200 p-4 hover:bg-slate-50/70 sm:p-6 lg:table-row lg:space-y-0 lg:p-0">
                    <TableCell className="block p-0 lg:table-cell lg:py-6 lg:pl-6 lg:pr-5">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-primary">
                        Commission n° {commission.id}
                      </p>
                      <ul className="space-y-2">
                        {sujets.map(sujet => (
                          <li key={sujet.id} className="flex items-start gap-2.5 font-medium leading-5 text-slate-900">
                            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                            <span className="[overflow-wrap:anywhere]">{sujet.titre}</span>
                          </li>
                        ))}
                      </ul>
                      {!sujets.length && <p className="text-muted-foreground">Aucun sujet associé</p>}
                    </TableCell>
                    <TableCell className="block rounded-xl bg-slate-50 p-3 lg:table-cell lg:bg-transparent lg:p-4">
                      <CommissionDate commission={commission} />
                    </TableCell>
                    <TableCell className="block p-0 lg:table-cell lg:py-5 lg:pl-3 lg:pr-6">
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Button
                          className="min-h-10 flex-1 gap-1.5 px-3 shadow-sm"
                          onClick={() => setActiveCommission(commission)}
                          disabled={!available}
                        >
                          <UserCheck aria-hidden="true" /> Sélectionner
                        </Button>
                        <Button
                          variant="outline"
                          className="min-h-10 flex-1 gap-1.5 border border-blue-200 bg-white px-3"
                          onClick={() => openEvaluation(commission)}
                          disabled={!available}
                        >
                          <ClipboardCheck aria-hidden="true" /> Examiner
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {activeCommission && (
        <ConvocationDialog commission={activeCommission} onClose={() => setActiveCommission(null)} />
      )}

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
