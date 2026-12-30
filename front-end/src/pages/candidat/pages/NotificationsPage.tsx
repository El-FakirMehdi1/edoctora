import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle, Bell, CheckCircle, Clock, Download, ExternalLink, FileText, Hourglass, Loader2, MapPin, Trophy, XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  getCandidatNotifications, getCandidatPostulations, chooseFinalSujet, getErrorMessage,
  NotificationResponse, PostulationResponse 
} from '@/api/candidatService';

interface Commission { dateCommission: string; heure: string; lieu: string; }
interface Notification { id: number; sujet: { titre: string }; commission: Commission; }
interface Resultat { id: number; sujet: { titre: string }; selected: boolean; status: 'accepted' | 'waiting' | 'pending' | 'rejected'; }

const NotificationsPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [resultats, setResultats] = useState<Resultat[]>([]);
  const [showDossierModal, setShowDossierModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const notificationsResponse = await getCandidatNotifications();
        const notifData = notificationsResponse.results || [];
        // Les résultats sont affichés dans la carte Résultats, pas dans les convocations
        setNotifications(notifData.filter(n => n.type !== 'RESULTAT' && n.commission).map((n: NotificationResponse) => ({
          id: n.id,
          sujet: { titre: n.sujet?.titre || n.sujetTitre || '' },
          commission: {
            dateCommission: n.dateCommission || n.commission?.dateCommission || '',
            heure: n.heure || n.commission?.heure || '',
            lieu: n.lieu || n.commission?.lieu || ''
          }
        })));

        const postulationsResponse = await getCandidatPostulations();
        const postulations = postulationsResponse.results || [];
        setResultats(postulations.map((p: PostulationResponse) => {
          // Le résultat vient de la commission (publié), pas de la confirmation du candidat
          let status: Resultat['status'] = 'pending';
          if (p.resultat === 'ACCEPTE') status = 'accepted';
          else if (p.resultat === 'REFUSE') status = 'rejected';
          else if (p.resultat === 'LISTE_ATTENTE') status = 'waiting';
          return {
            id: p.id,
            sujet: { titre: p.sujet?.titre || p.sujetTitre || '' },
            selected: p.selected || false,
            status
          };
        }));
      } catch (err) {
        setError('Impossible de charger les notifications.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleChooseSubject = async (resultat: Resultat) => {
    setError(null);
    setSuccessMessage(null);
    try {
      await chooseFinalSujet(resultat.id);
      setResultats(prev => prev.map(r => ({
        ...r,
        selected: r.id === resultat.id
      })));
      setSuccessMessage('Félicitations ! Votre choix final est enregistré. Vous pouvez maintenant constituer votre dossier.');
    } catch (err) {
      setError(getErrorMessage(err, "Erreur lors de l'enregistrement de votre choix."));
    }
  };

  const dossierLinks = [
    { label: "Pièces à fournir", url: "#", icon: FileText },
    { label: "Déclaration sur l'honneur à légaliser", url: "#", icon: Download },
    { label: "Reçu / وصل", url: "#", icon: Download },
    { label: "Demande de bourse / طلب منحة", url: "#", icon: Download },
    { label: "Charte de thèse / ميثاق الاطروحة", url: "#", icon: Download },
  ];

  // Jour et mois d'une date "2027-01-15"
  const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', options);

  if (isLoading) return <div className="cd-loading" role="status"><Loader2 className="cd-spin" /> Chargement...</div>;

  return (
    <div className="cd-page">
      <div>
        <h2 className="cd-title">Notifications</h2>
        <p className="cd-lead">Vos convocations devant les commissions et vos résultats.</p>
      </div>

      {error && <div className="cd-note cd-note-error" role="alert"><AlertCircle className="cd-note-icon" /><p>{error}</p></div>}
      {successMessage && <div className="cd-note cd-note-ok" role="status"><CheckCircle className="cd-note-icon" /><p>{successMessage}</p></div>}

      {/* CONVOCATIONS */}
      <section className="cd-tickets">
        <h3 className="cd-card-title">Convocations</h3>
        {notifications.length === 0 ? (
          <div className="cd-card cd-empty">
            <Bell className="cd-empty-icon" />
            <p>Aucune convocation pour le moment. La date et le lieu s'afficheront ici.</p>
          </div>
        ) : (
          <>
            <div className="cd-note cd-note-warn">
              <AlertCircle className="cd-note-icon" />
              <p>Présentez-vous avec votre CIN et tous les documents de votre dossier.</p>
            </div>
            {notifications.map((notification) => (
              <article key={notification.id} className="cd-ticket cd-tilt">
                <div className="cd-ticket-date">
                  <span>{formatDate(notification.commission.dateCommission, { weekday: 'long' })}</span>
                  <span className="cd-ticket-jour">{formatDate(notification.commission.dateCommission, { day: 'numeric' })}</span>
                  <span>{formatDate(notification.commission.dateCommission, { month: 'long', year: 'numeric' })}</span>
                </div>
                <div className="cd-ticket-info">
                  <h4 className="cd-sujet-title cd-plan-1">{notification.sujet.titre}</h4>
                  <div className="cd-ticket-details">
                    <p className="cd-meta"><Clock className="cd-icon" /> {notification.commission.heure}</p>
                    <p className="cd-meta"><MapPin className="cd-icon" /> {notification.commission.lieu}</p>
                  </div>
                </div>
              </article>
            ))}
          </>
        )}
      </section>

      {/* RÉSULTATS */}
      <section className="cd-tickets">
        <h3 className="cd-card-title">Résultats</h3>
        {resultats.length === 0 ? (
          <div className="cd-card cd-empty">
            <Trophy className="cd-empty-icon" />
            <p>Aucune candidature. <Link to="/candidat-dashboard/postuler" className="cd-link">Voir les sujets disponibles</Link></p>
          </div>
        ) : (
          resultats.map((resultat) => (
            <article key={resultat.id} className={
              resultat.selected ? 'cd-result cd-result-final cd-tilt' :
              resultat.status === 'accepted' ? 'cd-result cd-result-ok cd-tilt' : 'cd-result cd-tilt'
            }>
              <div className="cd-result-text cd-plan-1">
                <h4 className="cd-sujet-title">{resultat.sujet.titre}</h4>
                {resultat.selected && <span className="cd-tag cd-tag-ok"><Trophy className="cd-tag-icon" /> Votre choix final</span>}
                {!resultat.selected && resultat.status === 'accepted' && <span className="cd-tag cd-tag-ok"><CheckCircle className="cd-tag-icon" /> Accepté</span>}
                {resultat.status === 'waiting' && <span className="cd-tag cd-tag-warn"><Hourglass className="cd-tag-icon" /> Liste d'attente</span>}
                {resultat.status === 'pending' && <span className="cd-tag"><Clock className="cd-tag-icon" /> Résultat non publié</span>}
                {resultat.status === 'rejected' && <span className="cd-tag cd-tag-error"><XCircle className="cd-tag-icon" /> Non retenu</span>}
              </div>

              <div className="cd-actions">
                {resultat.status === 'accepted' && !resultat.selected && (
                  <Button onClick={() => handleChooseSubject(resultat)}><CheckCircle className="cd-icon" /> Choisir ce sujet</Button>
                )}
                {resultat.selected && (
                  <>
                    <Link to="/candidat-dashboard/demande-inscription" className="cd-file-btn cd-file-btn-clair">
                      <FileText className="cd-icon" /> Demande d'inscription
                    </Link>
                    <Dialog open={showDossierModal} onOpenChange={setShowDossierModal}>
                      <DialogTrigger asChild>
                        <button type="button" className="cd-file-btn cd-file-btn-clair"><Download className="cd-icon" /> Documents du dossier</button>
                      </DialogTrigger>
                      <DialogContent className="cd-dialog sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>Documents du dossier</DialogTitle>
                          <DialogDescription>Téléchargez les documents nécessaires pour votre inscription</DialogDescription>
                        </DialogHeader>
                        <div className="cd-choice-list">
                          {dossierLinks.map((link, index) => (
                            <a key={index} href={link.url} target="_blank" rel="noopener noreferrer" className="cd-doc">
                              <link.icon className="cd-icon" />
                              <span className="cd-doc-text">{link.label}</span>
                              <ExternalLink className="cd-icon" />
                            </a>
                          ))}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </>
                )}
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
};

export default NotificationsPage;
