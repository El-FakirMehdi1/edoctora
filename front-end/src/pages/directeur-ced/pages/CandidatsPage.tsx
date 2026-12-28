import { usePagination } from '@/components/CascadeFilters'
import { usePerimetre } from '@/components/usePerimetre'
import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { CandidatsTab, ResultDTO } from '../components';
import type { CandidatCed } from "../components/types"
import apiClient from '@/api/api';

const CandidatsPage: React.FC = () => {
  const [candidats, setCandidats] = useState<CandidatCed[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchCandidats = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get<ResultDTO<CandidatCed>>('/api/get-ced-candidats/');
      setCandidats(response.data.results || []);
    } catch (error) {
      console.error('Error fetching candidats:', error);
      toast.error('Erreur lors du chargement des candidats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidats();
  }, []);

  const perimetre = usePerimetre('ced',true)
  const filteredCandidats = candidats.filter(examiner => perimetre.candidat(examiner.id) && (
    [examiner.nom,examiner.prenom,examiner.email].join(' ').toLowerCase().includes(searchTerm.toLowerCase())
  ));
  const {pageRows,pagination}=usePagination(filteredCandidats)

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher par nom, prénom ou e-mail..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

        </div>

        <p role="status">{filteredCandidats.length} candidats</p>
        {perimetre.filtres}
        {pagination}
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <CandidatsTab candidats={pageRows} />
          </div>
        )}

      </CardContent>
    </Card>
  );
};

export default CandidatsPage;
