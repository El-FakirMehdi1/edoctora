import {usePerimetre} from '@/components/usePerimetre'
import {usePagination} from '@/components/usePagination'
import React, { useState, useEffect } from 'react';
import { Search, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { CandidatsTab, ResultDTO } from '../components';
import { ExaminerResponse } from '@/models/ExaminerResponse';
import apiClient from '@/api/directeurCedService';

const CandidatsPage: React.FC = () => {
  const [candidats, setCandidats] = useState<ExaminerResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchCandidats = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get<ResultDTO<ExaminerResponse>>('/api/get-ced-candidats/');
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

  const scope=usePerimetre("ced",candidats.map(item=>item.sujet))
  const filteredCandidats = candidats.filter(examiner => scope.sujet(examiner.sujet?.id) && (
    examiner.candidat?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    examiner.candidat?.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    examiner.candidat?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    examiner.candidat?.cne?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    examiner.cne?.toLowerCase().includes(searchTerm.toLowerCase())
  ));
  const {pageRows,pagination}=usePagination(filteredCandidats,15,[searchTerm,scope.choix])


  const downloadReport = async () => {
    try {
      const response = await apiClient.get('/api/download-registration-report?candidats=true', {
        responseType: 'blob'
      });
      const blob = new Blob([response.data as BlobPart]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rapport-candidats.csv';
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
      <CardContent className="p-6 register-search">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input type="search" aria-label="Rechercher dans le registre"
              placeholder="Rechercher par nom, prénom, CNE ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button
            variant="outline"
            onClick={downloadReport}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Télécharger le rapport
          </Button>
        </div>

        <div className="row-tools">{scope.filtres}<span role="status" className="text-sm text-muted-foreground">{filteredCandidats.length} sur {candidats.length}</span>{pagination}</div>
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
