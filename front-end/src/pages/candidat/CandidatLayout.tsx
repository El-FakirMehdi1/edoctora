import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User, GraduationCap, FileText, Bell, BookOpen, LogOut,
  ChevronRight, Mail, CheckCircle2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import Header from '@/components/layout/Header';
import { getCandidatInfo, getCandidatFile, getCandidatNotifications, getCandidatParcours } from '@/api/candidatService';

const CandidatLayout: React.FC = () => {
  const [candidatInfo, setCandidatInfo] = useState<any>(null);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [notificationCount, setNotificationCount] = useState(0);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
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
  }, [location.pathname]); // <-- SE DÉCLENCHE À CHAQUE CHANGEMENT DE PAGE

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

  const navItems = [
    { path: '/candidat-dashboard/info-personnelles', label: 'Informations Personnelles', icon: User, description: 'Gérer vos données' },
    { path: '/candidat-dashboard/parcours', label: 'Parcours Académique', icon: GraduationCap, description: 'Votre historique' },
    { path: '/candidat-dashboard/postuler', label: 'Postuler', icon: FileText, description: 'Choisir des sujets' },
    { path: '/candidat-dashboard/sujets-choisis', label: 'Sujets Choisis', icon: BookOpen, description: 'Vos candidatures' },
    { path: '/candidat-dashboard/notifications', label: 'Notifications', icon: Bell, description: 'Convocations et résultats', badge: notificationCount }
  ];

  const getInitials = (nom: string, prenom: string) => `${prenom?.charAt(0) || ''}${nom?.charAt(0) || ''}`.toUpperCase();

  if (isLoading) return <div className="p-10 text-center">Chargement...</div>;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 lg:px-8 py-6 mt-16">
        <div className="flex flex-col lg:flex-row gap-6">
          
          <aside className="w-full lg:w-[30%] lg:max-w-xs">
            <div className="lg:sticky lg:top-32 space-y-4">
              
              {/* CARTE PROFIL */}
              <Card className="overflow-hidden">
                <div className="bg-gradient-to-r from-primary to-primary/80 p-6 text-center">
                  <Avatar className="w-20 h-20 mx-auto border-4 border-white shadow-lg">
                   <AvatarImage src={photoUrl} />
                    <AvatarFallback className="text-lg font-semibold bg-white text-primary">
                      {candidatInfo ? getInitials(candidatInfo.nom, candidatInfo.prenom) : 'C'}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <CardContent className="p-4 text-center">
                  <h3 className="font-semibold text-gray-900">
                    {candidatInfo?.prenom} {candidatInfo?.nom}
                  </h3>
                  <div className="flex items-center justify-center gap-1 text-sm text-gray-500 mt-1">
                    <Mail className="w-3 h-3" />
                    <span className="truncate">{candidatInfo?.email}</span>
                  </div>
                </CardContent>
              </Card>

              {/* NAVIGATION */}
              <Card>
                <CardContent className="p-2">
                  <nav className="space-y-1">
                    {navItems.map((item) => {
                      const isActive = location.pathname === item.path || 
                        (item.path.includes('parcours') && location.pathname.includes('parcours'));
                      return (
                        <NavLink key={item.path} to={item.path}
                          className={cn(
                            "flex items-center gap-3 px-3 py-3 rounded-lg transition-all duration-200 group",
                            isActive ? "bg-primary text-white shadow-sm" : "text-gray-700 hover:bg-gray-100"
                          )}
                        >
                          <item.icon className={cn("w-5 h-5", isActive ? "text-white" : "text-gray-400")} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-sm">{item.label}</span>
                              {!!item.badge && (
                                <Badge variant={isActive ? "secondary" : "destructive"} className="ml-2 text-xs">
                                  {item.badge}
                                </Badge>
                              )}
                            </div>
                            <p className={cn("text-xs truncate mt-0.5", isActive ? "text-white/80" : "text-gray-400")}>
                              {item.description}
                            </p>
                          </div>
                          <ChevronRight className={cn("w-4 h-4", isActive ? "text-white" : "text-gray-300")} />
                        </NavLink>
                      );
                    })}
                  </nav>
                </CardContent>
              </Card>

              {/* PROGRESSION */}
              <Card>
                <CardContent className="p-4">
                  <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" /> Progression du dossier
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Complétude</span>
                      <span className="font-medium text-primary">{progressPercentage}%</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${progressPercentage}%` }}
                        transition={{ duration: 0.8 }} className="h-full bg-gradient-to-r from-primary to-green-500 rounded-full" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </aside>

          <main className="flex-1 lg:w-[70%]">
            <motion.div key={location.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
              <Outlet />
            </motion.div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default CandidatLayout;