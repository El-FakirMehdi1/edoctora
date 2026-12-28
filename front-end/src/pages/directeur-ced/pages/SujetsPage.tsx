import { usePagination } from '@/components/CascadeFilters'
import { usePerimetre } from '@/components/usePerimetre'
import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { SujetsTab, ResultDTO } from '../components';
import { Sujet } from '@/models/Sujet';
import apiClient from '@/api/api';

const SujetsPage: React.FC = () => {
  const [sujets, setSujets] = useState<Sujet[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchSujets = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get<ResultDTO<Sujet>>('/api/get-ced-sujets/');
      setSujets(response.data.results || []);
    } catch (error) {
      console.error('Error fetching sujets:', error);
      toast.error('Erreur lors du chargement des sujets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSujets();
  }, []);

  const perimetre = usePerimetre('ced')
  const filteredSujets = sujets.filter(sujet => perimetre.sujet(sujet.id) && (
    sujet.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sujet.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sujet.professeur?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sujet.professeur?.prenom?.toLowerCase().includes(searchTerm.toLowerCase())
  ));
  const {pageRows,pagination}=usePagination(filteredSujets)

  return (
    <Card>
      <CardContent className="p-6">
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par titre, description ou professeur..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {perimetre.filtres}
        {pagination}
        <p>{filteredSujets.length} sujets</p>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <SujetsTab sujets={pageRows} />
          </div>
        )}

      </CardContent>
    </Card>
  );
};

export default SujetsPage;
