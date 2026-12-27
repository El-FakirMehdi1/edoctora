import api from '@/api/api';
import { clearSession } from '@/utils/session';
import React, { useState, useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Calendar,
  FileText,
  UserCheck,
  LogOut,
  GraduationCap,
  User,
  Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import Header from '@/components/layout/Header';

interface LoggedProfesseur {
  nom: string;
  prenom: string;
  email: string;
  grade?: string;
}

const ProfesseurLayout: React.FC = () => {
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
  const [loggedProfesseur, setLoggedProfesseur] = useState<LoggedProfesseur | null>(null);

  useEffect(() => {
    let active = true;
    api.get<LoggedProfesseur>('/api/get-user-info/professeur')
      .then(({ data }) => { if (active) setLoggedProfesseur(data); })
      .catch(() => {
        if (active) setLoggedProfesseur({ nom: '', prenom: '', email: '' });
      });
    return () => { active = false; };
  }, []);

  const handleLogout = () => {
    clearSession();
    window.location.href = '/login';
    setShowLogoutConfirmation(false);
  };

  const navItems = [
    { path: '/professeur-dashboard/sujets', label: 'Mes Sujets', icon: BookOpen },
    { path: '/professeur-dashboard/commissions', label: 'Commissions', icon: Calendar },
    { path: '/professeur-dashboard/resultats', label: 'Résultats', icon: FileText },
    { path: '/professeur-dashboard/inscrits', label: 'Inscrits', icon: UserCheck },
    { path: '/professeur-dashboard/mes-candidats', label: 'Mes Candidats', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header activeRole="professeur" />
      
      {/* Hero Section */}
      <section className="py-8 lg:py-16 bg-gradient-to-r from-primary/5 to-secondary/5 mt-20">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto text-center"
          >
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">
              Espace Professeur
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Gestion de vos sujets de recherche, commissions et résultats
            </p>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 lg:px-8 py-8">
        {/* Navigation */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="w-6 h-6" />
            <h2 className="text-xl font-semibold">Actions Professeur</h2>
          </div>
          <nav className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    "flex items-center justify-center gap-2 px-4 py-2 rounded-md border transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background hover:bg-muted border-input"
                  )
                }
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Page Content */}
        <Outlet />
      </div>
    </div>
  );
};

export default ProfesseurLayout;
