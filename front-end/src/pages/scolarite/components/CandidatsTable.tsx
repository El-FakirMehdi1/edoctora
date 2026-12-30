import React from 'react';
import { CheckCircle, FileCheck, FolderOpen, Inbox, Loader2 } from 'lucide-react';
import { ScolariteDossier } from '@/api/scolariteService';

interface CandidatsTableProps {
  dossiers: ScolariteDossier[];
  onViewDetails: (dossier: ScolariteDossier) => void;
  loading?: boolean;
}

export const StatutBadge: React.FC<{ statut: ScolariteDossier['statut'] }> = ({ statut }) => {
  if (statut === 'VALIDEE') {
    return (
      <span className="sc-badge sc-badge-valide">
        <CheckCircle className="sc-badge-icon" aria-hidden="true" />
        Inscription validée
      </span>
    );
  }
  if (statut === 'RECU') {
    return (
      <span className="sc-badge sc-badge-recu">
        <FileCheck className="sc-badge-icon" aria-hidden="true" />
        Dossier reçu
      </span>
    );
  }
  return (
    <span className="sc-badge sc-badge-attente">
      <Inbox className="sc-badge-icon" aria-hidden="true" />
      Dossier à recevoir
    </span>
  );
};

const COLONNES = ['CNE', 'Nom', 'Prénom', 'Sujet', 'Directeur', 'Reçu le', 'État', 'Dossier'];

export const CandidatsTable: React.FC<CandidatsTableProps> = ({ dossiers, onViewDetails, loading }) => {
  if (loading) {
    return (
      <div className="sc-message" role="status">
        <Loader2 className="sc-message-icon sc-spin" aria-hidden="true" />
        Chargement des dossiers...
      </div>
    );
  }

  if (dossiers.length === 0) {
    return (
      <div className="sc-message">
        <Inbox className="sc-message-icon" aria-hidden="true" />
        Aucun candidat accepté à afficher
      </div>
    );
  }

  // Les "role" gardent le sens du tableau pour les lecteurs d'écran quand le CSS l'affiche en cartes (mobile)
  return (
    <table className="sc-table" role="table" aria-label="Dossiers des candidats acceptés">
      <thead className="sc-thead" role="rowgroup">
        <tr className="sc-head-row" role="row">
          {COLONNES.map((colonne) => (
            <th key={colonne} className="sc-head-cell" role="columnheader" scope="col">{colonne}</th>
          ))}
        </tr>
      </thead>
      <tbody className="sc-tbody" role="rowgroup">
        {dossiers.map((d) => (
          <tr key={`${d.candidatId}-${d.sujetId}`} className="sc-row" role="row" onDoubleClick={() => onViewDetails(d)}>
            <td className="sc-cell sc-cell-fort" role="cell" data-label="CNE">{d.cne}</td>
            <td className="sc-cell" role="cell" data-label="Nom">{d.nom}</td>
            <td className="sc-cell" role="cell" data-label="Prénom">{d.prenom}</td>
            <td className="sc-cell" role="cell" data-label="Sujet">{d.sujetTitre || '-'}</td>
            <td className="sc-cell" role="cell" data-label="Directeur">
              {d.directeurNom && d.directeurPrenom ? `${d.directeurPrenom} ${d.directeurNom}` : '-'}
            </td>
            <td className="sc-cell sc-cell-date" role="cell" data-label="Reçu le">{d.dateDiposeDossier || '-'}</td>
            <td className="sc-cell sc-cell-badge" role="cell" data-label="État">
              <StatutBadge statut={d.statut} />
            </td>
            <td className="sc-cell sc-cell-action" role="cell">
              <button
                type="button"
                className="sc-btn sc-btn-clair sc-btn-ouvrir"
                aria-label={`Ouvrir le dossier de ${d.prenom} ${d.nom}`}
                title="Ouvrir le dossier"
                onClick={() => onViewDetails(d)}
              >
                <FolderOpen className="sc-icon" aria-hidden="true" />
                <span className="sc-btn-texte">Ouvrir le dossier</span>
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default CandidatsTable;
