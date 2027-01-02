import { accessForRequest } from '@/api/authService';

import { hasRole, isTokenExpired } from '@/utils/authUtils';

function EspaceAutorise({ role, children }: { role: string; children: React.ReactNode }) {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('access_token') || localStorage.getItem('token');
  const [echec,marquer]=useState<boolean|null>(null)
  const expire=isTokenExpired(token)
  useEffect(()=>{
    if(!expire||!token||echec)return
    let active=true
    accessForRequest().then(t=>{if(active)marquer(!t||isTokenExpired(t))})
    return ()=>{active=false}
  },[expire,token,echec])
  if (!token || echec) return <Navigate to="/login" replace />;
  if (expire) return <p role="status">Vérification de la session…</p>
  if (!hasRole(token, role)) return <Navigate to="/login" replace />;
  return children;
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
  useLocation,
} from "react-router-dom";

import {lazy, Suspense, useEffect, useState} from "react";
const Coordonnateur = lazy(() => import("./pages/coordonnateur/Coordonnateur"));

// Pages publiques et authentification

import { Editorial } from "./pages/home/Editorial";
import Explorer from "./pages/home/Explorer";
import Index from "./pages/home/Index";
const Login = lazy(() => import("./pages/auth/Login"));
const PreInscription = lazy(() => import("./pages/auth/PreInscription"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));
const ResendVerification = lazy(() => import("./pages/auth/ResendVerification"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
import Laboratoires from "./pages/home/Laboratoires";
import Formations from "./pages/home/Formations";
import Calendrier from "./pages/home/Calendrier";

// Directeur CED

const DirecteurCedLayout = lazy(() => import("./pages/directeur-ced/DirecteurCedLayout"));

const CedCandidatsPage = lazy(() => import("./pages/directeur-ced/pages/CandidatsPage"));
const CedSujetsPage = lazy(() => import("./pages/directeur-ced/pages/SujetsPage"));
const CedResultatsPage = lazy(() => import("./pages/directeur-ced/pages/ResultatsPage"));
const CedInscritsPage = lazy(() => import("./pages/directeur-ced/pages/InscritsPage"));

// Directeur de laboratoire

const DirecteurLaboInterface = lazy(() => import("./pages/directeur-labo/DirecteurLabo"));

// Scolarité

const Scolarite = lazy(() => import("./pages/scolarite/Scolarite"));

// Professeur

const ProfesseurLayout = lazy(() => import("./pages/professeur/ProfesseurLayout"));

const ProfSujetsPage = lazy(() => import("./pages/professeur/pages/SujetsPage"));
const ProfCommissionsPage = lazy(() => import("./pages/professeur/pages/CommissionsPage"));
const ProfResultatsPage = lazy(() => import("./pages/professeur/pages/ResultatsPage"));
const ProfInscritsPage = lazy(() => import("./pages/professeur/pages/InscritsPage"));
const ProfMesCandidatsPage = lazy(() => import("./pages/professeur/pages/MesCandidatsPage"));

// Candidat

const CandidatLayout = lazy(() => import("./pages/candidat/CandidatLayout"));

const InfoPersonnellesPage = lazy(() => import("./pages/candidat/pages/InfoPersonnellesPage"));
const ParcoursPage = lazy(() => import("./pages/candidat/pages/ParcoursPage"));
const PostulerPage = lazy(() => import("./pages/candidat/pages/PostulerPage"));
const SujetsChoisisPage = lazy(() => import("./pages/candidat/pages/SujetsChoisisPage"));
const NotificationsPage = lazy(() => import("./pages/candidat/pages/NotificationsPage"));

const DiplomeForm = lazy(() => import("./pages/candidat/pages/parcours/DiplomeForm"));

// Directeur de Pôle

const DirecteurPoleLayout = lazy(() => import("./pages/directeur-pole/DirecteurPoleLayout"));

const SujetsPage = lazy(() => import("./pages/directeur-pole/pages/SujetsPage"));
const CandidatsPage = lazy(() => import("./pages/directeur-pole/pages/CandidatsPage"));
const CalendrierPage = lazy(() => import("./pages/directeur-pole/pages/CalendrierPage"));
const CommuniquerPage = lazy(() => import("./pages/directeur-pole/pages/CommuniquerPage"));
const InscriptionPage = lazy(() => import("./pages/directeur-pole/pages/InscriptionPage"));

const ResultatsPolePage = lazy(() => import("./pages/directeur-pole/pages/ResultatsPage"));

// Autres imports

import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function RoutePosition(){
  const {pathname}=useLocation()
  useEffect(()=>{window.scrollTo({top:0,behavior:"instant"})},[pathname])
  return null
}

const App = () => (

    <QueryClientProvider client={queryClient}>

      <ToastProvider>

        <BrowserRouter>
          <RoutePosition/>

          <Suspense fallback={<div className="route-skeleton" role="status">Chargement de la page…</div>}>
          <Routes>
            <Route path="/coordonnateur-dashboard" element={<EspaceAutorise role="coordonnateur"><Coordonnateur /></EspaceAutorise>} />

            {/* PAGES PUBLIQUES */}

            <Route path="/" element={<Index />} />
            {["/recherche","/ced","/sujets","/etablissements"].map(path=><Route key={path} path={path} element={<Explorer/>}/>)}
            <Route path="/guide" element={<Editorial page="guide"/>}/>
            <Route path="/description" element={<Editorial page="pole"/>}/>
            <Route path="/actualites" element={<Editorial page="news"/>}/>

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
                    <PostulerPage />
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
          </Suspense>

        </BrowserRouter>

        <ToastViewport />

      </ToastProvider>

    </QueryClientProvider>
);

export default App;