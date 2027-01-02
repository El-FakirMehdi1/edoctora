import React from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import {
  CheckCircle,
  XCircle,
  Loader2
} from 'lucide-react';

import {
  Table as DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { Sujet } from '@/models/Sujet';

interface SujetsTabProps {

  sujets: Sujet[];

  onChangerPublication?: (
      sujet: Sujet
  ) => Promise<void>;

  publicationEnCours?: Sujet['id'] | null;

}

export const SujetsTab: React.FC<SujetsTabProps> = ({

                                                      sujets,

                                                      onChangerPublication,

                                                      publicationEnCours = null

                                                    }) => {

  // Afficher le statut du sujet

  const getPublicationBadge = (publier: boolean) => {

    return publier ? (

        <Badge className="bg-green-500">
          Publié
        </Badge>

    ) : (

        <Badge className="bg-gray-500">
          Non publié
        </Badge>

    );
  };


  // Aucun sujet disponible

  if (sujets.length === 0) {

    return (

        <div className="text-center py-8 text-muted-foreground">

          Aucun sujet trouvé

        </div>

    );
  }


  return (

      <DataTable>

        {/* En-tête du tableau */}

        <TableHeader>

          <TableRow>

            <TableHead>
              Titre du sujet
            </TableHead>

            <TableHead>
              Professeurs
            </TableHead>

            <TableHead>
              Formation Doctorale
            </TableHead>

            <TableHead>
              Statut
            </TableHead>

            {onChangerPublication && (

                <TableHead className="text-center">
                  Actions
                </TableHead>

            )}

          </TableRow>

        </TableHeader>


        {/* Contenu du tableau */}

        <TableBody>

          {sujets.map((sujet) => {

            const updating =
                publicationEnCours === sujet.id;

            return (

                <TableRow key={sujet.id}>


                  {/* 1. Titre du sujet */}

                  <TableCell data-field="Titre du sujet" className="font-medium min-w-[200px]">

                    {sujet.titre}

                  </TableCell>


                  {/* 2. Informations des professeurs */}

                  <TableCell data-field="Professeurs" className="min-w-[180px]">

                    <div className="space-y-3">


                      {/* Professeur principal */}

                      <div>

                        <div className="font-medium">

                          {sujet.professeur

                              ? `${sujet.professeur.prenom || ''} ${
                              sujet.professeur.nom || ''
                          }`.trim() || '-'

                              : '-'}

                        </div>

                        <div className="text-xs text-muted-foreground">

                          Encadrant principal

                        </div>

                      </div>


                      {/* Co-encadrant facultatif */}

                      {sujet.coDirecteur && (

                          <div className="border-t pt-2">

                            <div className="font-medium">

                              {`${sujet.coDirecteur.prenom || ''} ${
                                  sujet.coDirecteur.nom || ''
                              }`.trim() || '-'}

                            </div>

                            <div className="text-xs text-muted-foreground">

                              Co-encadrant

                            </div>

                          </div>

                      )}

                    </div>

                  </TableCell>


                  {/* 3. Formation doctorale */}

                  <TableCell data-field="Formation Doctorale">

                    {sujet.formationDoctorale?.titre || '-'}

                  </TableCell>


                  {/* 4. Statut de publication */}

                  <TableCell data-field="Statut">

                    {getPublicationBadge(sujet.publier)}

                  </TableCell>


                  {/* 5. Actions du Directeur de Pôle */}

                  {onChangerPublication && (

                      <TableCell data-field="Actions" className="text-center">

                        <Button

                            size="sm"

                            variant={
                              sujet.publier
                                  ? 'outline'
                                  : 'default'
                            }

                            disabled={
                                publicationEnCours !== null
                            }

                            onClick={() => {

                              void onChangerPublication(sujet);

                            }}

                            className={

                              sujet.publier

                                  ? 'border-red-500 text-red-600 hover:bg-red-50 hover:text-red-700'

                                  : 'bg-green-600 hover:bg-green-700 text-white'

                            }

                        >

                          {updating ? (

                              <>

                                <Loader2
                                    className="w-4 h-4 mr-2 animate-spin"
                                />

                                Patientez...

                              </>

                          ) : sujet.publier ? (

                              <>

                                <XCircle
                                    className="w-4 h-4 mr-2"
                                />

                                Dépublier

                              </>

                          ) : (

                              <>

                                <CheckCircle
                                    className="w-4 h-4 mr-2"
                                />

                                Publier

                              </>

                          )}

                        </Button>

                      </TableCell>

                  )}

                </TableRow>

            );

          })}

        </TableBody>

      </DataTable>

  );

};
