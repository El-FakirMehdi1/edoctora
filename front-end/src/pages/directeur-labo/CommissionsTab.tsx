
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import {
    Table as DataTable,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import { Commission } from '@/models/Commission';
import { CheckCircle } from 'lucide-react';
import { DirecteurLaboService } from '@/api/directeurLaboService';

interface CommissionsTabProps {
    searchTerm: string;
    onCreateCommission: () => void;
    onValidateCommission: (commissionId: number) => Promise<void>;
}

const CommissionsTab: React.FC<CommissionsTabProps> = ({
    searchTerm,
    onCreateCommission,
    onValidateCommission
}) => {

    const [edition, setEdition] = useState<Commission | null>(null);
    const [busy, setBusy] = useState(false);
    const [erreur, setErreur] = useState('');
    const [commissions, setCommissions] = useState<Commission[]>([]);
    const [loading, setLoading] = useState(false);
    const [validatingId, setValidatingId] = useState<number | null>(null);

    useEffect(() => {
        fetchCommissions();
    }, []);

    const fetchCommissions = async () => {
        setLoading(true);

        try {
            const response = await DirecteurLaboService.getAllCommissions();



            const convertedCommissions: Commission[] =
                (response.results || []).map(commission => ({
                    id: commission.id,
                    dateCommission: commission.dateCommission,
                    heure: commission.heure,
                    statut: commission.statut,
                    valider: commission.valider,
                    lieu: commission.lieu,
                    labo: commission.labo,

                    participants: (commission.participants as unknown[]).map(p => {
                        const participant = p as Record<string, unknown>;

                        return {
                            id: typeof participant.id === 'number'
                                ? participant.id : 0,

                            nom: typeof participant.nom === 'string'
                                ? participant.nom : '',

                            prenom: typeof participant.prenom === 'string'
                                ? participant.prenom : ''
                        };
                    }),

                    sujets: commission.sujets ?? []
                }));

            setCommissions(convertedCommissions);

        } catch (error) {
            console.error('Error fetching commissions:', error);
            alert('Impossible de charger les commissions.');

        } finally {
            setLoading(false);
        }
    };

    const filteredCommissions = commissions.filter(commission =>
        commission.lieu?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Afficher le statut de la commission
    const getStatusBadge = (valider: boolean) => {
        return valider ? (
            <Badge className="bg-green-500">
                Validé
            </Badge>
        ) : (
            <Badge className="bg-yellow-500">
                En attente
            </Badge>
        );
    };

    // Valider une commission
    async function modifier(commission: Commission, supprimer = false) {
        if (supprimer && !window.confirm('Supprimer cette commission en attente ?')) return;
        setBusy(true);
        setErreur('');
        try {
            if (supprimer) await DirecteurLaboService.deleteCommission(commission.id);
            else {
                const { dateCommission, heure, lieu } = commission;
                await DirecteurLaboService.updateCommission(commission.id, { dateCommission, heure, lieu });
            }
            setEdition(null);
            await fetchCommissions();
        } catch {
            setErreur("Opération refusée ou indisponible. Vérifiez le statut de la commission.");
        } finally {
            setBusy(false);
        }
    }

    const handleValidate = async (commissionId: number) => {

        setValidatingId(commissionId);

        try {
            // Appel Backend
            await onValidateCommission(commissionId);

            await fetchCommissions();

        } catch (error) {
            console.error('Error validating commission:', error);
            alert('Erreur lors de la validation de la commission.');

        } finally {
            setValidatingId(null);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
        >

            {erreur && <p role="alert">{erreur}</p>}
            {edition && <form className="flex flex-wrap gap-3 rounded-md border p-4" onSubmit={e => {
                e.preventDefault();
                void modifier(edition);
            }}>
                <input required type="date" aria-label="Date" value={edition.dateCommission}
                    onChange={e => setEdition({ ...edition, dateCommission: e.target.value })} />
                <input required type="time" aria-label="Heure" value={edition.heure}
                    onChange={e => setEdition({ ...edition, heure: e.target.value })} />
                <input required maxLength={255} className="rounded border p-2" aria-label="Lieu" value={edition.lieu}
                    onChange={e => setEdition({ ...edition, lieu: e.target.value })} />
                <Button disabled={busy} type="submit">Enregistrer</Button>
                <Button disabled={busy} type="button" variant="outline" onClick={() => setEdition(null)}>Annuler</Button>
            </form>}
            {loading ? (
                <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : (

                <DataTable>

                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Lieu</TableHead>
                            <TableHead>Heure</TableHead>
                            <TableHead>Membres</TableHead>
                            <TableHead>Sujets</TableHead>
                            <TableHead>Statut</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>

                    <TableBody>

                        {filteredCommissions.length > 0 ? (

                            filteredCommissions.map(commission => (

                                <TableRow key={commission.id}>

                                    <TableCell data-field="Date">
                                        {new Date(
                                            commission.dateCommission
                                        ).toLocaleDateString('fr-FR')}
                                    </TableCell>

                                    <TableCell data-field="Lieu">
                                        {commission.lieu}
                                    </TableCell>

                                    <TableCell data-field="Heure">
                                        {commission.heure}
                                    </TableCell>

                                    <TableCell data-field="Membres">
                                        {commission.participants
                                            .map(participant => participant.nom)
                                            .join(', ')}
                                    </TableCell>

                                    <TableCell data-field="Sujets">
                                        <details><summary className="cursor-pointer">{commission.sujets.length} sujet(s)</summary>
                                            {commission.sujets.map(s => <p className="mt-1" key={s.id}>{s.titre}</p>)}
                                        </details>
                                    </TableCell>

                                    <TableCell data-field="Statut">
                                        {getStatusBadge(commission.valider)}
                                    </TableCell>

                                    <TableCell data-field="Actions">

                                        {!commission.valider && (!commission.statut || commission.statut === 'EN_ATTENTE') && (

                                            <div className="flex flex-wrap gap-2">
                                            <Button
                                                variant="default"
                                                size="sm"
                                                disabled={busy || validatingId !== null}
                                                onClick={() => handleValidate(commission.id)}
                                            >
                                                <CheckCircle className="w-4 h-4 mr-1" />

                                                {validatingId === commission.id
                                                    ? 'Validation...'
                                                    : 'Valider'}
                                            </Button>
                                            <Button disabled={busy || validatingId !== null} size="sm" variant="outline"
                                                onClick={() => setEdition(commission)}>Modifier</Button>
                                            <Button disabled={busy || validatingId !== null} size="sm" variant="destructive"
                                                onClick={() => modifier(commission, true)}>Supprimer</Button>
                                            </div>

                                        )}

                                    </TableCell>

                                </TableRow>

                            ))

                        ) : (

                            <TableRow>
                                <TableCell
                                    colSpan={7}
                                    className="text-center py-8 text-muted-foreground"
                                >
                                    Aucune commission trouvée
                                </TableCell>
                            </TableRow>

                        )}

                    </TableBody>

                </DataTable>

            )}

        </motion.div>
    );
};

export default CommissionsTab;
