import React, { useEffect, useState } from 'react';

import {
    Search,
    FileText,
    Download,
    Eye,
    Calendar,
    Clock,
    MapPin,
    Users,
    Loader2,
    X
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import {
    getRapportsCommissions,
    getRapportCommission,
    telechargerRapportCommissionPdf,
    type RapportCommission
} from '@/api/directeurPoleService';

import { toast } from 'sonner';

const RapportsCommissionsTab: React.FC = () => {

    const [rapports, setRapports] =
        useState<RapportCommission[]>([]);

    const [searchTerm, setSearchTerm] = useState('');

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState(false);

    const [reload, setReload] = useState(0);

    const [rapportSelectionne, setRapportSelectionne] =
        useState<RapportCommission | null>(null);

    const [chargementDetail, setChargementDetail] =
        useState<number | null>(null);

    const [telechargement, setTelechargement] =
        useState<number | null>(null);

    // =========================================
    // Charger les rapports
    // =========================================

    useEffect(() => {

        let actif = true;

        const chargerRapports = async () => {

            setLoading(true);
            setError(false);

            try {

                const data = await getRapportsCommissions();

                if (actif) {
                    setRapports(data || []);
                }

            } catch (error) {

                console.error(error);

                if (actif) {

                    setError(true);

                    toast.error(
                        'Impossible de charger les rapports'
                    );
                }

            } finally {

                if (actif) {
                    setLoading(false);
                }
            }
        };

        void chargerRapports();

        return () => {
            actif = false;
        };

    }, [reload]);

    // =========================================
    // Consulter un rapport
    // =========================================

    const consulterRapport = async (
        commissionId: number
    ) => {

        setChargementDetail(commissionId);
        setRapportSelectionne(null);

        try {

            const rapport =
                await getRapportCommission(commissionId);

            setRapportSelectionne(rapport);

        } catch (error) {

            console.error(error);

            toast.error(
                'Impossible de consulter le rapport'
            );

        } finally {

            setChargementDetail(null);
        }
    };

    // =========================================
    // Télécharger le PDF
    // =========================================

    const telechargerPdf = async (
        commissionId: number
    ) => {

        setTelechargement(commissionId);

        try {

            await telechargerRapportCommissionPdf(
                commissionId
            );

            toast.success(
                'Téléchargement du rapport PDF lancé'
            );

        } catch (error) {

            console.error(error);

            toast.error(
                'Erreur lors du téléchargement du PDF'
            );

        } finally {

            setTelechargement(null);
        }
    };

    // =========================================
    // Formater la date
    // =========================================

    const formatDate = (date: string): string => {

        if (!date) return '-';

        return date.split('-').reverse().join('/');
    };

    // =========================================
    // Statut de la commission
    // =========================================

    const getStatutBadge = (statut: string) => {

        switch (statut) {

            case 'VALIDEE':

                return (
                    <Badge className="bg-green-600 text-white">
                        Commission validée
                    </Badge>
                );

            case 'ANNULEE':

                return (
                    <Badge className="bg-red-600 text-white">
                        Commission annulée
                    </Badge>
                );

            case 'EN_ATTENTE':

                return (
                    <Badge className="bg-orange-500 text-white">
                        En attente
                    </Badge>
                );

            default:

                return (
                    <Badge variant="secondary">
                        {statut || 'Non renseigné'}
                    </Badge>
                );
        }
    };

    // =========================================
    // Recherche
    // =========================================

    const filteredRapports = rapports.filter(
        rapport => {

            const informations = [

                rapport.commissionId,
                rapport.lieu,
                rapport.dateCommission,
                rapport.statutCommission,

                ...rapport.resultats.map(
                    resultat =>
                        `${resultat.sujet}
             ${resultat.formationDoctorale ?? ''}
             ${resultat.nomCandidat ?? ''}
             ${resultat.prenomCandidat ?? ''}`
                )

            ].join(' ').toLowerCase();

            return informations.includes(
                searchTerm.trim().toLowerCase()
            );
        }
    );

    // =========================================
    // Statistiques
    // =========================================

    const nombreEvaluationsValidees =
        rapports.reduce(
            (total, rapport) =>
                total + rapport.nombreResultatsValides,
            0
        );

    const nombreCommissionsEnAttente =
        rapports.filter(
            rapport =>
                rapport.statutCommission === 'EN_ATTENTE'
        ).length;

    // =========================================
    // Affichage
    // =========================================

    return (

        <div className="space-y-6">

            <div>

                <h2 className="text-xl font-semibold">
                    Rapports des commissions
                </h2>

                <p className="text-sm text-muted-foreground mt-1">
                    Consulter les évaluations et télécharger
                    les rapports générés.
                </p>

            </div>

            {/* Zone de recherche */}

            <div className="relative">

                <Search
                    className="absolute left-3 top-1/2
                     -translate-y-1/2 w-4 h-4
                     text-muted-foreground"
                />

                <Input
                    placeholder="Rechercher par commission, lieu, formation ou sujet..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="pl-10"
                />

            </div>

            {loading ? (

                <div className="flex justify-center items-center gap-2 py-12">

                    <Loader2 className="w-5 h-5 animate-spin" />

                    Chargement des rapports...

                </div>

            ) : error ? (

                <div className="text-center py-10">

                    <p className="text-red-600 mb-4">
                        Impossible de charger les rapports.
                    </p>

                    <Button
                        variant="outline"
                        onClick={() => setReload(value => value + 1)}
                    >
                        Réessayer
                    </Button>

                </div>

            ) : (

                <>

                    {/* Statistiques */}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                        <div className="bg-blue-50 rounded-lg p-5 text-center">

                            <div className="text-2xl font-bold text-blue-600">
                                {rapports.length}
                            </div>

                            <div className="text-sm text-muted-foreground">
                                Commissions
                            </div>

                        </div>

                        <div className="bg-green-50 rounded-lg p-5 text-center">

                            <div className="text-2xl font-bold text-green-600">
                                {nombreEvaluationsValidees}
                            </div>

                            <div className="text-sm text-muted-foreground">
                                Évaluations validées
                            </div>

                        </div>

                        <div className="bg-orange-50 rounded-lg p-5 text-center">

                            <div className="text-2xl font-bold text-orange-600">
                                {nombreCommissionsEnAttente}
                            </div>

                            <div className="text-sm text-muted-foreground">
                                Commissions en attente
                            </div>

                        </div>

                    </div>

                    {/* Liste des commissions */}

                    {filteredRapports.length === 0 ? (

                        <p className="text-center py-10 text-muted-foreground">
                            Aucun rapport de commission trouvé.
                        </p>

                    ) : (

                        <div className="space-y-4">

                            {filteredRapports.map(rapport => (

                                <Card key={rapport.commissionId}>

                                    <CardContent className="p-5">

                                        <div className="flex flex-wrap items-start justify-between gap-4">

                                            <div className="flex items-start gap-3">

                                                <div className="p-3 bg-blue-50 rounded-lg">

                                                    <FileText className="w-6 h-6 text-blue-700" />

                                                </div>

                                                <div>

                                                    <h3 className="font-semibold">
                                                        Rapport — Commission N° {rapport.commissionId}
                                                    </h3>

                                                    <p className="text-sm text-muted-foreground">
                                                        Rapport généré automatiquement — Non signé
                                                    </p>

                                                </div>

                                            </div>

                                            {getStatutBadge(
                                                rapport.statutCommission
                                            )}

                                        </div>

                                        {/* Informations principales */}

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-5 text-sm">

                                            <div className="flex items-center gap-2">

                                                <Calendar className="w-4 h-4 text-muted-foreground" />

                                                {formatDate(rapport.dateCommission)}

                                            </div>

                                            <div className="flex items-center gap-2">

                                                <Clock className="w-4 h-4 text-muted-foreground" />

                                                {rapport.heure?.slice(0, 5) || '-'}

                                            </div>

                                            <div className="flex items-center gap-2">

                                                <MapPin className="w-4 h-4 text-muted-foreground" />

                                                {rapport.lieu}

                                            </div>

                                            <div className="flex items-center gap-2">

                                                <Users className="w-4 h-4 text-muted-foreground" />

                                                {rapport.nombreEvaluations} évaluation(s)

                                            </div>

                                        </div>

                                        {/* Validation des résultats */}

                                        <div className="mt-4">

                                            <Badge
                                                variant={
                                                    rapport.resultatsTousValides
                                                        ? 'default'
                                                        : 'secondary'
                                                }
                                            >

                                                {rapport.nombreEvaluations === 0
                                                    ? 'Aucune évaluation'
                                                    : rapport.resultatsTousValides
                                                        ? 'Évaluations enregistrées validées'
                                                        : 'Validation incomplète'}

                                            </Badge>

                                        </div>

                                        {/* Actions */}

                                        <div className="flex flex-wrap gap-3 mt-5">

                                            <Button
                                                variant="outline"
                                                disabled={chargementDetail !== null}
                                                onClick={() => {
                                                    void consulterRapport(
                                                        rapport.commissionId
                                                    );
                                                }}
                                            >

                                                {chargementDetail === rapport.commissionId ? (

                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />

                                                ) : (

                                                    <Eye className="w-4 h-4 mr-2" />

                                                )}

                                                Consulter le rapport

                                            </Button>

                                            <Button
                                                disabled={telechargement !== null}
                                                onClick={() => {
                                                    void telechargerPdf(
                                                        rapport.commissionId
                                                    );
                                                }}
                                            >

                                                {telechargement === rapport.commissionId ? (

                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />

                                                ) : (

                                                    <Download className="w-4 h-4 mr-2" />

                                                )}

                                                Télécharger PDF

                                            </Button>

                                        </div>

                                    </CardContent>

                                </Card>

                            ))}

                        </div>

                    )}

                </>

            )}

            {/* Détails du rapport sélectionné */}

            {rapportSelectionne && (

                <Card>

                    <CardContent className="p-5">

                        <div className="flex justify-between items-center mb-5">

                            <div>

                                <h3 className="text-lg font-semibold">

                                    Résultats de la commission N° {
                                    rapportSelectionne.commissionId
                                }

                                </h3>

                                <p className="text-sm text-muted-foreground">
                                    {rapportSelectionne.lieu}
                                </p>

                            </div>

                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Fermer les détails"
                                onClick={() => setRapportSelectionne(null)}
                            >

                                <X className="w-5 h-5" />

                            </Button>

                        </div>

                        {rapportSelectionne.resultats.length === 0 ? (

                            <p className="text-center py-8 text-muted-foreground">
                                Aucune évaluation enregistrée pour cette commission.
                            </p>

                        ) : (

                            <div className="overflow-x-auto">

                                <table className="w-full text-sm text-left">

                                    <thead className="border-b bg-muted/30">

                                    <tr>

                                        <th className="p-3">Candidat</th>

                                        <th className="p-3">Sujet</th>

                                        <th className="p-3">Formation</th>

                                        <th className="p-3">Dossier</th>

                                        <th className="p-3">Entretien</th>

                                        <th className="p-3">Décision</th>

                                        <th className="p-3">Validation</th>

                                        <th className="p-3">Publication</th>

                                    </tr>

                                    </thead>

                                    <tbody>

                                    {rapportSelectionne.resultats.map(
                                        resultat => (

                                            <tr
                                                key={resultat.examinerId}
                                                className="border-b"
                                            >

                                                <td className="p-3" dir="auto">

                                                    {resultat.nomCandidat} {
                                                    resultat.prenomCandidat
                                                }

                                                </td>

                                                <td className="p-3">
                                                    {resultat.sujet}
                                                </td>

                                                <td className="p-3">
                                                    {resultat.formationDoctorale || '-'}
                                                </td>

                                                <td className="p-3">
                                                    {resultat.noteDossier ?? '-'}
                                                </td>

                                                <td className="p-3">
                                                    {resultat.noteEntretien ?? '-'}
                                                </td>

                                                <td className="p-3">
                                                    {resultat.decision || '-'}
                                                </td>

                                                <td className="p-3">

                                                    <Badge
                                                        variant={
                                                            resultat.valider
                                                                ? 'default'
                                                                : 'secondary'
                                                        }
                                                    >

                                                        {resultat.valider
                                                            ? 'Validé'
                                                            : 'Non validé'}

                                                    </Badge>

                                                </td>

                                                <td className="p-3">

                                                    <Badge
                                                        variant={
                                                            resultat.publier
                                                                ? 'default'
                                                                : 'secondary'
                                                        }
                                                    >

                                                        {resultat.publier
                                                            ? 'Publié'
                                                            : 'Non publié'}

                                                    </Badge>

                                                </td>

                                            </tr>

                                        )
                                    )}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </CardContent>

                </Card>

            )}

        </div>

    );
};

export default RapportsCommissionsTab;
