import {usePagination} from '@/components/usePagination'
import React, { useEffect, useState } from 'react';
import { ClipboardList, Download, Search } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import {
  getAllInscriptions,
  telechargerRapportInscription,
} from '@/api/directeurPoleService';
import { Inscription } from '@/models/Inscription';

const formaterDate = (date: string | null | undefined): string => {
  if (!date) return '-';
  const [annee, mois, jour] = date.split('-');
  return jour && mois && annee ? `${jour}/${mois}/${annee}` : date;
};

export const InscriptionTab: React.FC = () => {

  const [inscriptions, setInscriptions] = useState<Inscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [telechargement, setTelechargement] = useState(false);

  useEffect(() => {

    const charger = async () => {
      try {
        // L'endpoint ne renvoie que les inscriptions validées
        const resultat = await getAllInscriptions();
        setInscriptions(resultat.results || []);
      } catch (e) {
        console.error(e);
        setError(true);
        toast.error('Erreur lors du chargement des inscrits');
      } finally {
        setLoading(false);
      }
    };

    charger();

  }, []);

  const telecharger = async () => {
    setTelechargement(true);
    try {
      await telechargerRapportInscription();
      toast.success("Rapport d'inscription téléchargé");
    } catch (e) {
      console.error(e);
      toast.error("Erreur lors du téléchargement du rapport d'inscription");
    } finally {
      setTelechargement(false);
    }
  };

  const inscriptionsFiltrees = inscriptions.filter(i =>
    `${i.candidat?.nom ?? ''} ${i.candidat?.prenom ?? ''} ${i.candidat?.cne ?? ''} ${i.sujet?.titre ?? ''} ${i.sujet?.formationDoctorale?.titre ?? ''}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  const {pageRows,pagination}=usePagination(inscriptionsFiltrees,15,searchTerm)
  return (
    <div className="space-y-6">

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-5 h-5" />
          <div>
            <h3 className="text-lg font-semibold">Inscrits</h3>
            <p className="text-sm text-muted-foreground">
              Doctorants dont l'inscription a été validée.
            </p>
          </div>
        </div>

        <Button onClick={telecharger} disabled={telechargement}>
          <Download className="w-4 h-4 mr-2" />
          {telechargement ? 'Téléchargement...' : "Télécharger le rapport d'inscription"}
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher par candidat, CNE, sujet ou formation..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {pagination}
      {loading ? (

        <p className="text-center py-8">Chargement des inscrits...</p>

      ) : error ? (

        <p className="text-center py-8 text-red-600">
          Impossible de charger les inscrits.
        </p>

      ) : inscriptionsFiltrees.length === 0 ? (

        <p className="text-center py-8 text-muted-foreground">
          {inscriptions.length === 0
            ? 'Aucune inscription validée pour le moment'
            : 'Aucun inscrit ne correspond à la recherche'}
        </p>

      ) : (

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b">
            <tr>
              <th className="p-4">Candidat</th>
              <th className="p-4">CNE</th>
              <th className="p-4">Sujet</th>
              <th className="p-4">Formation doctorale</th>
              <th className="p-4">Dépôt du dossier</th>
            </tr>
            </thead>
            <tbody>
            {pageRows.map(i => (
              <tr key={i.id} className="border-b">
                <td data-field="Candidat" className="p-4">
                  {i.candidat?.nom} {i.candidat?.prenom}
                </td>
                <td data-field="CNE" className="p-4">{i.candidat?.cne || '-'}</td>
                <td data-field="Sujet" className="p-4">{i.sujet?.titre || '-'}</td>
                <td data-field="Formation doctorale" className="p-4">{i.sujet?.formationDoctorale?.titre || '-'}</td>
                <td data-field="Dépôt du dossier" className="p-4">{formaterDate(i.dateDiposeDossier)}</td>
              </tr>
            ))}
            </tbody>
          </table>
        </div>

      )}

      {!loading && !error && (
        <div className="bg-blue-50 p-4 rounded-lg text-center">
          <div className="text-2xl font-bold text-blue-600">
            {inscriptions.length}
          </div>
          <div className="text-sm text-muted-foreground">
            Inscrits
          </div>
        </div>
      )}

    </div>
  );
};
