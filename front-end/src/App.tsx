import Coordonnateur from './pages/coordonnateur/Coordonnateur';
import { clearSession } from '@/utils/session';
import { hasRole, isTokenExpired } from '@/utils/authUtils';

function EspaceAutorise({ role, children }: { role: string; children: React.ReactNode }) {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('access_token') || localStorage.getItem('token');
  if (!token || isTokenExpired(token)) return <Navigate to="/login" replace />;
  if (!hasRole(token, role)) return <Navigate to="/login" replace />;
  return <><NavigationRoles />{children}</>;
}

function NavigationRoles() {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('access_token') || localStorage.getItem('token');
  if (!token || isTokenExpired(token)) return null;
  const espaces = {
    "/ced-dashboard": "directeur_ced",
    "/labo-dashboard": "directeur_labo",
    "/pole-dashboard": "directeur_pole",
    "/scolarite-dashboard": "scolarite",
    "/professeur-dashboard": "professeur",
    "/candidat-dashboard": "candidat",
    "/coordonnateur-dashboard": "coordonnateur"
};
  const autorises = Object.entries(espaces).filter(([, role]) => hasRole(token, role));
  if (autorises.length < 2 && !autorises.some(([, role]) => role.startsWith("coord"))) return null;
  return <nav className="flex flex-wrap justify-center gap-3 border-b bg-background px-4 py-2 text-sm" aria-label="Changer de rôle">
    {autorises.map(([url, role]) => <Link key={url} className="rounded px-3 py-1 capitalize hover:bg-muted" to={url}>
      {role.replace(/_/g, ' ')}
    </Link>)}
    <button className="px-2 text-destructive" onClick={() => { clearSession(); window.location.assign('/login'); }}>Se déconnecter</button>
  </nav>;
}
import {
  ToastProvider,
  ToastViewport
} from "@/components/ui/toast";

import {
  QueryClient,
  QueryClientProvider
} from "@tanstack/react-query";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link
} from "react-router-dom";

import { useEffect, useState } from "react";

// Pages publiques et authentification

import Index from "./pages/home/Index";
import Login from "./pages/auth/Login";
import PreInscription from "./pages/auth/PreInscription";
import VerifyEmail from "./pages/auth/VerifyEmail";
import ResendVerification from "./pages/auth/ResendVerification";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import Laboratoires from "./pages/home/Laboratoires";
import Formations from "./pages/home/Formations";
import Calendrier from "./pages/home/Calendrier";

// Directeur CED

import DirecteurCedLayout from "./pages/directeur-ced/DirecteurCedLayout";

import {
  CandidatsPage as CedCandidatsPage,
  SujetsPage as CedSujetsPage,
  ResultatsPage as CedResultatsPage,
  InscritsPage as CedInscritsPage
} from "./pages/directeur-ced/pages";

// Directeur de laboratoire

import DirecteurLaboInterface from "./pages/directeur-labo/DirecteurLabo";

// Scolarité

import Scolarite from "./pages/scolarite/Scolarite";

// Professeur

import ProfesseurLayout from "./pages/professeur/ProfesseurLayout";

import {
  SujetsPage as ProfSujetsPage,
  CommissionsPage as ProfCommissionsPage,
  ResultatsPage as ProfResultatsPage,
  InscritsPage as ProfInscritsPage,
  MesCandidatsPage as ProfMesCandidatsPage
} from "./pages/professeur/pages";

// Candidat

import CandidatLayout from "./pages/candidat/CandidatLayout";

import {
  InfoPersonnellesPage,
  ParcoursPage,
  PostulerPage,
  SujetsChoisisPage,
  NotificationsPage
} from "./pages/candidat/pages";

import DiplomeForm from "./pages/candidat/pages/parcours/DiplomeForm";

// Directeur de Pôle

import DirecteurPoleLayout from "./pages/directeur-pole/DirecteurPoleLayout";

import {
  SujetsPage,
  CandidatsPage,
  CalendrierPage,
  CommuniquerPage,
  InscriptionPage
} from "./pages/directeur-pole/pages";

import ResultatsPolePage from "./pages/directeur-pole/pages/ResultatsPage";

// Autres imports

import NotFound from "./pages/NotFound";

import { getCandidatParcours } from "./api/candidatService";


// =========================================
// PROTECTION DE LA POSTULATION DU CANDIDAT
// =========================================

const CanPostuler = ({
                       children
                     }: {
  children: JSX.Element
}) => {

  const [isAllowed, setIsAllowed] =
      useState<boolean | null>(null);

  useEffect(() => {

    const checkParcours = async () => {

      const type = localStorage.getItem('parcoursType');

      if (!type) {
        return setIsAllowed(false);
      }

      try {

        const res = await getCandidatParcours();

        const diplomes = res.results || [];

        const hasBac = diplomes.some(
            (d: any) => d.type === 'BAC'
        );

        if (type === 'UNIVERSITAIRE') {

          const hasBac2 = diplomes.some(
              (d: any) => d.type === 'BAC+2'
          );

          const hasLicence = diplomes.some(
              (d: any) => d.type === 'LICENCE'
          );

          const hasMaster = diplomes.some(
              (d: any) => d.type === 'MASTER'
          );

          setIsAllowed(
              hasBac && hasBac2 && hasLicence && hasMaster
          );

        } else if (type === 'INGENIEUR') {

          const hasIngenieur = diplomes.some(
              (d: any) => d.type === 'INGENIEUR'
          );

          setIsAllowed(
              hasBac && hasIngenieur
          );

        } else {

          setIsAllowed(false);
        }

      } catch {

        setIsAllowed(false);
      }
    };

    checkParcours();

  }, []);

  if (isAllowed === null) {

    return (
        <div className="p-10 text-center">
          Vérification...
        </div>
    );
  }

  if (!isAllowed) {

    return (

        <div className="p-10 text-center text-red-600">

          <h2 className="text-xl font-bold">
            Accès refusé
          </h2>

          <p>
            Veuillez compléter votre parcours académique
            avant de postuler.
          </p>

          <Link
              to="/candidat-dashboard/parcours"
              className="text-blue-500 underline"
          >
            Aller au parcours
          </Link>

        </div>
    );
  }

  return children;
};


// =========================================
// APPLICATION PRINCIPALE
// =========================================

const queryClient = new QueryClient();

const App = () => (

    <QueryClientProvider client={queryClient}>

      <ToastProvider>

        <BrowserRouter>

          <Routes>
            <Route path="/coordonnateur-dashboard" element={<EspaceAutorise role="coordonnateur"><Coordonnateur /></EspaceAutorise>} />

            {/* PAGES PUBLIQUES */}

            <Route path="/" element={<Index />} />

            <Route path="/login" element={<Login />} />

            <Route path="/login/ced" element={<Login />} />

            <Route
                path="/candidat/pre-inscription"
                element={<PreInscription />}
            />

            <Route
                path="/verify-email"
                element={<VerifyEmail />}
            />

            <Route
                path="/resend-verification"
                element={<ResendVerification />}
            />

            <Route
                path="/mot-de-passe-oublie"
                element={<ForgotPassword />}
            />

            <Route
                path="/reset-password"
                element={<ResetPassword />}
            />

            <Route
                path="/laboratoires"
                element={<Laboratoires />}
            />

            <Route
                path="/formations"
                element={<Formations />}
            />

            <Route
                path="/calendrier"
                element={<Calendrier />}
            />


            {/* DIRECTEUR CED */}

            <Route
                path="/ced-dashboard"
                element={<EspaceAutorise role="directeur_ced"><DirecteurCedLayout /></EspaceAutorise>}
            >

              <Route
                  index
                  element={<Navigate to="candidats" replace />}
              />

              <Route
                  path="candidats"
                  element={<CedCandidatsPage />}
              />

              <Route
                  path="sujets"
                  element={<CedSujetsPage />}
              />

              <Route
                  path="resultats"
                  element={<CedResultatsPage />}
              />

              <Route
                  path="inscrits"
                  element={<CedInscritsPage />}
              />

            </Route>


            {/* DIRECTEUR DE LABORATOIRE */}

            <Route
                path="/labo-dashboard"
                element={<EspaceAutorise role="directeur_labo"><DirecteurLaboInterface /></EspaceAutorise>}
            />


            {/* SCOLARITE */}

            <Route
                path="/scolarite-dashboard"
                element={<EspaceAutorise role="scolarite"><Scolarite /></EspaceAutorise>}
            />


            {/* PROFESSEUR */}

            <Route
                path="/professeur-dashboard"
                element={<EspaceAutorise role="professeur"><ProfesseurLayout /></EspaceAutorise>}
            >

              <Route
                  index
                  element={<Navigate to="sujets" replace />}
              />

              <Route
                  path="sujets"
                  element={<ProfSujetsPage />}
              />

              <Route
                  path="commissions"
                  element={<ProfCommissionsPage />}
              />

              <Route
                  path="resultats"
                  element={<ProfResultatsPage />}
              />

              <Route
                  path="inscrits"
                  element={<ProfInscritsPage />}
              />

              <Route
                  path="mes-candidats"
                  element={<ProfMesCandidatsPage />}
              />

            </Route>


            {/* CANDIDAT */}

            <Route
                path="/candidat-dashboard"
                element={<EspaceAutorise role="candidat"><CandidatLayout /></EspaceAutorise>}
            >

              <Route
                  index
                  element={
                    <Navigate
                        to="info-personnelles"
                        replace
                    />
                  }
              />

              <Route
                  path="info-personnelles"
                  element={<InfoPersonnellesPage />}
              />

              <Route
                  path="parcours"
                  element={<ParcoursPage />}
              >

                <Route
                    index
                    element={<Navigate to="bac" replace />}
                />

                <Route
                    path="bac"
                    element={
                      <DiplomeForm
                          type="BAC"
                          titre="Baccalauréat"
                          description="Renseignez votre Bac"
                      />
                    }
                />

                <Route
                    path="dut"
                    element={
                      <DiplomeForm
                          type="BAC+2"
                          titre="Bac+2"
                          description="Renseignez votre Bac+2"
                      />
                    }
                />

                <Route
                    path="licence"
                    element={
                      <DiplomeForm
                          type="LICENCE"
                          titre="Licence"
                          description="Renseignez votre Licence"
                      />
                    }
                />

                <Route
                    path="master"
                    element={
                      <DiplomeForm
                          type="MASTER"
                          titre="Master"
                          description="Renseignez votre Master"
                      />
                    }
                />

                <Route
                    path="ingenieur"
                    element={
                      <DiplomeForm
                          type="INGENIEUR"
                          titre="Cycle Ingénieur"
                          description="Renseignez votre diplôme d'ingénieur"
                      />
                    }
                />

              </Route>

              <Route
                  path="postuler"
                  element={
                    <CanPostuler>
                      <PostulerPage />
                    </CanPostuler>
                  }
              />

              <Route
                  path="sujets-choisis"
                  element={<SujetsChoisisPage />}
              />

              <Route
                  path="notifications"
                  element={<NotificationsPage />}
              />

            </Route>


            {/* DIRECTEUR DE POLE */}

            <Route
                path="/pole-dashboard"
                element={<EspaceAutorise role="directeur_pole"><DirecteurPoleLayout /></EspaceAutorise>}
            >

              <Route
                  index
                  element={<Navigate to="sujets" replace />}
              />

              {/* Consulter les candidats */}

              <Route
                  path="candidats"
                  element={<CandidatsPage />}
              />

              {/* Consulter les sujets */}

              <Route
                  path="sujets"
                  element={<SujetsPage />}
              />

              {/* Consulter les résultats */}

              <Route
                  path="resultats"
                  element={<ResultatsPolePage />}
              />

              {/* Consulter les inscrits et télécharger le rapport */}

              <Route
                  path="inscription"
                  element={<InscriptionPage />}
              />

              {/* Gérer le calendrier */}

              <Route
                  path="calendrier"
                  element={<CalendrierPage />}
              />

              {/* Publier LP et LA */}

              <Route
                  path="communiquer"
                  element={<CommuniquerPage />}
              />

            </Route>


            {/* PAGE INTROUVABLE */}

            <Route
                path="*"
                element={<NotFound />}
            />

          </Routes>

        </BrowserRouter>

        <ToastViewport />

      </ToastProvider>

    </QueryClientProvider>
);

export default App;