import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  GraduationCap,
  CheckCircle2,
  Circle,
  AlertCircle,
  BookOpen,
  Award,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getCandidatParcours } from "@/api/candidatService";

type ParcoursType = "UNIVERSITAIRE" | "INGENIEUR" | null;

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

  useEffect(() => {
    const savedChoice = localStorage.getItem("parcoursType") as ParcoursType;
    if (savedChoice) {
      setParcoursType(savedChoice);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!parcoursType) return;

    const baseSteps: Step[] = [
      {
        id: "bac",
        type: "BAC",
        path: "/candidat-dashboard/parcours/bac",
        label: "Baccalauréat",
        completed: false,
        required: true,
      },
    ];

    const universitaireSteps: Step[] = [
      ...baseSteps,
      {
        id: "dut",
        type: "BAC+2",
        path: "/candidat-dashboard/parcours/dut",
        label: "Bac+2",
        completed: false,
        required: true,
      },
      {
        id: "licence",
        type: "LICENCE",
        path: "/candidat-dashboard/parcours/licence",
        label: "Licence",
        completed: false,
        required: true,
      },
      {
        id: "master",
        type: "MASTER",
        path: "/candidat-dashboard/parcours/master",
        label: "Master",
        completed: false,
        required: true,
      },
    ];

    const ingenieurSteps: Step[] = [
      ...baseSteps,
      {
        id: "ingenieur",
        type: "INGENIEUR",
        path: "/candidat-dashboard/parcours/ingenieur",
        label: "Cycle Ingénieur",
        completed: false,
        required: true,
      },
    ];

    setSteps(
      parcoursType === "UNIVERSITAIRE" ? universitaireSteps : ingenieurSteps,
    );
  }, [parcoursType]);

  useEffect(() => {
    if (!parcoursType || steps.length === 0) return;

    const fetchData = async () => {
      try {
        const res = await getCandidatParcours();
        const diplomes = res.results || [];
        setSteps((prev) =>
          prev.map((s) => ({
            // <-- ICI c'était 'a' au lieu de 's'
            ...s,
            completed: diplomes.some(
              (d: any) => d.type?.toUpperCase() === s.type,
            ),
          })),
        );
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, [parcoursType, steps.length]);

  const handleSelectParcours = (type: ParcoursType) => {
    setParcoursType(type);
    localStorage.setItem("parcoursType", type as string);
    navigate("/candidat-dashboard/parcours/bac");
  };

  const handleResetParcours = () => {
    localStorage.removeItem("parcoursType");
    setParcoursType(null);
    setSteps([]);
    navigate("/candidat-dashboard/parcours");
  };

  if (isLoading) return <div className="p-10 text-center">Chargement...</div>;

  // ÉCRAN 1 : Sélection du parcours
  if (!parcoursType) {
    return (
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        <div className="text-center mb-8">
          <GraduationCap className="w-16 h-16 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold">
            Choisissez votre parcours académique
          </h2>
          <p className="text-gray-500 mt-2">
            Veuillez sélectionner le type de parcours qui correspond à votre
            situation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card
            className="cursor-pointer hover:border-primary transition-all"
            onClick={() => handleSelectParcours("UNIVERSITAIRE")}
          >
            <CardContent className="p-6 text-center">
              <BookOpen className="w-12 h-12 text-blue-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">Parcours Universitaire</h3>
              <p className="text-gray-600 mb-4">
                Bac + Bac+2 + Licence + Master
              </p>
              <ul className="text-sm text-left list-disc list-inside text-gray-500">
                <li>Baccalauréat obligatoire</li>
                <li>Bac+2 (DUT, BTS, DEUG...)</li>
                <li>Licence / Bachelor</li>
                <li>Master</li>
              </ul>
              <Button className="w-full mt-6">Choisir ce parcours</Button>
            </CardContent>
          </Card>

          <Card
            className="cursor-pointer hover:border-primary transition-all"
            onClick={() => handleSelectParcours("INGENIEUR")}
          >
            <CardContent className="p-6 text-center">
              <Award className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">Parcours Ingénieur</h3>
              <p className="text-gray-600 mb-4">
                Bac + Cycle Ingénieur (5 ans)
              </p>
              <ul className="text-sm text-left list-disc list-inside text-gray-500">
                <li>Baccalauréat obligatoire</li>
                <li>Diplôme d'ingénieur (Bac+5)</li>
              </ul>
              <Button className="w-full mt-6" variant="outline">
                Choisir ce parcours
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ÉCRAN 2 : Navigation et formulaires
  const completedRequired = steps.filter(
    (s) => s.required && s.completed,
  ).length;
  const totalRequired = steps.filter((s) => s.required).length;
  const isParcoursComplete = completedRequired === totalRequired;
  const progress =
    (steps.filter((s) => s.completed).length / steps.length) * 100;
  const isActive = (path: string) => location.pathname.includes(path);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <GraduationCap className="w-8 h-8 text-primary" />
          <h2 className="text-2xl font-bold">Parcours Académique</h2>
        </div>
        <Button variant="outline" size="sm" onClick={handleResetParcours}>
          Changer de parcours
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex justify-between mb-2">
            <span className="font-medium">
              Progression ({completedRequired}/{totalRequired} requis)
            </span>
            <span className="text-primary font-bold">
              {Math.round(progress)}%
            </span>
          </div>
          <Progress value={progress} className="h-2" />
          {isParcoursComplete && (
            <Badge className="bg-green-100 text-green-800 mt-2">
              <CheckCircle2 className="w-3 h-3 mr-1" /> Parcours complet ! Vous
              pouvez postuler.
            </Badge>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        {steps.map((step) => (
          <NavLink
            key={step.id}
            to={step.path}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all",
              isActive(step.path)
                ? "bg-primary text-white border-primary"
                : step.completed
                  ? "bg-green-50 text-green-700 border-green-200" // <-- LIGNE CORRIGÉE
                  : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100",
            )}
          >
            {step.completed ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Circle className="w-4 h-4" />
            )}
            {step.label}
            {step.required && <span className="text-red-500">*</span>}
          </NavLink>
        ))}
      </div>

      <div className="mt-4">
        <Outlet />
      </div>
    </div>
  );
};

export default ParcoursPage;
