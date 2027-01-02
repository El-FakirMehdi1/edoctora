import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Award, BookOpen, Check, CheckCircle, GraduationCap, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCandidatParcours } from '@/api/candidatService';

type ParcoursType = 'UNIVERSITAIRE' | 'INGENIEUR' | null;

interface Step {
  id: string;
  type: string;
  path: string;
  label: string;
  completed: boolean;
  required: boolean;
}

const ParcoursPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [parcoursType, setParcoursType] = useState<ParcoursType>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshMenu = useOutletContext<() => void>();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const savedChoice = localStorage.getItem('parcoursType') as ParcoursType;
    if (savedChoice) {
      setParcoursType(savedChoice);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!parcoursType) return;

    const baseSteps: Step[] = [
      { id: 'bac', type: 'BAC', path: '/candidat-dashboard/parcours/bac', label: 'Baccalauréat', completed: false, required: true },
    ];

    const universitaireSteps: Step[] = [
      ...baseSteps,
      { id: 'dut', type: 'BAC+2', path: '/candidat-dashboard/parcours/dut', label: 'Bac+2', completed: false, required: true },
      { id: 'licence', type: 'LICENCE', path: '/candidat-dashboard/parcours/licence', label: 'Licence', completed: false, required: true },
      { id: 'master', type: 'MASTER', path: '/candidat-dashboard/parcours/master', label: 'Master', completed: false, required: true },
    ];

    const ingenieurSteps: Step[] = [
      ...baseSteps,
      { id: 'ingenieur', type: 'INGENIEUR', path: '/candidat-dashboard/parcours/ingenieur', label: 'Cycle Ingénieur', completed: false, required: true },
    ];

    setSteps(parcoursType === 'UNIVERSITAIRE' ? universitaireSteps : ingenieurSteps);
  }, [parcoursType]);

  useEffect(() => {
    if (!parcoursType || steps.length === 0) return;

    const fetchData = async () => {
      try {
        const res = await getCandidatParcours();
        const diplomes = res.results || [];
        setSteps(prev => prev.map(s => ({ // <-- ICI c'était 'a' au lieu de 's'
          ...s,
          // Complet seulement si le diplôme ET le relevé sont joints
          completed: diplomes.some((d) => d.type?.toUpperCase() === s.type &&
            d.annexes?.some(a => a.typeAnnexe === 'DIPLOME') &&
            d.annexes?.some(a => a.typeAnnexe === 'RELEVE'))
        })));
      } catch {
        setSteps(prev => prev.map(step => ({ ...step, completed: false })));
      }
    };
    fetchData();
  }, [parcoursType, steps.length, refreshKey]);

  // Appelé par DiplomeForm après un enregistrement : met à jour les étapes et le menu
  const handleSaved = () => {
    setRefreshKey((key) => key + 1);
    refreshMenu?.();
  };

  const handleSelectParcours = (type: ParcoursType) => {
    setParcoursType(type);
    localStorage.setItem('parcoursType', type as string);
    navigate('/candidat-dashboard/parcours/bac');
  };

  const handleResetParcours = () => {
    localStorage.removeItem('parcoursType');
    setParcoursType(null);
    setSteps([]);
    navigate('/candidat-dashboard/parcours');
  };

  if (isLoading) return <div className="cd-loading" role="status"><Loader2 className="cd-spin" /> Chargement...</div>;

  // ÉCRAN 1 : Sélection du parcours
  if (!parcoursType) {
    return (
      <div className="cd-page">
        <div>
          <h2 className="cd-title">Quel est votre parcours ?</h2>
          <p className="cd-lead">Votre choix détermine les diplômes à joindre. Vous pourrez le changer.</p>
        </div>

        <div className="cd-choices">
          <button type="button" className="cd-choice cd-choice-nuit cd-tilt" onClick={() => handleSelectParcours('UNIVERSITAIRE')}>
            <BookOpen className="cd-choice-icon cd-plan-2" />
            <span className="cd-choice-title cd-plan-1">Parcours universitaire</span>
            <span className="cd-choice-list">
              {['Baccalauréat', 'Bac+2 (DUT, BTS, DEUG...)', 'Licence', 'Master'].map((label) => (
                <span key={label} className="cd-choice-item"><Check className="cd-icon" /> {label}</span>
              ))}
            </span>
            <span className="cd-choice-go cd-plan-1">Choisir ce parcours <ArrowRight className="cd-icon" /></span>
          </button>

          <button type="button" className="cd-choice cd-tilt" onClick={() => handleSelectParcours('INGENIEUR')}>
            <Award className="cd-choice-icon cd-plan-2" />
            <span className="cd-choice-title cd-plan-1">Parcours ingénieur</span>
            <span className="cd-choice-list">
              {['Baccalauréat', "Diplôme d'ingénieur (Bac+5)"].map((label) => (
                <span key={label} className="cd-choice-item"><Check className="cd-icon" /> {label}</span>
              ))}
            </span>
            <span className="cd-choice-go cd-plan-1">Choisir ce parcours <ArrowRight className="cd-icon" /></span>
          </button>
        </div>
      </div>
    );
  }

  // ÉCRAN 2 : Navigation et formulaires
  const completedRequired = steps.filter(s => s.required && s.completed).length;
  const totalRequired = steps.filter(s => s.required).length;
  const isParcoursComplete = totalRequired > 0 && completedRequired === totalRequired;

  return (
    <div className="cd-page">
      <div className="cd-head">
        <div>
          <h2 className="cd-title">Parcours académique</h2>
          <p className="cd-lead">Étapes complètes : {completedRequired} sur {totalRequired}. Une étape est complète avec ses deux PDF.</p>
        </div>
        <Button variant="outline" onClick={handleResetParcours}>
          <RefreshCw className="cd-icon" /> Changer de parcours
        </Button>
      </div>

      <nav className="cd-path" aria-label="Étapes du parcours">
        {steps.map(step => (
          <NavLink
            key={step.id}
            to={step.path}
            className={({ isActive }) =>
              `cd-step ${step.completed ? 'cd-step-done' : ''} ${isActive ? 'cd-step-active' : ''}`}
          >
            <span className="cd-step-node">
              {step.completed ? <Check className="cd-icon cd-step-icon" /> : <GraduationCap className="cd-icon cd-step-icon" />}
            </span>
            {step.label}
          </NavLink>
        ))}
      </nav>

      {isParcoursComplete && (
        <div className="cd-note cd-note-ok" role="status">
          <CheckCircle className="cd-note-icon" />
          <p>Votre parcours est complet. <NavLink to="/candidat-dashboard/postuler" className="cd-link">Choisir mes sujets</NavLink></p>
        </div>
      )}

      {/* key : obligatoire, elle remet le formulaire à zéro quand on change de diplôme */}
      <motion.div key={location.pathname}
        initial={reduceMotion ? false : { opacity: 0, y: 30, rotateX: 10, transformPerspective: 1200 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, transformPerspective: 1200 }}
        transition={{ duration: 0.4 }}>
        <Outlet context={handleSaved} />
      </motion.div>
    </div>
  );
};

export default ParcoursPage;
