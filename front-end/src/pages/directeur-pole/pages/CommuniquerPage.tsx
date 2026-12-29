import React, { useEffect, useState } from 'react';

import {
  Card,
  CardContent
} from '@/components/ui/card';

import { useToast } from '@/components/ui/use-toast';

import { CommuniquerTab } from '../components';

import directeurPoleService from '@/api/directeurPoleService';

import type {
  FormationPublication,
  FiltrePublication,
  ApercuPublication,
  DirecteurPoleCalendrier
} from '@/api/directeurPoleService';


// Événements du calendrier correspondant aux commissions
// (nom actuel et ancien nom)
const EVENEMENTS_COMMISSIONS = [
  'Commissions et PV',
  'Commissions (PV)'
];

// Période de commissions la plus récente (début le plus tardif)
const trouverPeriodeCommissions = (
    periodes: DirecteurPoleCalendrier[]
): DirecteurPoleCalendrier | null =>
    periodes
        .filter(p =>
            EVENEMENTS_COMMISSIONS.includes((p.action ?? '').trim())
            && !!p.dateDebut
            && !!p.dateFin
        )
        .sort((a, b) =>
            b.dateDebut.localeCompare(a.dateDebut)
            || b.dateFin.localeCompare(a.dateFin)
            || b.id - a.id
        )[0] ?? null;

type EtatCalendrier =
    | 'chargement'
    | 'prerempli'
    | 'absent'
    | 'erreur';


const CommuniquerPage: React.FC = () => {

  const { toast } = useToast();


  // =========================================
  // STATES
  // =========================================

  const [formations, setFormations] =
      useState<FormationPublication[]>([]);

  const [filtre, setFiltre] =
      useState<FiltrePublication>({

        cedId: 0,

        formationId: 0,

        dateDebut: '',

        dateFin: ''
      });

  const [apercu, setApercu] =
      useState<ApercuPublication | null>(null);

  const [loading, setLoading] =
      useState(true);

  const [erreur, setErreur] =
      useState<string | null>(null);

  const [etatCalendrier, setEtatCalendrier] =
      useState<EtatCalendrier>('chargement');


  // =========================================
  // PREREMPLIR LES DATES DES COMMISSIONS
  // DEPUIS LE CALENDRIER
  // =========================================

  useEffect(() => {

    let actif = true;

    const chargerCalendrier = async () => {

      try {

        const periodes =
            await directeurPoleService.getCalendrier();

        if (!actif) {
          return;
        }

        const periode =
            trouverPeriodeCommissions(periodes);

        if (!periode) {

          setEtatCalendrier('absent');

          return;
        }

        // Ne jamais remplacer une date déjà saisie :
        // on ne préremplit que si les deux dates sont vides.
        setFiltre(prev =>

            prev.dateDebut === '' && prev.dateFin === ''

                ? {
                  ...prev,
                  dateDebut: periode.dateDebut,
                  dateFin: periode.dateFin
                }

                : prev
        );

        setEtatCalendrier('prerempli');

      } catch (error) {

        console.error(
            'Erreur chargement du calendrier :',
            error
        );

        if (actif) {

          setEtatCalendrier('erreur');
        }
      }
    };

    void chargerCalendrier();

    return () => {

      actif = false;
    };

  }, []);


  const messageCalendrier =

      etatCalendrier === 'absent'

          ? {
            type: 'info' as const,
            texte: 'Aucune période de commissions dans le calendrier.'
          }

          : etatCalendrier === 'erreur'

              ? {
                type: 'erreur' as const,
                texte: 'Impossible de charger le calendrier. Saisissez les dates manuellement.'
              }

              : null;


  // =========================================
  // CHARGER LES FORMATIONS DOCTORALES
  // =========================================

  useEffect(() => {

    let actif = true;

    const chargerFormations = async () => {

      setLoading(true);

      setErreur(null);

      try {

        const donnees =
            await directeurPoleService
                .getFormationsPublication();

        if (actif) {

          setFormations(donnees);
        }

      } catch (error) {

        console.error(
            'Erreur chargement des formations :',
            error
        );

        if (actif) {

          setErreur(
              'Impossible de charger les formations doctorales.'
          );
        }

      } finally {

        if (actif) {

          setLoading(false);
        }
      }
    };

    void chargerFormations();

    return () => {

      actif = false;
    };

  }, []);


  // =========================================
  // MODIFIER LES FILTRES
  // =========================================

  const handleFiltreChange = (
      nouveauFiltre: FiltrePublication
  ) => {

    setFiltre(nouveauFiltre);

    setApercu(null);

    setErreur(null);
  };


  // =========================================
  // CONSULTER LES LISTES LP ET LA
  // =========================================

  const handleConsulter = async () => {

    if (

        !filtre.cedId

        || !filtre.formationId

        || !filtre.dateDebut

        || !filtre.dateFin

        || filtre.dateDebut > filtre.dateFin

    ) {

      return;
    }

    setLoading(true);

    setErreur(null);

    setApercu(null);

    try {

      const response =
          await directeurPoleService
              .getApercuPublication(filtre);

      setApercu(response);

    } catch (error) {

      console.error(
          'Erreur récupération des résultats :',
          error
      );

      setErreur(
          'Impossible de récupérer les résultats de cette sélection.'
      );

      toast({

        title: 'Erreur',

        description:
            'Erreur lors de la consultation des listes.',

        variant: 'destructive'
      });

    } finally {

      setLoading(false);
    }
  };


  // =========================================
  // PUBLIER LA LISTE PRINCIPALE OU D'ATTENTE
  // =========================================

  const handlePublier = async (

      typeListe: 'LP' | 'LA'

  ) => {

    if (

        loading

        || !apercu?.publicationAutorisee

    ) {

      return;
    }


    // Recuperer la liste selectionnee

    const liste =

        typeListe === 'LP'

            ? apercu.listePrincipale

            : apercu.listeAttente;


    // Compter les nouveaux resultats a publier

    const nombreRestants =
        liste.filter(

            resultat => !resultat.publier

        ).length;


    if (nombreRestants === 0) {

      return;
    }


    // Demander une confirmation

    const confirmation = window.confirm(

        `Confirmer la publication de ${nombreRestants} résultat(s) de la liste ${typeListe} pour la formation sélectionnée ?`
    );

    if (!confirmation) {

      return;
    }


    setLoading(true);

    setErreur(null);

    try {

      const response =

          typeListe === 'LP'

              ? await directeurPoleService
                  .publierListePrincipale(filtre)

              : await directeurPoleService
                  .publierListeAttente(filtre);


      toast({

        title: 'Publication réussie',

        description: response.message
      });


      // Supprimer les anciennes donnees

      setApercu(null);


      // Actualiser les listes apres publication

      try {

        const nouvellesDonnees =
            await directeurPoleService
                .getApercuPublication(filtre);

        setApercu(nouvellesDonnees);

      } catch (error) {

        console.error(error);

        setErreur(

            "La publication a réussi, mais l'actualisation des listes a échoué. Consultez à nouveau les listes."
        );
      }

    } catch (error) {

      console.error(
          'Erreur publication des résultats :',
          error
      );


      const statut = (

          error as {

            response?: {

              status?: number;
            };
          } | null

      )?.response?.status;


      const message =

          statut === 409

              ? 'Publication refusée : validation incomplète ou aucune évaluation.'

              : 'Impossible de confirmer la publication. Consultez de nouveau les listes.';


      setApercu(null);

      setErreur(message);


      toast({

        title: 'Erreur',

        description: message,

        variant: 'destructive'
      });

    } finally {

      setLoading(false);
    }
  };


  // =========================================
  // PUBLIER TOUS LES SUJETS
  // =========================================

  const handlePublierSujets = async () => {

    if (loading) {

      return;
    }


    const confirmation = window.confirm(

        'Confirmer la publication de tous les sujets non publiés ?'
    );


    if (!confirmation) {

      return;
    }


    setLoading(true);

    try {

      const response =
          await directeurPoleService
              .publierSujets();


      toast({

        title: 'Succès',

        description:

            response.message

            || 'Les sujets ont été publiés avec succès'
      });

    } catch (error) {

      console.error(
          'Erreur publication des sujets :',
          error
      );


      toast({

        title: 'Erreur',

        description:
            'Erreur lors de la publication des sujets',

        variant: 'destructive'
      });

    } finally {

      setLoading(false);
    }
  };


  // =========================================
  // INTERFACE
  // =========================================

  return (

      <Card>

        <CardContent className="p-6 space-y-4">

          {erreur && (

              <div

                  role="alert"

                  className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4"

              >

                {erreur}

              </div>

          )}


          <CommuniquerTab

              formations={formations}

              filtre={filtre}

              apercu={apercu}

              loading={loading}

              onFiltreChange={
                handleFiltreChange
              }

              onConsulter={
                handleConsulter
              }

              onPublierSujets={
                handlePublierSujets
              }

              onPublier={
                handlePublier
              }

              messageCalendrier={
                messageCalendrier
              }

          />

        </CardContent>

      </Card>

  );
};

export default CommuniquerPage;