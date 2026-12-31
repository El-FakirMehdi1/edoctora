import React, { useEffect, useMemo, useState } from 'react';

import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';

import directeurPoleService from '@/api/directeurPoleService';

import type {
  DirecteurPoleCalendrier,
  CalendrierRequest
} from '@/api/directeurPoleService';


// Actions planifiables (le calendrier ne publie rien automatiquement)

// Événements planifiables, dans l'ordre, avec les personnes concernées par défaut
const EVENEMENTS: { code: string; libelle: string; pourParDefaut: string }[] = [
  { code: 'PROPOSITION', libelle: 'Proposition des sujets', pourParDefaut: 'Professeur' },
  { code: 'COMPTES', libelle: 'Création des comptes', pourParDefaut: 'Candidat' },
  { code: 'SUJETS', libelle: 'Publication des sujets', pourParDefaut: 'Candidat' },
  { code: 'CANDIDATURES', libelle: 'Choix des sujets', pourParDefaut: 'Candidat' },
  { code: 'ENTRETIENS', libelle: 'Commissions et PV', pourParDefaut: 'Professeur' },
  { code: 'LP', libelle: 'Publication des résultats : liste principale (LP)', pourParDefaut: 'Candidat' },
  { code: 'INSCRIPTION_LP', libelle: 'Inscription des admis (LP)', pourParDefaut: 'Candidat' },
  { code: 'LA', libelle: "Publication des résultats : liste d'attente (LA)", pourParDefaut: 'Candidat' },
  { code: 'INSCRIPTION_LA', libelle: "Inscription liste d'attente (LA)", pourParDefaut: 'Candidat' },
  { code: 'CONVOCATIONS', libelle: 'Convocations', pourParDefaut: 'Professeur' },
  { code: 'NOTES', libelle: 'Évaluations', pourParDefaut: 'Professeur' },
  { code: 'CHOIX', libelle: 'Choix final', pourParDefaut: 'Candidat' },
  { code: 'DEPOT', libelle: 'Dépôt des dossiers', pourParDefaut: 'Candidat' },
  { code: 'INSCRIPTION', libelle: 'Inscription administrative', pourParDefaut: 'Candidat' }
];

const afficherPeriode = (p: DirecteurPoleCalendrier) => ({
  ...p, action: EVENEMENTS.find(e => e.code === p.action)?.libelle ?? p.action
});

const ACTIONS = EVENEMENTS.map(e => e.libelle);

const DESTINATAIRES = ['Candidat', 'Professeur'];

// Ancien nom ou valeur hors liste : Candidat par défaut (toujours modifiable)
const destinataireParDefaut = (action: string): string =>
    EVENEMENTS.find(e => e.libelle === action)?.pourParDefaut ?? 'Candidat';

const MESSAGE_DATES =
    'La fin doit suivre le début de la période.';

const secondes = (heure = '') => {
  const [h, m, s = 0] = heure.split(':').map(Number);
  return h * 3600 + m * 60 + s;
};

const formulaireVide: CalendrierRequest = {

  action: '',
  dateDebut: '',
  dateFin: '',
  heureDebut: '00:00',
  heureFin: '23:59:59',
  pour: ''

};

const formaterDate = (date: string): string => {
  if (!date) return '-';
  const [annee, mois, jour] = date.split('-');
  return jour && mois && annee ? `${jour}/${mois}/${annee}` : date;
};

// Garde une valeur existante hors liste (périodes déjà enregistrées)
const avecValeurExistante = (options: string[], valeur: string): string[] =>
    valeur && !options.includes(valeur) ? [...options, valeur] : options;

// Traduit une erreur API en message clair pour l'utilisateur.
// Le texte renvoyé par le serveur (SQL, trace technique...) n'est jamais
// affiché : il reste uniquement dans la console.
const messageErreurApi = (
    erreur: unknown,
    messageServeur: string,
    messageConnexion: string
): string => {

  const reponse = (erreur as {
    response?: { status?: number; data?: unknown }
  })?.response;

  console.error(
      'Erreur API calendrier',
      reponse?.status ?? 'sans réponse',
      reponse?.data ?? erreur
  );

  const status = reponse?.status;

  if (status === undefined) {
    return messageConnexion;
  }

  if (status >= 500) {
    return messageServeur;
  }

  switch (status) {
    case 400:
      return 'Données invalides. Vérifiez les champs et que la date de fin '
          + 'n\'est pas antérieure à la date de début.';
    case 401:
    case 403:
      return 'Action réservée au directeur de pôle.';
    case 404:
      return 'Cette période n\'existe plus.';
    default:
      return messageServeur;
  }
};


const CalendrierPage: React.FC = () => {

  const [calendrier, setCalendrier] =
      useState<DirecteurPoleCalendrier[]>([]);

  const [formulaire, setFormulaire] =
      useState<CalendrierRequest>({...formulaireVide});

  const [idModification, setIdModification] =
      useState<number | null>(null);

  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');

  const [message, setMessage] = useState('');

  const [aSupprimer, setASupprimer] =
      useState<DirecteurPoleCalendrier | null>(null);


  // Consulter les périodes

  const fetchCalendrier = async () => {

    setLoading(true);
    setError('');

    try {

      const data =
          await directeurPoleService.getBrouillons();

      setCalendrier(data.map(afficherPeriode));

    } catch (error) {

      console.error(error);

      setError(
          'Erreur lors du chargement du calendrier.'
      );

    } finally {

      setLoading(false);
    }
  };


  useEffect(() => {

    void fetchCalendrier();

  }, []);


  // Périodes triées par date de début

  const calendrierTrie = useMemo(
      () => [...calendrier].sort((a, b) =>
          a.dateDebut.localeCompare(b.dateDebut)
          || a.dateFin.localeCompare(b.dateFin)
          || a.id - b.id
      ),
      [calendrier]
  );


  const datesInvalides =
      !!formulaire.dateDebut
      && !!formulaire.dateFin
      && (formulaire.dateFin < formulaire.dateDebut ||
          (formulaire.dateFin === formulaire.dateDebut &&
           secondes(formulaire.heureFin) <= secondes(formulaire.heureDebut)));


  // Ouvrir le formulaire d'ajout

  const ouvrirAjout = () => {

    setFormulaire({...formulaireVide});

    setIdModification(null);

    setError('');

    setMessage('');

    setShowForm(true);
  };


  // Ouvrir le formulaire de modification

  const ouvrirModification = (
      item: DirecteurPoleCalendrier
  ) => {

    setIdModification(item.id);

    setFormulaire({

      action: item.action,

      dateDebut: item.dateDebut,

      dateFin: item.dateFin,
      heureDebut: item.heureDebut ?? '00:00',
      heureFin: item.heureFin ?? '23:59:59',

      pour: item.pour

    });

    setError('');

    setMessage('');

    setShowForm(true);
  };


  // Annuler le formulaire

  const annuler = () => {

    setFormulaire({...formulaireVide});

    setIdModification(null);

    setShowForm(false);

    setError('');
  };


  // Choisir une action : destinataire rempli automatiquement (modifiable)

  const changerAction = (action: string) => {

    setFormulaire(prev => ({
      ...prev,
      action,
      pour: destinataireParDefaut(action)
    }));
  };


  const diffuser = async () => {
    if (saving || !window.confirm('Diffuser le calendrier et appliquer les dates aux espaces concernés ?')) return;
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await directeurPoleService.diffuserCalendrier();
      setMessage('Calendrier diffusé.');
      await fetchCalendrier();
    } catch {
      setError('Diffusion impossible. Vérifiez les horaires et les chevauchements.');
    } finally {
      setSaving(false);
    }
  };

  // Ajouter ou modifier une période

  const enregistrer = async (
      e: React.FormEvent<HTMLFormElement>
  ) => {

    e.preventDefault();

    setError('');
    setMessage('');

    if (
        !formulaire.action.trim() ||
        !formulaire.dateDebut ||
        !formulaire.dateFin ||
        !formulaire.pour.trim()
    ) {

      setError('Tous les champs sont obligatoires.');

      return;
    }

    if (datesInvalides) {

      setError(MESSAGE_DATES);

      return;
    }

    setSaving(true);

    try {
      const periode = {
        ...formulaire,
        action: EVENEMENTS.find(e => e.libelle === formulaire.action)?.code ?? formulaire.action
      };

      if (idModification !== null) {

        const modifie =
            await directeurPoleService.modifierCalendrier(
                idModification,
                periode
            );

        setCalendrier(prev =>
            prev.map(item =>
                item.id === modifie.id ? afficherPeriode(modifie) : item
            )
        );

        setMessage('Période modifiée avec succès.');

      } else {

        const nouveau =
            await directeurPoleService.ajouterCalendrier(
                periode
            );

        setCalendrier(prev => [...prev, afficherPeriode(nouveau)]);

        setMessage('Période ajoutée avec succès.');
      }

      setShowForm(false);

      setFormulaire({...formulaireVide});

      setIdModification(null);

    } catch (error) {

      setError(
          messageErreurApi(
              error,
              "Impossible d'enregistrer la période. Réessayez plus tard.",
              "Impossible d'enregistrer la période. Vérifiez votre connexion."
          )
      );

    } finally {

      setSaving(false);
    }
  };


  // Supprimer une période (après confirmation)

  const confirmerSuppression = async () => {

    const item = aSupprimer;

    setASupprimer(null);

    if (!item) {
      return;
    }

    setSaving(true);

    setError('');

    setMessage('');

    try {

      await directeurPoleService.supprimerCalendrier(
          item.id
      );

      setCalendrier(prev =>
          prev.filter(c => c.id !== item.id)
      );

      if (idModification === item.id) {
        annuler();
      }

      setMessage('Période supprimée avec succès.');

    } catch (error) {

      setError(
          messageErreurApi(
              error,
              'Impossible de supprimer la période. Réessayez plus tard.',
              'Impossible de supprimer la période. Vérifiez votre connexion.'
          )
      );

    } finally {

      setSaving(false);
    }
  };


  const optionsAction =
      avecValeurExistante(ACTIONS, formulaire.action);

  const optionsDestinataire =
      avecValeurExistante(DESTINATAIRES, formulaire.pour);


  // Interface du calendrier

  return (

      <Card>

        <CardContent className="p-6">

          {/* En-tête */}

          <div className="flex flex-wrap items-center
                        justify-between gap-4 mb-6">

            <div>

              <h2 className="text-xl font-semibold
                           flex items-center gap-2">

                <CalendarDays className="w-5 h-5" />

                Gestion du calendrier

              </h2>

              <p className="mt-1 text-sm text-muted-foreground">

                Planifiez ici les dates. Pour publier les résultats, utilisez l'onglet Publication.

              </p>

            </div>

            {calendrier.some(p => !p.diffuse) && !showForm && (
              <Button variant="outline" disabled={saving || loading} onClick={diffuser}>
                Diffuser le calendrier
              </Button>
            )}
            <Button
                onClick={ouvrirAjout}
                disabled={saving || loading}
            >

              <Plus className="w-4 h-4 mr-2" />

              Ajouter une période

            </Button>

          </div>


          {/* Messages */}

          {error && (

              <div className="bg-red-50 text-red-600
                          p-3 rounded-md mb-4" role="alert">

                {error}

              </div>

          )}

          {message && (

              <div className="bg-green-50 text-green-700
                          p-3 rounded-md mb-4">

                {message}

              </div>

          )}


          {/* Formulaire d'ajout et modification */}

          {showForm && (

              <form
                  onSubmit={enregistrer}
                  className="border rounded-lg p-5 mb-6 space-y-4"
                  noValidate
              >

                <h3 className="font-semibold text-lg">

                  {idModification !== null
                      ? 'Modifier une période'
                      : 'Nouvelle période'}

                </h3>


                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  {/* Action */}

                  <div>

                    <label
                        htmlFor="calendrier-action"
                        className="block mb-2 text-sm font-medium"
                    >

                      Événement *

                    </label>

                    <Select
                        value={formulaire.action || undefined}
                        onValueChange={changerAction}
                    >

                      <SelectTrigger id="calendrier-action">

                        <SelectValue placeholder="Choisir un événement" />

                      </SelectTrigger>

                      <SelectContent>

                        {optionsAction.map(action => (

                            <SelectItem key={action} value={action}>
                              {action}
                            </SelectItem>

                        ))}

                      </SelectContent>

                    </Select>

                  </div>


                  {/* Destinataire et dates */}

                  <div className="space-y-4">

                    <div>

                      <label
                          htmlFor="calendrier-destinataire"
                          className="block mb-2 text-sm font-medium"
                      >

                        Personnes concernées *

                      </label>

                      <Select
                          value={formulaire.pour || undefined}
                          onValueChange={pour =>
                              setFormulaire(prev => ({ ...prev, pour }))
                          }
                      >

                        <SelectTrigger id="calendrier-destinataire">

                          <SelectValue placeholder="Choisir les personnes concernées" />

                        </SelectTrigger>

                        <SelectContent>

                          {optionsDestinataire.map(pour => (

                              <SelectItem key={pour} value={pour}>
                                {pour}
                              </SelectItem>

                          ))}

                        </SelectContent>

                      </Select>

                      <p className="mt-1 text-xs text-muted-foreground">

                        Rempli automatiquement selon l'événement, modifiable.

                      </p>

                    </div>


                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                      <div>

                        <label
                            htmlFor="calendrier-date-debut"
                            className="block mb-2 text-sm font-medium"
                        >

                          Date de début *

                        </label>

                        <Input
                            id="calendrier-date-debut"
                            type="date"
                            required
                            value={formulaire.dateDebut}
                            onChange={e =>
                                setFormulaire({
                                  ...formulaire,
                                  dateDebut: e.target.value
                                })
                            }
                        />

                      </div>


                      <div>

                        <label
                            htmlFor="calendrier-date-fin"
                            className="block mb-2 text-sm font-medium"
                        >

                          Date de fin *

                        </label>

                        <Input
                            id="calendrier-date-fin"
                            type="date"
                            required
                            min={formulaire.dateDebut || undefined}
                            value={formulaire.dateFin}
                            aria-invalid={datesInvalides}
                            onChange={e =>
                                setFormulaire({
                                  ...formulaire,
                                  dateFin: e.target.value
                                })
                            }
                        />

                      </div>

                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      {(['heureDebut', 'heureFin'] as const).map(champ => (
                        <label className="text-sm font-medium" key={champ}>
                          {champ === 'heureDebut' ? 'Heure de début' : 'Heure de fin'} (Casablanca)
                          <Input type="time" step="1" required className="mt-2" value={formulaire[champ]}
                            onChange={e => setFormulaire({ ...formulaire, [champ]: e.target.value })} />
                        </label>
                      ))}
                    </div>

                    {datesInvalides && (

                        <p className="text-sm text-red-600">

                          {MESSAGE_DATES}

                        </p>

                    )}

                  </div>

                </div>


                <div className="flex justify-end gap-3">

                  <Button
                      type="button"
                      variant="outline"
                      onClick={annuler}
                      disabled={saving}
                  >

                    Annuler

                  </Button>

                  <Button
                      type="submit"
                      disabled={saving}
                  >

                    {saving
                        ? 'Enregistrement...'
                        : idModification !== null
                            ? 'Enregistrer'
                            : 'Ajouter'}

                  </Button>

                </div>

              </form>

          )}


          {/* Tableau du calendrier */}

          {!loading && calendrier.length > 0 && (

              <h3 className="font-semibold text-lg mb-2">

                Périodes enregistrées

              </h3>

          )}

          {loading ? (

              <div className="text-center py-8">

                Chargement du calendrier...

              </div>

          ) : calendrier.length === 0 ? (

              <div className="text-center py-8
                          text-muted-foreground">

                {error && !showForm
                    ? 'Calendrier indisponible.'
                    : 'Aucune période enregistrée.'}

              </div>

          ) : (

              <div className="overflow-x-auto">

                <table className="w-full text-sm text-left">

                  <thead className="border-b">

                  <tr>

                    <th className="p-4">Événement</th>

                    <th className="p-4">Date de début</th>

                    <th className="p-4">Date de fin</th>

                    <th className="p-4">Personnes concernées</th>

                    <th className="p-4 text-right">Actions</th>

                  </tr>

                  </thead>

                  <tbody>

                  {calendrierTrie.map(item => (

                      <tr
                          key={item.id}
                          className="border-b"
                      >

                        <td className="p-4">
                          {item.action}
                          {!item.diffuse && <span className="ml-2 text-xs text-muted-foreground">Brouillon</span>}
                        </td>

                        <td className="p-4 whitespace-nowrap">
                          {formaterDate(item.dateDebut)} {item.heureDebut?.slice(0, 5)}
                        </td>

                        <td className="p-4 whitespace-nowrap">
                          {formaterDate(item.dateFin)} {item.heureFin?.slice(0, 5)}
                        </td>

                        <td className="p-4">
                          {item.pour}
                        </td>

                        <td className="p-4">

                          <div className="flex justify-end gap-2">

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={saving}
                                onClick={() =>
                                    ouvrirModification(item)
                                }
                            >

                              <Pencil className="w-4 h-4 mr-1" />

                              Modifier

                            </Button>

                            <Button
                                variant="outline"
                                size="sm"
                                className="text-destructive border-destructive
                                           hover:bg-destructive hover:text-destructive-foreground"
                                disabled={saving}
                                onClick={() => setASupprimer(item)}
                            >

                              <Trash2 className="w-4 h-4 mr-1" />

                              Supprimer

                            </Button>

                          </div>

                        </td>

                      </tr>

                  ))}

                  </tbody>

                </table>

              </div>

          )}


          {/* Statistiques */}

          {!loading && (

              <div className="mt-6 bg-blue-50
                          rounded-lg p-4 text-center">

                <div className="text-2xl font-bold text-blue-600">

                  {calendrier.length}

                </div>

                <div className="text-sm text-muted-foreground">

                  Périodes enregistrées

                </div>

              </div>

          )}


          {/* Confirmation de suppression */}

          <AlertDialog
              open={aSupprimer !== null}
              onOpenChange={open => {
                if (!open) setASupprimer(null);
              }}
          >

            <AlertDialogContent>

              <AlertDialogHeader>

                <AlertDialogTitle>

                  Supprimer cette période ?

                </AlertDialogTitle>

                <AlertDialogDescription>

                  {aSupprimer
                      ? `« ${aSupprimer.action} » du ${formaterDate(aSupprimer.dateDebut)} au ${formaterDate(aSupprimer.dateFin)} (${aSupprimer.pour}) sera définitivement supprimée.`
                      : ''}

                </AlertDialogDescription>

              </AlertDialogHeader>

              <AlertDialogFooter>

                <AlertDialogCancel>Annuler</AlertDialogCancel>

                <AlertDialogAction
                    onClick={() => void confirmerSuppression()}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >

                  Supprimer

                </AlertDialogAction>

              </AlertDialogFooter>

            </AlertDialogContent>

          </AlertDialog>

        </CardContent>

      </Card>
  );
};

export default CalendrierPage;
