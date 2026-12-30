import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { User, GraduationCap, FileText, Bell, BookOpen, Loader2 } from 'lucide-react';
import Header from '@/components/layout/Header';
import { getCandidatInfo, getCandidatFile, getCandidatNotifications, getCandidatParcours } from '@/api/candidatService';
import './candidat-theme.css';

const CandidatLayout: React.FC = () => {
  const [candidatInfo, setCandidatInfo] = useState<any>(null);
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
          const diplomesCount = parcours.results?.length || 0;
          const personalInfoCompleted = candidatData.cne && candidatData.cin ? 25 : 0;
          const parcoursCompleted = Math.min((diplomesCount / 2) * 50, 50);
          setProgressPercentage(Math.min(personalInfoCompleted + parcoursCompleted, 100));
        } catch { setProgressPercentage(25); }

      } catch (error) {
        // Fallback sur le localStorage si l'API échoue
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          setCandidatInfo(JSON.parse(storedUser));
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchCandidatData();
  }, [location.pathname, refreshKey]); // <-- SE DÉCLENCHE À CHAQUE CHANGEMENT DE PAGE

  // index.html (partagé) n'a pas de balise viewport : sans elle, un téléphone affiche la version ordinateur.
  // On l'ajoute pour l'espace candidat, et on remet la largeur par défaut (980) en partant.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1';
    document.head.appendChild(meta);
    return () => {
      meta.content = 'width=980';
    };
  }, []);

  // La photo est protégée : on la télécharge avec le token, puis on crée une adresse locale
  const pathPhoto = candidatInfo?.pathPhoto;
  useEffect(() => {
    if (!pathPhoto) return;
    let active = true;
    let url: string | undefined;
    getCandidatFile('photo')
      .then((file) => {
        if (!active) return;
        url = URL.createObjectURL(file);
        setPhotoUrl(url);
      })
      .catch(() => setPhotoUrl(undefined));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [pathPhoto]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  // Appelé par les pages après un enregistrement, pour mettre à jour la photo, le nom et la progression
  const refreshMenu = () => setRefreshKey((key) => key + 1);

  const navItems = [
    { path: '/candidat-dashboard/info-personnelles', label: 'Informations personnelles', court: 'Infos', icon: User },
    { path: '/candidat-dashboard/parcours', label: 'Parcours académique', court: 'Parcours', icon: GraduationCap },
    { path: '/candidat-dashboard/postuler', label: 'Postuler', court: 'Postuler', icon: FileText },
    { path: '/candidat-dashboard/sujets-choisis', label: 'Sujets choisis', court: 'Choix', icon: BookOpen },
    { path: '/candidat-dashboard/notifications', label: 'Notifications', court: 'Alertes', icon: Bell, badge: notificationCount }
  ];

  // Effet 3D : incline la carte .cd-tilt qui se trouve sous la souris
  const handleTilt = (e: React.MouseEvent) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('.cd-tilt');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--cd-ry', `${x * 12}deg`);
    card.style.setProperty('--cd-rx', `${-y * 12}deg`);
  };

  // "info-personnelles", "parcours"... : sert à animer seulement le changement de page
  const section = location.pathname.split('/')[2];

  const getInitials = (nom: string, prenom: string) => `${prenom?.charAt(0) || ''}${nom?.charAt(0) || ''}`.toUpperCase();

  // Au premier chargement seulement : ensuite le menu reste affiché quand on change de page
  if (isLoading && !candidatInfo) return (
    <>
      <Header />
      <div className="cd-app">
        <div className="cd-loading" role="status"><Loader2 className="cd-spin" /> Chargement de votre espace...</div>
      </div>
    </>
  );

  return (
    <>
      <Header />
      <div className="cd-app" onMouseMove={handleTilt}>
        <div className="cd-shell">

          <aside className="cd-side">
            {/* PROFIL */}
            <div className="cd-profile cd-tilt">
              <div className="cd-portrait cd-portrait-menu cd-plan-2">
                <div className="cd-portrait-cadre" />
                <div className="cd-portrait-photo">
                  {photoUrl
                    ? <img src={photoUrl} alt="Votre photo de profil" className="cd-portrait-img" />
                    : getInitials(candidatInfo?.nom, candidatInfo?.prenom)}
                </div>
              </div>
              <div className="cd-profile-text cd-plan-1">
                <p className="cd-profile-name">{candidatInfo?.prenom} {candidatInfo?.nom}</p>
                <p className="cd-profile-mail">{candidatInfo?.email}</p>
                <div className="cd-progress">
                  <div className="cd-progress-text"><span>Dossier rempli</span><strong>{progressPercentage} %</strong></div>
                  <div className="cd-progress-bar"><div className="cd-progress-fill" style={{ width: `${progressPercentage}%` }} /></div>
                </div>
              </div>
            </div>

            {/* NAVIGATION (barre en bas de l'écran sur mobile) */}
            <nav className="cd-nav" aria-label="Menu candidat">
              {navItems.map((item) => (
                <NavLink key={item.path} to={item.path}
                  className={({ isActive }) => isActive ? 'cd-nav-link cd-nav-active' : 'cd-nav-link'}>
                  <item.icon className="cd-nav-icon" />
                  <span className="cd-nav-court">{item.court}</span>
                  <span className="cd-nav-long">{item.label}</span>
                  {!!item.badge && <span className="cd-nav-badge">{item.badge}</span>}
                </NavLink>
              ))}
            </nav>
          </aside>

          <main className="cd-main">
            <motion.div key={section}
              initial={reduceMotion ? false : { opacity: 0, x: 70, rotateY: -14, transformPerspective: 1400 }}
              animate={{ opacity: 1, x: 0, rotateY: 0, transformPerspective: 1400 }}
              transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ transformOrigin: 'left center' }}>
              <Outlet context={refreshMenu} />
            </motion.div>
          </main>
        </div>
      </div>
    </>
  );
};

export default CandidatLayout;
