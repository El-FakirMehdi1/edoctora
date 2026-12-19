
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

            console.log('Fetched commissions:', response);

            const convertedCommissions: Commission[] =
                (response.results || []).map(commission => ({
                    id: commission.id,
                    dateCommission: commission.dateCommission,
                    heure: commission.heure,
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

                    sujets: []
                }));

            setCommissions(convertedCommissions);

        } catch (error) {
            console.error('Error fetching commissions:', error);
            setCommissions([]);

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
    const handleValidate = async (commissionId: number) => {

        setValidatingId(commissionId);

        try {
            // Appel Backend
            await onValidateCommission(commissionId);

            // Modifier l'état dans React après succès
            setCommissions(previous =>
                previous.map(commission =>
                    commission.id === commissionId
                        ? { ...commission, valider: true }
                        : commission
                )
            );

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

                                    <TableCell>
                                        {new Date(
                                            commission.dateCommission
                                        ).toLocaleDateString('fr-FR')}
                                    </TableCell>

                                    <TableCell>
                                        {commission.lieu}
                                    </TableCell>

                                    <TableCell>
                                        {commission.heure}
                                    </TableCell>

                                    <TableCell>
                                        {commission.participants
                                            .map(participant => participant.nom)
                                            .join(', ')}
                                    </TableCell>

                                    <TableCell>
                                        {commission.sujets.length} sujet(s)
                                    </TableCell>

                                    <TableCell>
                                        {getStatusBadge(commission.valider)}
                                    </TableCell>

                                    <TableCell>

                                        {!commission.valider && (

                                            <Button
                                                variant="default"
                                                size="sm"
                                                disabled={validatingId === commission.id}
                                                onClick={() => handleValidate(commission.id)}
                                            >
                                                <CheckCircle className="w-4 h-4 mr-1" />

                                                {validatingId === commission.id
                                                    ? 'Validation...'
                                                    : 'Valider'}
                                            </Button>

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
