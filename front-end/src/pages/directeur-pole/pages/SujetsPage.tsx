import {usePerimetre} from '@/components/usePerimetre'
import {usePagination} from '@/components/usePagination'
import React, { useEffect, useState } from 'react';

import { Card, CardContent } from '@/components/ui/card';

import { Input } from '@/components/ui/input';

import { Button } from '@/components/ui/button';

import { SujetsTab } from '../components/SujetsTab';

import { Sujet } from '@/models/Sujet';

import {
  getAllSujets,
  changerPublicationSujet,
  motifPublicationSujet
} from '@/api/directeurPoleService';

import { toast } from 'sonner';



const SujetsPage: React.FC = () => {

  const [sujets, setSujets] =
      useState<Sujet[]>([]);

  const [loading, setLoading] =
      useState(true);

  const [error, setError] =
      useState(false);

  const [filterSujet, setFilterSujet] =
      useState('');

  const [filterFormation, setFilterFormation] =
      useState('');

  const [publicationEnCours, setPublicationEnCours] =
      useState<Sujet['id'] | null>(null);

  const [reload, setReload] =
      useState(0);

  // =========================================
  // Charger les sujets
  // =========================================

  useEffect(() => {

    let actif = true;

    const chargerSujets = async () => {

      setLoading(true);

      setError(false);

      try {

        const response = await getAllSujets();

        if (actif) {

          setSujets(
              response.results || []
          );
        }

      } catch (error) {

        console.error(error);

        if (actif) {

          setError(true);

          toast.error(
              'Erreur lors du chargement des sujets'
          );
        }

      } finally {

        if (actif) {

          setLoading(false);
        }
      }
    };

    void chargerSujets();

    return () => {
      actif = false;
    };

  }, [reload]);

  // =========================================
  // Publier ou dépublier un sujet
  // =========================================

  const handleChangerPublication = async (
      sujet: Sujet
  ): Promise<void> => {

    if (publicationEnCours !== null) {
      return;
    }

    const nouveauStatut = !sujet.publier;

    const confirmation = window.confirm(

        nouveauStatut

            ? `Voulez-vous publier le sujet "${sujet.titre}" ?`

            : `Voulez-vous dépublier le sujet "${sujet.titre}" ?`

    );

    if (!confirmation) {
      return;
    }

    setPublicationEnCours(sujet.id);

    try {

      const response =
          await changerPublicationSujet(
              sujet.id,
              nouveauStatut
          );

      setSujets(anciensSujets =>

          anciensSujets.map(s =>

              s.id === sujet.id

                  ? {
                    ...s,
                    publier: response.publier
                  }

                  : s
          )
      );

      toast.success(response.message);

    } catch (error) {
      toast.error(motifPublicationSujet(error));
    } finally {

      setPublicationEnCours(null);
    }
  };

  // =========================================
  // Filtrer les sujets
  // =========================================

  const scope=usePerimetre("pole",sujets)
  const filteredSujets = sujets.filter(sujet => {

    const titre =
        (sujet.titre || '').toLowerCase();

    const formation =
        (
            sujet.formationDoctorale?.titre || ''
        ).toLowerCase();

    return (

        scope.sujet(sujet.id) && titre.includes(
            filterSujet.trim().toLowerCase()
        )

        &&

        formation.includes(
            filterFormation.trim().toLowerCase()
        )
    );
  });

  const {pageRows,pagination}=usePagination(filteredSujets,15,[filterSujet,filterFormation,scope.choix])
  // =========================================
  // Statistiques
  // =========================================

  const nombreSujets = sujets.length;

  const nombrePublies = sujets.filter(
      sujet => sujet.publier
  ).length;

  const nombreNonPublies =
      nombreSujets - nombrePublies;

  // =========================================
  // Interface
  // =========================================

  return (

      <Card>

        <CardContent className="p-6">

          {/* Filtres */}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

            <Input

                placeholder="Filtrer par sujet..."

                value={filterSujet}

                onChange={e =>
                    setFilterSujet(e.target.value)
                }

            />

            <Input

                placeholder="Filtrer par formation doctorale..."

                value={filterFormation}

                onChange={e =>
                    setFilterFormation(e.target.value)
                }

            />

          </div>

          {/* Chargement des données */}

          <div className="row-tools">{scope.filtres}<span role="status" className="text-sm text-muted-foreground">{filteredSujets.length} résultat(s)</span>{pagination}</div>
          {loading ? (

              <p className="text-center py-10">

                Chargement des sujets...

              </p>

          ) : error ? (

              <div className="text-center py-10">

                <p className="text-red-600 mb-4">

                  Impossible de charger les sujets.

                </p>

                <Button

                    variant="outline"

                    onClick={() =>
                        setReload(value => value + 1)
                    }

                >

                  Réessayer

                </Button>

              </div>

          ) : (

              <SujetsTab

                  sujets={pageRows}

                  onChangerPublication={
                    handleChangerPublication
                  }

                  publicationEnCours={
                    publicationEnCours
                  }

              />

          )}

          {/* Statistiques */}

          {!loading && !error && (

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">

                <div className="bg-blue-50 p-5 rounded-lg text-center">

                  <div className="text-2xl font-bold text-blue-600">

                    {nombreSujets}

                  </div>

                  <div className="text-sm text-muted-foreground">

                    Sujets proposés

                  </div>

                </div>

                <div className="bg-green-50 p-5 rounded-lg text-center">

                  <div className="text-2xl font-bold text-green-600">

                    {nombrePublies}

                  </div>

                  <div className="text-sm text-muted-foreground">

                    Sujets publiés

                  </div>

                </div>

                <div className="bg-orange-50 p-5 rounded-lg text-center">

                  <div className="text-2xl font-bold text-orange-600">

                    {nombreNonPublies}

                  </div>

                  <div className="text-sm text-muted-foreground">

                    Sujets non publiés

                  </div>

                </div>

              </div>

          )}

        </CardContent>

      </Card>

  );
};

export default SujetsPage;