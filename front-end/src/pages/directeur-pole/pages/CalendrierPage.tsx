import React, { useEffect, useState } from 'react';

import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

import directeurPoleService from '@/api/directeurPoleService';

import type {
  DirecteurPoleCalendrier,
  CalendrierRequest
} from '@/api/directeurPoleService';


const formulaireVide: CalendrierRequest = {

  action: '',
  dateDebut: '',
  dateFin: '',
  pour: ''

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


  // Consulter les périodes

  const fetchCalendrier = async () => {

    setLoading(true);
    setError('');

    try {

      const data =
          await directeurPoleService.getCalendrier();

      setCalendrier(data);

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

    if (formulaire.dateDebut > formulaire.dateFin) {

      setError(
          'La date de début ne peut pas dépasser la date de fin.'
      );

      return;
    }

    setSaving(true);

    try {

      if (idModification !== null) {

        const modifie =
            await directeurPoleService.modifierCalendrier(
                idModification,
                formulaire
            );

        setCalendrier(prev =>
            prev.map(item =>
                item.id === modifie.id ? modifie : item
            )
        );

        setMessage('Période modifiée avec succès.');

      } else {

        const nouveau =
            await directeurPoleService.ajouterCalendrier(
                formulaire
            );

        setCalendrier(prev => [...prev, nouveau]);

        setMessage('Période ajoutée avec succès.');
      }

      setShowForm(false);

      setFormulaire({...formulaireVide});

      setIdModification(null);

    } catch (error) {

      console.error(error);

      setError(
          "Impossible d'enregistrer la période. Vérifiez votre connexion et les données saisies."
      );

    } finally {

      setSaving(false);
    }
  };


  // Supprimer une période

  const supprimer = async (
      item: DirecteurPoleCalendrier
  ) => {

    const confirmation = window.confirm(
        `Voulez-vous vraiment supprimer "${item.action}" ?`
    );

    if (!confirmation) {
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

      console.error(error);

      setError('Impossible de supprimer la période.');

    } finally {

      setSaving(false);
    }
  };


  // Interface du calendrier

  return (

      <Card>

        <CardContent className="p-6">

          {/* En-tête */}

          <div className="flex flex-wrap items-center
                        justify-between gap-4 mb-6">

            <h2 className="text-xl font-semibold
                         flex items-center gap-2">

              <CalendarDays className="w-5 h-5" />

              Gestion du calendrier

            </h2>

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
                          p-3 rounded-md mb-4">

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
              >

                <h3 className="font-semibold text-lg">

                  {idModification !== null
                      ? 'Modifier une période'
                      : 'Nouvelle période'}

                </h3>


                <div>

                  <label className="block mb-2 text-sm font-medium">

                    Action

                  </label>

                  <Input
                      placeholder="Ex : Dépôt des candidatures"
                      value={formulaire.action}
                      maxLength={500}
                      required
                      onChange={e =>
                          setFormulaire({
                            ...formulaire,
                            action: e.target.value
                          })
                      }
                  />

                </div>


                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <div>

                    <label className="block mb-2 text-sm font-medium">

                      Date de début

                    </label>

                    <Input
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

                    <label className="block mb-2 text-sm font-medium">

                      Date de fin

                    </label>

                    <Input
                        type="date"
                        required
                        min={formulaire.dateDebut || undefined}
                        value={formulaire.dateFin}
                        onChange={e =>
                            setFormulaire({
                              ...formulaire,
                              dateFin: e.target.value
                            })
                        }
                    />

                  </div>

                </div>


                <div>

                  <label className="block mb-2 text-sm font-medium">

                    Destinataire

                  </label>

                  <Input
                      placeholder="Ex : Candidat, Professeur..."
                      required
                      maxLength={50}
                      value={formulaire.pour}
                      onChange={e =>
                          setFormulaire({
                            ...formulaire,
                            pour: e.target.value
                          })
                      }
                  />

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
                            ? 'Modifier'
                            : 'Ajouter'}

                  </Button>

                </div>

              </form>

          )}


          {/* Tableau du calendrier */}

          {loading ? (

              <div className="text-center py-8">

                Chargement du calendrier...

              </div>

          ) : calendrier.length === 0 ? (

              <div className="text-center py-8
                          text-muted-foreground">

                {error
                    ? 'Calendrier indisponible.'
                    : 'Aucune période enregistrée.'}

              </div>

          ) : (

              <div className="overflow-x-auto">

                <table className="w-full text-sm text-left">

                  <thead className="border-b">

                  <tr>

                    <th className="p-4">Action</th>

                    <th className="p-4">Date début</th>

                    <th className="p-4">Date fin</th>

                    <th className="p-4">Destinataire</th>

                    <th className="p-4">Actions</th>

                  </tr>

                  </thead>

                  <tbody>

                  {calendrier.map(item => (

                      <tr
                          key={item.id}
                          className="border-b"
                      >

                        <td className="p-4">
                          {item.action}
                        </td>

                        <td className="p-4">
                          {item.dateDebut}
                        </td>

                        <td className="p-4">
                          {item.dateFin}
                        </td>

                        <td className="p-4">
                          {item.pour}
                        </td>

                        <td className="p-4">

                          <div className="flex gap-2">

                            <Button
                                variant="outline"
                                size="icon"
                                title="Modifier"
                                aria-label="Modifier"
                                disabled={saving}
                                onClick={() =>
                                    ouvrirModification(item)
                                }
                            >

                              <Pencil className="w-4 h-4" />

                            </Button>

                            <Button
                                variant="destructive"
                                size="icon"
                                title="Supprimer"
                                aria-label="Supprimer"
                                disabled={saving}
                                onClick={() => supprimer(item)}
                            >

                              <Trash2 className="w-4 h-4" />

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

        </CardContent>

      </Card>
  );
};

export default CalendrierPage;