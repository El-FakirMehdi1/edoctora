import Suivi from "@/components/Suivi";
import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { User, GraduationCap, FileText, Bell, BookOpen, Loader2 } from 'lucide-react';
import Workspace from '@/components/layout/Workspace';
import { getCandidatInfo, getCandidatFile, getCandidatNotifications, getCandidatParcours, CandidatResponse } from '@/api/candidatService';
import './candidat-theme.css';

const CandidatLayout: React.FC = () => {
  const [candidatInfo, setCandidatInfo] = useState<CandidatResponse | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [notificationCount, setNotificationCount] = useState(0);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const reduceMotion = useReducedMotion();
  const location = useLocation(); // <-- ÉCOUTE LES CHANGEMENTS DE PAGE

  useEffect(() => {
    const fetchCandidatData = async () => {
      setIsLoading(true);
      try {
        // 1. Récupérer les infos du candidat
        const candidatData = await getCandidatInfo();
        setCandidatInfo(candidatData);

        // 2. Mettre à jour le localStorage avec la nouvelle photo
        localStorage.setItem('user', JSON.stringify({
          nom: candidatData.nom,
          prenom: candidatData.prenom,
          email: candidatData.email,
          pathPhoto: candidatData.pathPhoto
        }));

        // 3. Compter les notifications
        try {
          const notifications = await getCandidatNotifications();
          setNotificationCount(notifications.results?.length || 0);
        } catch { setNotificationCount(0); }

        // 4. Calculer la progression
        try {
          const parcours = await getCandidatParcours();
          const complets = new Set(parcours.results?.filter(d =>
            ['DIPLOME', 'RELEVE'].every(type => d.annexes?.some(a => a.typeAnnexe === type))
          ).map(d => d.type.toUpperCase()));
          const fraction = (types: string[]) => types.filter(type => complets.has(type)).length / types.length;
          const personalInfoCompleted = candidatData.cne && candidatData.cin ? 25 : 0;
          const parcoursCompleted = Math.round(50 * Math.max(fraction(["BAC", "INGENIEUR"]), fraction(["BAC", "BAC+2", "LICENCE", "MASTER"])));
          setProgressPercentage(Math.min(personalInfoCompleted + parcoursCompleted + (candidatData.pathCv ? 15 : 0) + (candidatData.pathPhoto ? 10 : 0), 100));
        } catch { setProgressPercentage(25); }

      } catch {
        setCandidatInfo(null);
        setNotificationCount(0);
        setProgressPercentage(0);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCandidatData();
  }, [location.pathname, refreshKey]); // <-- SE DÉCLENCHE À CHAQUE CHANGEMENT DE PAGE

  useEffect(() => {
    if (document.querySelector('meta[name=viewport]')) return;
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1';
    document.head.appendChild(meta);
    return () => {
      meta.remove();
    };
  }, []);

  // La photo est protégée : on la télécharge avec le token, puis on crée une adresse locale
  const pathPhoto = candidatInfo?.pathPhoto;
  useEffect(() => {
    if (!pathPhoto) {
      setPhotoUrl(undefined);
      return;
    }
    let active = true;
    let url: string | undefined;
    getCandidatFile('photo')
      .then((file) => {
        if (!active) return;
        url = URL.createObjectURL(file);
        setPhotoUrl(url);
      })
      .catch(() => { if (active) setPhotoUrl(undefined); });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [pathPhoto, refreshKey]);

  // Appelé par les pages après un enregistrement, pour mettre à jour la photo, le nom et la progression
  const refreshMenu = () => setRefreshKey((key) => key + 1);

  const navItems = [
    { path: '/candidat-dashboard/info-personnelles', label: 'Informations personnelles', court: 'Infos', icon: User },
    { path: '/candidat-dashboard/parcours', label: 'Parcours académique', court: 'Parcours', icon: GraduationCap },
    { path: '/candidat-dashboard/postuler', label: 'Postuler', court: 'Postuler', icon: FileText },
    { path: '/candidat-dashboard/sujets-choisis', label: 'Sujets choisis', court: 'Choix', icon: BookOpen },
    { path: '/candidat-dashboard/notifications', label: 'Notifications', court: 'Alertes', icon: Bell, badge: notificationCount }
  ];

  // "info-personnelles", "parcours"... : sert à animer seulement le changement de page
  const suivi = React.useRef<HTMLDetailsElement>(null);
  const section = location.pathname.split('/')[2];

  const getInitials = (nom: string, prenom: string) => `${prenom?.charAt(0) || ''}${nom?.charAt(0) || ''}`.toUpperCase();

  // Au premier chargement seulement : ensuite le menu reste affiché quand on change de page
  if (isLoading && !candidatInfo) return (
    <>
      <Workspace role="candidat">
      <div className="cd-app">
        <div className="cd-loading" role="status"><Loader2 className="cd-spin" /> Chargement de votre espace...</div>
      </div>
      </Workspace>
    </>
  );

  return (
    <>
      <Workspace role="candidat">
      <div className="cd-app">
        <div className="student">
          <aside className="student-pass"><header className="passport">
            <div className="portrait">{photoUrl?<img src={photoUrl} alt="Votre photo de profil"/>:getInitials(candidatInfo?.nom,candidatInfo?.prenom)}</div>
            <div className="student-name">
             <strong dir="auto">{candidatInfo?.prenom} {candidatInfo?.nom}</strong>
             <span>{candidatInfo?.email}</span>
            </div>
            <div className="completion">
             <label htmlFor="dossier">Dossier rempli <b>{progressPercentage} %</b></label>
             <progress id="dossier" value={progressPercentage} max="100"/>
            </div>
            <a href="#suivi" onClick={() => { if (suivi.current) suivi.current.open = true; }}>Suivi du dossier ↓</a>
          </header>
          <nav className="student-nav" aria-label="Menu candidat">
           {navItems.map(item=><NavLink key={item.path} to={item.path}>
            <item.icon size={19}/><span>{item.label}</span><small>{item.court}</small>{!!item.badge&&<b>{item.badge}</b>}
           </NavLink>)}
          </nav></aside>

          <main className="student-content">
            <motion.div key={section}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ transformOrigin: 'left center' }}>
              <Outlet context={refreshMenu} />
              <details ref={suivi} className="cd-card mt-4" id="suivi"><summary className="cursor-pointer font-semibold">Suivi du dossier</summary><Suivi /></details>
            </motion.div>
          </main>
        </div>
      </div>
      </Workspace>
    </>
  );
};

export default CandidatLayout;
