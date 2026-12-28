import { usePagination } from '@/components/CascadeFilters'
import { usePerimetre } from '@/components/usePerimetre'
import React, { useState, useEffect } from 'react';
import { Search, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { InscritsTab, ResultDTO } from '../components';
import type { InscritCed } from "../components/types"
import apiClient from '@/api/api';

const InscritsPage: React.FC = () => {
  const [inscrits, setInscrits] = useState<InscritCed[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchInscrits = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get<ResultDTO<InscritCed>>('/api/get-ced-inscriptions/');
      setInscrits(response.data.results || []);
    } catch (error) {
      console.error('Error fetching inscrits:', error);
      toast.error('Erreur lors du chargement des inscrits');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInscrits();
  }, []);

  const perimetre = usePerimetre('ced')
  const filteredInscrits = inscrits.filter(inscrit => perimetre.sujet(inscrit.sujetId) && (
    [inscrit.nom,inscrit.prenom,inscrit.sujet,inscrit.laboratoire,inscrit.formationDoctorale].join(' ').toLowerCase().includes(searchTerm.toLowerCase())
  ));
  const {pageRows,pagination}=usePagination(filteredInscrits)

  const downloadReport = async () => {
    try {
      const response = await apiClient.get('/api/download-registration-report', {
        responseType: 'blob'
      });
      const blob = new Blob([response.data as BlobPart]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rapport-inscriptions.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Rapport téléchargé avec succès');
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Erreur lors du téléchargement du rapport');
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher par candidat ou sujet..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button
            variant="outline"
            title="Rapport global du CED"
            onClick={downloadReport}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Rapport global du CED (CSV)
          </Button>
        </div>

        <p role="status">{filteredInscrits.length} inscriptions validées</p>
        {perimetre.filtres}
        <div className="pb-2">{pagination}</div>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <InscritsTab inscrits={pageRows} />
          </div>
        )}

      </CardContent>
    </Card>
  );
};

export default InscritsPage;
