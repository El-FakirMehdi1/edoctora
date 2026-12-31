import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Download, FileText, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import RapportsCommissionsTab from './RapportsCommissionsTab';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import {
    CategorieDecisionPv,
    LignePvGlobal,
    PvGlobal,
    getPvGlobal,
    telechargerPvGlobalPdf,
} from '@/api/directeurPoleService';

const TOUS = 'all';

const LIBELLES_DECISION: Record<CategorieDecisionPv, string> = {
    LP: 'LP',
    LA: 'LA',
    REFUSE: 'Refusé',
    NON_DECIDEE: 'Non décidée',
    AUTRE: 'Autre',
};

const varianteDecision = (
    categorie: CategorieDecisionPv
): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (categorie) {
        case 'LP':
            return 'default';
        case 'LA':
            return 'secondary';
        case 'REFUSE':
            return 'destructive';
        default:
            return 'outline';
    }
};

const libelleDecision = (ligne: LignePvGlobal): string =>
    ligne.categorieDecision === 'AUTRE'
        ? ligne.decision || '-'
        : LIBELLES_DECISION[ligne.categorieDecision];

const libelleStatut = (statut: string | null): string => {
    switch (statut) {
        case 'EN_ATTENTE':
            return 'En attente';
        case 'VALIDEE':
            return 'Validée';
        case 'ANNULEE':
            return 'Annulée';
        default:
            return statut || '-';
    }
};

const formaterDate = (date: string | null): string => {
    if (!date) return '-';
    const [annee, mois, jour] = date.split('-');
    return jour && mois && annee ? `${jour}/${mois}/${annee}` : date;
};

const NOMBRE_COLONNES = 7;

export const PvGlobalTab: React.FC = () => {

    const [rapports, setRapports] = useState(false);
    const [pv, setPv] = useState<PvGlobal | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [telechargement, setTelechargement] = useState(false);

    const [filtreCed, setFiltreCed] = useState<string>(TOUS);
    const [filtreLabo, setFiltreLabo] = useState<string>(TOUS);
    const [filtreDecision, setFiltreDecision] = useState<string>(TOUS);

    useEffect(() => {

        const charger = async () => {
            try {
                setPv(await getPvGlobal());
            } catch (e) {
                console.error(e);
                setError(true);
                toast.error('Erreur lors du chargement du PV global');
            } finally {
                setLoading(false);
            }
        };

        charger();

    }, []);

    // Laboratoires proposés : uniquement ceux du CED sélectionné
    const laboratoiresDisponibles = useMemo(() => {
        if (!pv) return [];
        return filtreCed === TOUS
            ? pv.laboratoires
            : pv.laboratoires.filter(l => String(l.cedId) === filtreCed);
    }, [pv, filtreCed]);

    const changerCed = (valeur: string) => {
        setFiltreCed(valeur);
        if (
            valeur !== TOUS &&
            filtreLabo !== TOUS &&
            !pv?.laboratoires.some(
                l => String(l.id) === filtreLabo && String(l.cedId) === valeur
            )
        ) {
            setFiltreLabo(TOUS);
        }
    };

    const filtresActifs =
        filtreCed !== TOUS || filtreLabo !== TOUS || filtreDecision !== TOUS;

    const reinitialiser = () => {
        setFiltreCed(TOUS);
        setFiltreLabo(TOUS);
        setFiltreDecision(TOUS);
    };

    // Regroupement par commission, avec les trois filtres combinés
    const groupes = useMemo(() => {
        if (!pv) return [];

        return pv.commissions
            .filter(c => filtreCed === TOUS || String(c.cedId) === filtreCed)
            .filter(c => filtreLabo === TOUS || String(c.laboratoireId) === filtreLabo)
            .map(commission => ({
                commission,
                lignes: pv.lignes.filter(
                    l =>
                        l.commissionId === commission.commissionId &&
                        (filtreDecision === TOUS || l.categorieDecision === filtreDecision)
                ),
            }))
            .filter(g => filtreDecision === TOUS || g.lignes.length > 0);
    }, [pv, filtreCed, filtreLabo, filtreDecision]);

    const nombreLignesAffichees = groupes.reduce((total, g) => total + g.lignes.length, 0);

    const telecharger = async () => {
        setTelechargement(true);
        try {
            await telechargerPvGlobalPdf();
            toast.success('PV global téléchargé');
        } catch (e) {
            console.error(e);
            toast.error('Erreur lors du téléchargement du PV global');
        } finally {
            setTelechargement(false);
        }
    };

    if (rapports) {
        return <div className="space-y-4">
            <Button variant="outline" onClick={() => setRapports(false)}>Retour au PV global</Button>
            <RapportsCommissionsTab />
        </div>;
    }

    if (loading) {
        return <p className="text-center py-8">Chargement du PV global...</p>;
    }

    if (error || !pv) {
        return (
            <p className="text-center py-8 text-red-600">
                Impossible de charger le PV global.
            </p>
        );
    }

    const compteurs = [
        { libelle: 'Commissions', valeur: pv.compteurs.commissions, classe: 'bg-blue-50 text-blue-600' },
        { libelle: 'Évaluations', valeur: pv.compteurs.evaluations, classe: 'bg-slate-50 text-slate-700' },
        { libelle: 'Admis LP', valeur: pv.compteurs.admisLp, classe: 'bg-green-50 text-green-600' },
        { libelle: "Liste d'attente LA", valeur: pv.compteurs.listeAttente, classe: 'bg-amber-50 text-amber-600' },
        { libelle: 'Refusés', valeur: pv.compteurs.refuses, classe: 'bg-red-50 text-red-600' },
    ];

    return (
        <div className="space-y-6">

            {/* En-tête */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    <div>
                        <h3 className="text-lg font-semibold">PV global des commissions</h3>
                        <p className="text-sm text-muted-foreground">
                            Résultats consolidés de toutes les commissions, en lecture seule.
                        </p>
                    </div>
                </div>

                {pv.commissions.length > 0 && (
                    <Button variant="outline" onClick={() => setRapports(true)}>
                        Rapports des commissions
                    </Button>
                )}
                <Button onClick={telecharger} disabled={telechargement}>
                    <Download className="w-4 h-4 mr-2" />
                    {telechargement ? 'Téléchargement...' : 'Télécharger le PV global (PDF)'}
                </Button>
            </div>

            {/* Compteurs */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {compteurs.map(c => (
                    <div key={c.libelle} className={`p-4 rounded-lg text-center ${c.classe}`}>
                        <div className="text-2xl font-bold">{c.valeur}</div>
                        <div className="text-sm text-muted-foreground">{c.libelle}</div>
                    </div>
                ))}
            </div>

            {pv.compteurs.nonDecidees > 0 && (
                <p className="text-sm text-muted-foreground">
                    {pv.compteurs.nonDecidees} évaluation(s) sans décision enregistrée.
                </p>
            )}

            {/* Incohérences CED */}
            {pv.incoherences.length > 0 && (
                <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>
                        Incohérences CED détectées ({pv.incoherences.length})
                    </AlertTitle>
                    <AlertDescription>
                        <p className="mb-2">
                            Le CED du laboratoire diffère de celui de la formation doctorale
                            du sujet. Les filtres utilisent le CED du laboratoire. Aucune
                            donnée n'a été modifiée.
                        </p>
                        <ul className="list-disc pl-5 space-y-1">
                            {pv.incoherences.map((message, index) => (
                                <li key={index}>{message}</li>
                            ))}
                        </ul>
                    </AlertDescription>
                </Alert>
            )}

            {/* Filtres */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">

                <div className="space-y-1">
                    <label className="text-sm font-medium">CED</label>
                    <Select value={filtreCed} onValueChange={changerCed}>
                        <SelectTrigger>
                            <SelectValue placeholder="Tous les CED" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={TOUS}>Tous les CED</SelectItem>
                            {pv.ceds.map(ced => (
                                <SelectItem key={ced.id} value={String(ced.id)}>
                                    {ced.titre}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1">
                    <label className="text-sm font-medium">Laboratoire</label>
                    <Select value={filtreLabo} onValueChange={setFiltreLabo}>
                        <SelectTrigger>
                            <SelectValue placeholder="Tous les laboratoires" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={TOUS}>Tous les laboratoires</SelectItem>
                            {laboratoiresDisponibles.map(labo => (
                                <SelectItem key={labo.id} value={String(labo.id)}>
                                    {labo.nom}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1">
                    <label className="text-sm font-medium">Décision</label>
                    <Select value={filtreDecision} onValueChange={setFiltreDecision}>
                        <SelectTrigger>
                            <SelectValue placeholder="Toutes les décisions" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={TOUS}>Toutes les décisions</SelectItem>
                            <SelectItem value="LP">LP</SelectItem>
                            <SelectItem value="LA">LA</SelectItem>
                            <SelectItem value="REFUSE">Refusé</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <Button variant="outline" onClick={reinitialiser} disabled={!filtresActifs}>
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Réinitialiser
                </Button>
            </div>

            <p className="text-sm text-muted-foreground">
                {nombreLignesAffichees} évaluation(s) affichée(s) sur {pv.compteurs.evaluations}.
                Le PDF contient toujours l'ensemble des résultats, sans tenir compte des filtres.
            </p>

            {/* Tableau */}
            {groupes.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                    {pv.commissions.length === 0
                        ? 'Aucune commission enregistrée'
                        : 'Aucun résultat ne correspond aux filtres sélectionnés'}
                </p>
            ) : (
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left">
                        <thead className="border-b bg-muted/50">
                        <tr>
                            <th className="p-3">N° commission</th>
                            <th className="p-3">CED</th>
                            <th className="p-3">Laboratoire</th>
                            <th className="p-3">Sujet</th>
                            <th className="p-3">Professeur encadrant</th>
                            <th className="p-3">Candidat</th>
                            <th className="p-3">Décision</th>
                        </tr>
                        </thead>

                        <tbody>
                        {groupes.map(({ commission, lignes }) => (
                            <React.Fragment key={commission.commissionId}>

                                <tr className="border-b bg-muted/30">
                                    <td colSpan={NOMBRE_COLONNES} className="p-3 font-medium">
                                        Commission n° {commission.commissionId}
                                        <span className="font-normal text-muted-foreground">
                                            {' '}— {formaterDate(commission.dateCommission)}
                                            {commission.heure ? ` à ${commission.heure.slice(0, 5)}` : ''}
                                            {commission.lieu ? ` — ${commission.lieu}` : ''}
                                            {' '}— {commission.nombreEvaluations} évaluation(s)
                                        </span>
                                        <Badge variant="outline" className="ml-2">
                                            {libelleStatut(commission.statut)}
                                        </Badge>
                                    </td>
                                </tr>

                                {lignes.length === 0 ? (
                                    <tr className="border-b">
                                        <td className="p-3">{commission.commissionId}</td>
                                        <td className="p-3">{commission.ced || '-'}</td>
                                        <td className="p-3">{commission.laboratoire || '-'}</td>
                                        <td colSpan={4} className="p-3 text-muted-foreground">
                                            Aucune évaluation enregistrée
                                        </td>
                                    </tr>
                                ) : (
                                    lignes.map(ligne => (
                                        <tr key={ligne.examinerId} className="border-b">
                                            <td className="p-3">{ligne.commissionId}</td>
                                            <td className="p-3">
                                                {ligne.ced || '-'}
                                                {ligne.incoherenceCed && (
                                                    <AlertTriangle
                                                        className="inline w-4 h-4 ml-1 text-amber-600"
                                                        aria-label="Incohérence CED"
                                                    />
                                                )}
                                            </td>
                                            <td className="p-3">{ligne.laboratoire || '-'}</td>
                                            <td className="p-3">{ligne.sujet || '-'}</td>
                                            <td className="p-3">{ligne.professeurEncadrant || '-'}</td>
                                            <td className="p-3">{ligne.candidat || '-'}</td>
                                            <td className="p-3">
                                                <Badge variant={varianteDecision(ligne.categorieDecision)}>
                                                    {libelleDecision(ligne)}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))
                                )}

                            </React.Fragment>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default PvGlobalTab;
