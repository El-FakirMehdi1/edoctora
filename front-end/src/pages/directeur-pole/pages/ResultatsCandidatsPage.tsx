import {usePagination} from '@/components/usePagination'
import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import apiClient from '@/api/api';
import { toast } from 'sonner';

interface Resultat {
    candidatId: number;
    nom: string;
    prenom: string;
    sujet: string;
    noteDossier: number | null;
    noteEntretien: number | null;
    decision: string;
    publier: boolean;
    valider: boolean;
}

const ResultatsPage: React.FC = () => {

    const [resultats, setResultats] = useState<Resultat[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {

        const fetchResultats = async () => {

            try {
                const response = await apiClient.get<{ results: Resultat[] }>(
                    '/api/get-all-resultats/'
                );

                setResultats(response.data.results || []);

                setResultats(response.data.results || []);

            } catch (error) {

                console.error(error);
                setError(true);
                toast.error('Erreur lors du chargement des résultats');

            } finally {

                setLoading(false);
            }
        };

        fetchResultats();

    }, []);

    const filteredResultats = resultats.filter(r =>
        `${r.nom} ${r.prenom} ${r.sujet} ${r.decision}`
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
    );
  const {pageRows,pagination}=usePagination(filteredResultats,15,searchTerm)

    return (
        <Card>
            <CardContent className="p-6">

                <div className="relative mb-6">

                    <Search
                        className="absolute left-3 top-1/2
                       -translate-y-1/2 w-4 h-4
                       text-muted-foreground"
                    />

                    <Input
                        placeholder="Rechercher par candidat, sujet ou décision..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="pl-10"
                    />

                </div>

                {pagination}
        {loading ? (

                    <p className="text-center py-8">
                        Chargement des résultats...
                    </p>

                ) : error ? (

                    <p className="text-center py-8 text-red-600">
                        Impossible de charger les résultats.
                    </p>

                ) : filteredResultats.length === 0 ? (

                    <p className="text-center py-8 text-muted-foreground">
                        Aucun résultat trouvé
                    </p>

                ) : (

                    <div className="overflow-x-auto">

                        <table className="w-full text-sm text-left">

                            <thead className="border-b">

                            <tr>
                                <th className="p-4">Candidat</th>
                                <th className="p-4">Sujet</th>
                                <th className="p-4">Note dossier</th>
                                <th className="p-4">Note entretien</th>
                                <th className="p-4">Décision</th>
                                <th className="p-4">Validation</th>
                                <th className="p-4">Publication</th>
                            </tr>

                            </thead>

                            <tbody>

                            {pageRows.map((r, index) => (

                                <tr
                                    key={`${r.candidatId}-${index}`}
                                    className="border-b"
                                >

                                    <td data-field="Candidat" className="p-4">
                                        {r.nom} {r.prenom}
                                    </td>

                                    <td data-field="Sujet" className="p-4">
                                        {r.sujet}
                                    </td>

                                    <td data-field="Note dossier" className="p-4">
                                        {r.noteDossier ?? '-'}
                                    </td>

                                    <td data-field="Note entretien" className="p-4">
                                        {r.noteEntretien ?? '-'}
                                    </td>

                                    <td data-field="Décision" className="p-4">
                                        {r.decision || '-'}
                                    </td>

                                    <td data-field="Validation" className="p-4">
                                        <Badge
                                            variant={r.valider ? 'default' : 'secondary'}
                                        >
                                            {r.valider ? 'Validé' : 'Non validé'}
                                        </Badge>
                                    </td>

                                    <td data-field="Publication" className="p-4">
                                        <Badge
                                            variant={r.publier ? 'default' : 'secondary'}
                                        >
                                            {r.publier ? 'Publié' : 'Non publié'}
                                        </Badge>
                                    </td>

                                </tr>

                            ))}

                            </tbody>

                        </table>

                    </div>

                )}

                {!loading && !error && (

                    <div className="bg-blue-50 p-4 rounded-lg text-center mt-6">

                        <div className="text-2xl font-bold text-blue-600">
                            {resultats.length}
                        </div>

                        <div className="text-sm text-muted-foreground">
                            Résultats
                        </div>

                    </div>

                )}

            </CardContent>
        </Card>
    );
};

export default ResultatsPage;