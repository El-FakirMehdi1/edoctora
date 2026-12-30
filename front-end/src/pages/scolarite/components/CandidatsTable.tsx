import React from 'react';
import { Eye, CheckCircle, Clock, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table as DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ScolariteDossier } from '@/api/scolariteService';

interface CandidatsTableProps {
  dossiers: ScolariteDossier[];
  onViewDetails: (dossier: ScolariteDossier) => void;
  loading?: boolean;
}

export const StatutBadge: React.FC<{ statut: ScolariteDossier['statut'] }> = ({ statut }) => {
  if (statut === 'VALIDEE') {
    return (
      <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
        <CheckCircle className="w-3 h-3 mr-1" />
        Inscription validée
      </Badge>
    );
  }
  if (statut === 'RECU') {
    return (
      <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
        <Clock className="w-3 h-3 mr-1" />
        Dossier reçu
      </Badge>
    );
  }
  return (
    <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
      <Inbox className="w-3 h-3 mr-1" />
      Dossier à recevoir
    </Badge>
  );
};

export const CandidatsTable: React.FC<CandidatsTableProps> = ({ dossiers, onViewDetails, loading }) => {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (dossiers.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Aucun candidat accepté pour le moment
      </div>
    );
  }

  return (
    <DataTable>
      <TableHeader>
        <TableRow className="bg-primary/5">
          <TableHead>CNE</TableHead>
          <TableHead>Nom</TableHead>
          <TableHead>Prénom</TableHead>
          <TableHead>Sujet</TableHead>
          <TableHead>Directeur</TableHead>
          <TableHead>Reçu le</TableHead>
          <TableHead>État</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dossiers.map((d) => (
          <TableRow
            key={`${d.candidatId}-${d.sujetId}`}
            className="cursor-pointer hover:bg-muted/50"
            onDoubleClick={() => onViewDetails(d)}
          >
            <TableCell className="font-medium">{d.cne}</TableCell>
            <TableCell>{d.nom}</TableCell>
            <TableCell>{d.prenom}</TableCell>
            <TableCell className="max-w-xs truncate">{d.sujetTitre || '-'}</TableCell>
            <TableCell>
              {d.directeurNom && d.directeurPrenom ? `${d.directeurPrenom} ${d.directeurNom}` : '-'}
            </TableCell>
            <TableCell>{d.dateDiposeDossier || '-'}</TableCell>
            <TableCell>
              <StatutBadge statut={d.statut} />
            </TableCell>
            <TableCell>
              <Button variant="outline" size="sm" onClick={() => onViewDetails(d)}>
                <Eye className="w-4 h-4" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </DataTable>
  );
};

export default CandidatsTable;
