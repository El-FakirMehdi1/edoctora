import { usePeriodes } from '@/components/Campagne';
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Calendar,
  MapPin,
  Clock,
  FileText,
  CheckCircle,
  Loader2,
  AlertCircle,
  Download,
  ExternalLink,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import {
  getCandidatNotifications,
  getCandidatPostulations,
  chooseFinalSujet,
  NotificationResponse,
  PostulationResponse,
} from "@/api/candidatService";

// ================= INTERFACES =================

interface Commission {
  dateCommission?: string;
  heure?: string;
  lieu?: string;
}

interface Notification {
  id: number;
  type?: string;
  sujet: { titre: string };
  commission: Commission;
}

interface Resultat {
  id: number;
  sujet: { titre: string };
  selected: boolean;
  status: "accepted" | "pending" | "rejected" | "waiting" | "absent" | "conflict";
}

// ================= COMPONENT =================

const NotificationsPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const {data: periodes}=usePeriodes()
  const choixOuvert=periodes?.some(p=>p.action==='CHOIX' && p.etat==='Ouverte')
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [resultats, setResultats] = useState<Resultat[]>([]);
  const [showDossierModal, setShowDossierModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // ================= FETCH DATA =================

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // -------- NOTIFICATIONS --------

        const notificationsResponse = await getCandidatNotifications();


        const notifData = notificationsResponse?.results;

        if (!Array.isArray(notifData)) {
          throw new Error("Format invalide des notifications");
        }


        const formattedNotifications: Notification[] = notifData.map((n) => ({
          id: n.id,
          type: n.type,
          sujet: {
            titre: n.sujet?.titre || n.sujetTitre || "Sujet non disponible",
          },
          commission: {
            dateCommission:
              n.dateCommission || n.commission?.dateCommission || "",
            heure: n.heure || n.commission?.heure || "",
            lieu: n.lieu || n.commission?.lieu || "",
          },
        }));

        setNotifications(formattedNotifications);

        // -------- POSTULATIONS --------

        const postulationsResponse = await getCandidatPostulations();


        const postulations: PostulationResponse[] =
          postulationsResponse?.results ?? [];

        const formattedResultats: Resultat[] = postulations.map((p) => {
          let status: "accepted" | "pending" | "rejected" | "waiting" | "absent" | "conflict" = "pending";
          const decisions = new Set<string>()
          for (const n of notifData) {
            if (!p.sujet?.id || n.sujet?.id !== p.sujet.id) continue
            switch (n.type?.toUpperCase()) {
              case 'RESULTAT_LP': case 'RESULTAT_ACCEPTE': decisions.add('accepted'); break
              case 'RESULTAT_LA': case 'RESULTAT_ATTENTE': decisions.add('waiting'); break
              case 'RESULTAT_ABSENT': decisions.add('absent'); break
              case 'RESULTAT_REJECT': case 'RESULTAT_NOT_ADMIS': decisions.add('rejected'); break
            }
          }
          if (decisions.size > 1) status='conflict'
          else if (decisions.has('accepted')) status='accepted'
          else if (decisions.has('waiting')) status='waiting'
          else if (decisions.has('absent')) status='absent'
          else if (decisions.has('rejected')) status='rejected'

          return {
            id: p.id,
            sujet: {
              titre: p.sujet?.titre || p.sujetTitre || "Sujet non disponible",
            },
            selected: p.selected ?? false,
            status,
          };
        });

        setResultats(formattedResultats);
      } catch (err) {
        console.error("Error loading candidate notifications:", err);
        setError("Impossible de charger les notifications.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // ================= CHOOSE FINAL SUBJECT =================

  const [choixEnCours, setChoixEnCours] = useState(false);
  const handleChooseSubject = async (resultat: Resultat) => {
    setError(null);
    setSuccessMessage(null);

    try {
      setChoixEnCours(true);
      await chooseFinalSujet(resultat.id);

      setResultats((prev) =>
        prev.map((r) => ({
          ...r,
          selected: r.id === resultat.id,
        })),
      );

      setSuccessMessage(
        "Félicitations ! Votre choix final est enregistré. Vous pouvez maintenant constituer votre dossier.",
      );
    } catch (err) {
      console.error("Error choosing final subject:", err);
      setError("Erreur lors de l'enregistrement de votre choix.");
    } finally { setChoixEnCours(false); }
  };

  // ================= DOSSIER LINKS =================

  const dossierLinks = [
    { label: "Informations personnelles et CV", url: "/candidat-dashboard/info-personnelles", icon: FileText },
    { label: "Parcours et diplômes", url: "/candidat-dashboard/parcours", icon: FileText },
  ];

  // ================= LOADING =================

  if (isLoading) {
    return (
      <div className="p-10 text-center">
        <Loader2 className="animate-spin mx-auto mb-2" />
        Chargement...
      </div>
    );
  }

  // ================= RENDER =================

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex items-center gap-3">
        <div className="bg-primary/10 p-2 rounded-lg">
          <Bell className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
          <p className="text-gray-500">
            Vos convocations et résultats de candidature
          </p>
        </div>
      </div>

      {/* ERRORS */}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* SUCCESS */}

      {successMessage && (
        <Alert className="border-green-500 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            {successMessage}
          </AlertDescription>
        </Alert>
      )}

      {/* CONVOCATIONS */}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Convocations aux commissions
          </CardTitle>
          <CardDescription>
            Présentez-vous aux dates et lieux indiqués avec votre dossier
            complet
          </CardDescription>
        </CardHeader>

        <CardContent>
          {notifications.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Aucune convocation pour le moment</p>
            </div>
          ) : (
            <div className="space-y-4">
              <Alert className="border-orange-200 bg-orange-50">
                <AlertCircle className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-800">
                  <strong>Important:</strong> Présentez-vous avec votre CIN et
                  tous les documents requis.
                </AlertDescription>
              </Alert>

              {notifications.map((notification) => {
                if (notification.type && notification.type !== 'CONVOCATION') {
                  const libelles: Record<string, string> = {
                    RESULTAT_ABSENT: 'Absent', RESULTAT_REJECT: 'Refus', RESULTAT_NOT_ADMIS: 'Non admis',
                    RESULTAT_LP: 'Liste principale', RESULTAT_LA: "Liste d'attente",
                    RESULTAT_ACCEPTE: 'Liste principale', RESULTAT_ATTENTE: "Liste d'attente",
                    INSCRIPTION_VALIDEE: 'Inscription validée', DOSSIER_INCOMPLET: 'Dossier à compléter'
                  };
                  return <div key={notification.id} className="rounded-lg border p-4">
                    <Badge variant="outline">{libelles[notification.type.toUpperCase()] || notification.type}</Badge>
                    <h4 className="mt-2 font-medium">{notification.sujet.titre}</h4>
                  </div>;
                }
                const date = notification.commission.dateCommission;

                const formattedDate =
                  date && !isNaN(new Date(date).getTime())
                    ? new Date(date).toLocaleDateString("fr-FR", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "Date non disponible";

                return (
                  <div
                    key={notification.id}
                    className="p-4 border border-gray-200 rounded-lg hover:border-primary/50 transition-colors"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div>
                          <Badge variant="outline" className="mb-2">
                            {notification.type === "CONVOCATION"
                              ? "Convocation"
                              : "Commission"}
                          </Badge>
                          <h4 className="font-medium text-gray-900">
                            {notification.sujet.titre}
                          </h4>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4 text-primary" />
                            <span>{formattedDate}</span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Clock className="w-4 h-4 text-primary" />
                            <span>
                              {notification.commission.heure ||
                                "Heure non disponible"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-4 h-4 text-primary" />
                            <span>
                              {notification.commission.lieu ||
                                "Lieu non disponible"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* RESULTS */}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            Résultats
          </CardTitle>
          <CardDescription>
            Consultez vos décisions et confirmez votre choix parmi les admissions
            acceptées
          </CardDescription>
        </CardHeader>

        <CardContent>
          {resultats.length === 0 ? (
            <div className="text-center py-8">
              <Trophy className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Aucun résultat disponible</p>
            </div>
          ) : (
            <div className="space-y-4">
              {resultats.map((resultat) => (
                <div
                  key={resultat.id}
                  className={`p-4 border rounded-lg transition-all ${
                    resultat.selected
                      ? "border-green-300 bg-green-50"
                      : resultat.status === "accepted"
                        ? "border-blue-200 bg-blue-50"
                        : "border-gray-200"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-gray-900">
                          {resultat.sujet.titre}
                        </h4>

                        {resultat.selected && <Badge>Choix final confirmé</Badge>}
                        {resultat.status === "accepted" && !resultat.selected && (
                          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Liste principale (LP)
                          </Badge>
                        )}

                        {resultat.status === "conflict" && <Badge variant="destructive">Décisions à vérifier</Badge>}
                        {resultat.status === "waiting" && <Badge variant="outline">Liste d’attente (LA)</Badge>}
                        {resultat.status === "absent" && <Badge variant="outline">Absent</Badge>}
                        {resultat.status === "pending" && !resultat.selected && (
                          <Badge
                            variant="outline"
                            className="border-orange-300 text-orange-700"
                          >
                            Résultat en cours
                          </Badge>
                        )}

                        {resultat.status === "rejected" && (
                          <Badge variant="destructive">Non retenu</Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {resultat.status === "accepted" && !resultat.selected && (
                        <Button
                          size="sm"
                          disabled={!choixOuvert || choixEnCours || resultats.some(r => r.selected)} onClick={() => handleChooseSubject(resultat)}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Confirmer ce sujet
                        </Button>
                      )}

                      {resultat.selected && (
                        <>
                          <Link to="/candidat-dashboard/demande-inscription">
                            <Button size="sm" variant="outline">
                              <FileText className="w-4 h-4 mr-2" />
                              Imprimer demande d'inscription
                            </Button>
                          </Link>

                          <Dialog
                            open={showDossierModal}
                            onOpenChange={setShowDossierModal}
                          >
                            <DialogTrigger asChild>
                              <Button size="sm">
                                <Download className="w-4 h-4 mr-2" />
                                Constitution du dossier
                              </Button>
                            </DialogTrigger>

                            <DialogContent className="sm:max-w-md">
                              <DialogHeader>
                                <DialogTitle>
                                  Constitution du dossier
                                </DialogTitle>
                                <DialogDescription>
                                  Vérifiez vos pièces avant
                                  votre inscription. Demandez la liste des pièces, la déclaration sur l'honneur, le reçu, la demande de bourse et la charte de thèse à la scolarité.
                                </DialogDescription>
                              </DialogHeader>

                              <div className="space-y-2 mt-4">
                                {dossierLinks.map((link, index) => (
                                  <a
                                    key={index}
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:border-primary hover:bg-primary/5 transition-colors"
                                  >
                                    <link.icon className="w-5 h-5 text-primary" />
                                    <span className="flex-1 text-sm">
                                      {link.label}
                                    </span>
                                    <ExternalLink className="w-4 h-4 text-gray-400" />
                                  </a>
                                ))}
                              </div>
                            </DialogContent>
                          </Dialog>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationsPage;
