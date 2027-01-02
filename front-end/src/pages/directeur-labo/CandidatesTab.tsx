import { usePagination } from '@/components/usePagination'
import { usePerimetre } from '@/components/usePerimetre'
import React, { useEffect, useState } from 'react';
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
import { DirecteurLaboService } from '@/api/directeurLaboService';

interface PostulerJoinedResponse {
    id: number;
    cne: string;
    nom: string;
    prenom: string;
    sujetId: number;
    sujetPostule: string;
    directeurNom: string;
    directeurPrenom: string;
    codirecteurNom: string;
    codirecteurPrenom: string;
    formationDoctorale: string;
}

interface CandidatesTabProps {
    searchTerm: string;
    onViewCandidateDetails: (candidateData: PostulerJoinedResponse) => Promise<void>;
}

const CandidatesTab: React.FC<CandidatesTabProps> = ({
    searchTerm,
    onViewCandidateDetails
}) => {
    const [joinedData, setJoinedData] = useState<PostulerJoinedResponse[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
    const fetchData = async () => {
        try {
        const response = await DirecteurLaboService.getJoinedCandidats();
        setJoinedData(response || []);

        } catch (error) {
        console.error("Error fetching joined data:", error);
        setJoinedData([]);
        } finally {
        setLoading(false);
        }
    };

    fetchData();
    }, []);



  const perimetre = usePerimetre('labo')
  const filteredData = joinedData.filter(data => perimetre.sujet(data.sujetId) && (
        data.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        data.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        data.cne?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        data.sujetPostule?.toLowerCase().includes(searchTerm.toLowerCase())
    ));
  const {pageRows,pagination}=usePagination(filteredData)

    if (loading) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                Chargement...
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
        >
            {perimetre.filtres}
            {pagination}
            <DataTable>
                <TableHeader>
                    <TableRow>
                        <TableHead>CNE</TableHead>
                        <TableHead>Candidat</TableHead>
                        <TableHead>Sujet</TableHead>
                        <TableHead>Directeur</TableHead>
                        <TableHead>Co-Directeur</TableHead>
                        <TableHead>Formation Doctorale</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {pageRows.map((data) => (
                        <TableRow key={data.id}>
                            <TableCell data-field="CNE">
                                <Button
                                    variant="link"
                                    className="p-0 h-auto font-normal text-blue-600 hover:text-blue-800"
                                    onClick={async () => {
                                        await onViewCandidateDetails(data);
                                    }}
                                >
                                    {data.cne}
                                </Button>
                            </TableCell>
                            <TableCell data-field="Candidat" className="font-medium">{data.nom} {data.prenom}</TableCell>
                            <TableCell data-field="Sujet">{data.sujetPostule}</TableCell>
                            <TableCell data-field="Directeur">{data.directeurNom} {data.directeurPrenom}</TableCell>
                            <TableCell data-field="Co-Directeur">{data.codirecteurNom || ''} {data.codirecteurPrenom || ''}</TableCell>
                            <TableCell data-field="Formation Doctorale">{data.formationDoctorale}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </DataTable>
            {filteredData.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                    Aucun candidat trouvé
                </div>
            )}
        </motion.div>
    );
};

export default CandidatesTab;