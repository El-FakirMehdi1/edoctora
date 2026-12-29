import React from 'react';

import {
  Send,
  Search,
  CheckCircle,
  Clock,
  AlertTriangle,
  Loader2,
  BookOpen
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

import type {
  FormationPublication,
  FiltrePublication,
  ApercuPublication,
  ResultatPublication
} from '@/api/directeurPoleService';


interface CommuniquerTabProps {

  formations: FormationPublication[];

  filtre: FiltrePublication;

  apercu: ApercuPublication | null;

  loading: boolean;

  onFiltreChange: (
      filtre: FiltrePublication
  ) => void;

  onConsulter: () => void;

  onPublierSujets: () => void;

  onPublier: (
      typeListe: 'LP' | 'LA'
  ) => void;

  // Message sur le préremplissage des dates depuis le calendrier
  messageCalendrier?: {
    type: 'info' | 'erreur';
    texte: string;
  } | null;
}


export const CommuniquerTab:
    React.FC<CommuniquerTabProps> = ({

                                       formations,
                                       filtre,
                                       apercu,
                                       loading,
                                       onFiltreChange,
                                       onConsulter,
                                       onPublierSujets,
                                       onPublier,
                                       messageCalendrier

                                     }) => {


  // Recuperer les CED sans doublons

  const ceds = Array.from(

      new Map(

          formations.map(f => [

            f.cedId,

            {
              id: f.cedId,
              titre: f.cedTitre
            }

          ])

      ).values()
  );


  // Filtrer les formations par CED

  const formationsFiltrees =
      formations.filter(

          f => f.cedId === filtre.cedId
      );


  // Verifier les filtres

  const filtreValide =

      filtre.cedId > 0

      && filtre.formationId > 0

      && filtre.dateDebut !== ''

      && filtre.dateFin !== ''

      && filtre.dateDebut <= filtre.dateFin;


  // =========================================
  // AFFICHER UNE LISTE DE RESULTATS
  // =========================================

  const afficherListe = (

      titre: string,

      typeListe: 'LP' | 'LA',

      resultats: ResultatPublication[]

  ) => {

    const nombrePublies =
        resultats.filter(
            r => r.publier
        ).length;

    const nombreRestants =
        resultats.length - nombrePublies;

    const publicationPossible =

        apercu?.publicationAutorisee === true

        && nombreRestants > 0

        && !loading;


    return (

        <div className="border rounded-xl p-5 space-y-5">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div className="flex items-center gap-3">

              <div className={

                     typeListe === 'LP'

                         ? 'bg-green-100 text-green-700 p-3 rounded-xl'

                         : 'bg-orange-100 text-orange-700 p-3 rounded-xl'
                   }>

                {typeListe === 'LP' ? (

                    <CheckCircle className="w-6 h-6" />

                ) : (

                    <Clock className="w-6 h-6" />

                )}

              </div>

              <div>

                <h3 className="text-lg font-semibold">

                  {titre}

                </h3>

                <p className="text-sm text-muted-foreground">

                  {resultats.length} résultat(s)
                  — {nombrePublies} publié(s)

                </p>

              </div>

            </div>


            <Button

                disabled={!publicationPossible}

                onClick={() => onPublier(typeListe)}

                className="bg-blue-800 hover:bg-blue-900 text-white"

            >

              <Send className="w-4 h-4 mr-2" />

              Publier {typeListe}

            </Button>

          </div>


          {resultats.length === 0 ? (

              <p className="py-8 text-center text-muted-foreground">

                Aucun résultat dans cette liste.

              </p>

          ) : (

              <div className="overflow-x-auto">

                <table className="w-full text-sm text-left">

                  <thead className="border-b bg-muted/50">

                  <tr>

                    <th className="p-3">Candidat</th>

                    <th className="p-3">Sujet</th>

                    <th className="p-3">Décision</th>

                    <th className="p-3">Validation</th>

                    <th className="p-3">Publication</th>

                  </tr>

                  </thead>

                  <tbody>

                  {resultats.map(resultat => (

                      <tr

                          key={resultat.id}

                          className="border-b last:border-0"

                      >

                        <td className="p-3 font-medium">

                          {resultat.prenom} {resultat.nom}

                        </td>

                        <td className="p-3">

                          {resultat.sujet}

                        </td>

                        <td className="p-3">

                          <Badge variant="outline">

                            {resultat.decision}

                          </Badge>

                        </td>

                        <td className="p-3">

                          <Badge className={

                                   resultat.valider

                                       ? 'bg-green-600'

                                       : 'bg-orange-500'

                                 }>

                            {resultat.valider

                                ? 'Validé'

                                : 'En attente'}

                          </Badge>

                        </td>

                        <td className="p-3">

                          <Badge className={

                                   resultat.publier

                                       ? 'bg-green-600'

                                       : 'bg-gray-500'

                                 }>

                            {resultat.publier

                                ? 'Publié'

                                : 'Non publié'}

                          </Badge>

                        </td>

                      </tr>

                  ))}

                  </tbody>

                </table>

              </div>

          )}

        </div>

    );
  };


  // =========================================
  // INTERFACE PRINCIPALE
  // =========================================

  return (

      <div className="space-y-6">


        {/* Sélection des sujets */}

        <div className="border rounded-xl p-5">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div className="flex items-center gap-3">

              <div className="p-3 bg-blue-50 text-blue-700 rounded-xl">

                <BookOpen className="w-6 h-6" />

              </div>

              <div>

                <h3 className="font-semibold text-lg">

                  Publication des sujets

                </h3>

                <p className="text-sm text-muted-foreground">

                  Filtrer les sujets et confirmer la sélection.

                </p>

              </div>

            </div>

            <Button

                variant="outline"

                disabled={loading}

                onClick={onPublierSujets}

            >

              <Send className="w-4 h-4 mr-2" />

              Choisir les sujets à publier

            </Button>

          </div>

        </div>


        {/* Publication des resultats */}

        <div className="border rounded-xl p-6 space-y-6">

          <div>

            <h2 className="text-2xl font-semibold">

              Publication des résultats

            </h2>

            <p className="text-muted-foreground text-sm mt-1">

              Consultez les listes avant leur publication.

            </p>

          </div>


          {/* Filtres */}

          <fieldset

              disabled={loading}

              className="grid grid-cols-1 md:grid-cols-2 gap-5"

          >

            {/* CED */}

            <div className="space-y-2">

              <label
                  htmlFor="publication-ced"
                  className="text-sm font-medium"
              >

                Centre d'études doctorales

              </label>

              <select

                  id="publication-ced"
                  disabled={loading}

                  className="w-full h-11 rounded-md border bg-background px-3 text-sm"

                  value={filtre.cedId || ''}

                  onChange={e =>

                      onFiltreChange({

                        ...filtre,

                        cedId: Number(e.target.value),

                        formationId: 0
                      })
                  }

              >

                <option value="">

                  Sélectionner un CED

                </option>

                {ceds.map(ced => (

                    <option

                        key={ced.id}

                        value={ced.id}

                    >

                      {ced.titre}

                    </option>

                ))}

              </select>

            </div>


            {/* Formation doctorale */}

            <div className="space-y-2">

              <label
                  htmlFor="publication-formation"
                  className="text-sm font-medium"
              >

                Formation doctorale

              </label>

              <select

                  id="publication-formation"

                  className="w-full h-11 rounded-md border bg-background px-3 text-sm"

                  disabled={!filtre.cedId || loading}

                  value={filtre.formationId || ''}

                  onChange={e =>

                      onFiltreChange({

                        ...filtre,

                        formationId: Number(e.target.value)
                      })
                  }

              >

                <option value="">

                  Sélectionner une formation

                </option>

                {formationsFiltrees.map(f => (

                    <option

                        key={f.id}

                        value={f.id}

                    >

                      {f.titre}

                    </option>

                ))}

              </select>

            </div>


            {/* Date debut */}

            <div className="space-y-2">

              <label
                  htmlFor="publication-debut"
                  className="text-sm font-medium"
              >

                Date de début des commissions

              </label>

              <Input

                  id="publication-debut"
                  disabled={loading}

                  type="date"

                  value={filtre.dateDebut}

                  onChange={e =>

                      onFiltreChange({

                        ...filtre,

                        dateDebut: e.target.value
                      })
                  }

              />

            </div>


            {/* Date fin */}

            <div className="space-y-2">

              <label
                  htmlFor="publication-fin"
                  className="text-sm font-medium"
              >

                Date de fin des commissions

              </label>

              <Input

                  id="publication-fin"
                  disabled={loading}

                  type="date"

                  min={filtre.dateDebut || undefined}

                  value={filtre.dateFin}

                  onChange={e =>

                      onFiltreChange({

                        ...filtre,

                        dateFin: e.target.value
                      })
                  }

              />

            </div>

          </fieldset>


          {/* Préremplissage depuis le calendrier */}

          {messageCalendrier && (

              <p
                  role={messageCalendrier.type === 'erreur' ? 'alert' : 'status'}
                  className={
                    messageCalendrier.type === 'erreur'
                        ? 'text-sm text-red-600'
                        : 'text-sm text-muted-foreground'
                  }
              >

                {messageCalendrier.texte}

              </p>

          )}


          <Button

              disabled={!filtreValide || loading}

              onClick={onConsulter}

              className="bg-blue-800 hover:bg-blue-900 text-white"

          >

            {loading ? (

                <Loader2 className="w-4 h-4 mr-2 animate-spin" />

            ) : (

                <Search className="w-4 h-4 mr-2" />

            )}

            Consulter les listes

          </Button>


          {/* Apercu */}

          {apercu && (

              <div className="space-y-6">

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                  <div className="bg-blue-50 rounded-xl p-5 text-center">

                    <div className="text-3xl font-bold text-blue-600">

                      {apercu.nombreEvaluations}

                    </div>

                    <p className="text-sm text-muted-foreground">

                      Évaluations

                    </p>

                  </div>


                  <div className="bg-green-50 rounded-xl p-5 text-center">

                    <div className="text-3xl font-bold text-green-600">

                      {apercu.nombreValides}

                    </div>

                    <p className="text-sm text-muted-foreground">

                      Résultats validés

                    </p>

                  </div>


                  <div className="bg-orange-50 rounded-xl p-5 text-center">

                    <div className="text-3xl font-bold text-orange-600">

                      {apercu.nombreNonValides}

                    </div>

                    <p className="text-sm text-muted-foreground">

                      En attente de validation

                    </p>

                  </div>

                </div>


                {!apercu.publicationAutorisee && (

                    <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800">

                      <AlertTriangle className="w-5 h-5 shrink-0" />

                      <div>

                        <p className="font-medium">

                          Publication indisponible

                        </p>

                        <p className="text-sm">

                          {apercu.nombreEvaluations === 0

                              ? 'Aucune évaluation enregistrée pour cette sélection.'

                              : 'Certaines évaluations restent à valider ou aucune décision LP ou LA ne correspond aux filtres.'}

                        </p>

                      </div>

                    </div>

                )}


                {afficherListe(

                    'Liste principale (LP)',

                    'LP',

                    apercu.listePrincipale
                )}


                {afficherListe(

                    "Liste d'attente (LA)",

                    'LA',

                    apercu.listeAttente
                )}

              </div>

          )}

        </div>

      </div>

  );
};