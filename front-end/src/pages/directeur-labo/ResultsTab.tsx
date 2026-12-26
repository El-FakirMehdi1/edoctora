import DecisionBadge from '@/components/DecisionBadge';
import { DirecteurLaboService } from '@/api/directeurLaboService';
import React from 'react';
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
import { Examiner } from '@/models/Examiner';

interface ResultsTabProps {
    results: Examiner[];
    onReload: () => void;
    searchTerm: string;
    onViewCandidateDetails: (candidateData: { cne: string; nom: string; prenom: string }) => Promise<void>;
}

const ResultsTab: React.FC<ResultsTabProps> = ({ onReload, results, searchTerm, onViewCandidateDetails }) => {
    const [saving, setSaving] = React.useState<number | null>(null);
    const [message, setMessage] = React.useState('');
    async function valider(result: Examiner) {
        setSaving(result.id);
        setMessage('');
        try {
            await DirecteurLaboService.validateExaminer(result.id, { valider: !result.valider });
            onReload();
        } catch {
            setMessage("Validation impossible. Rechargez les résultats avant de réessayer.");
        } finally {
            setSaving(null);
        }
    }
    const [commission, setCommission] = React.useState('');
    const [decision, setDecision] = React.useState('');
    const [professeur, setProfesseur] = React.useState('');
    const [sujet, setSujet] = React.useState('');
    const responsable = (row: Examiner) =>
        [row.sujet?.professeur?.prenom, row.sujet?.professeur?.nom].filter(Boolean).join(' ');
    const choix = (label: string, value: string, setter: (value: string) => void, values: string[]) => (
        <select className="rounded-md border p-2 text-sm" aria-label={label} value={value}
                onChange={event => setter(event.target.value)}>
            <option value="">{label}</option>
            {[...new Set(values.filter(Boolean))].sort().map(item => <option key={item}>{item}</option>)}
        </select>
    );
    const filteredResults = results.filter(row =>
        (!commission || String(row.commission) === commission) &&
        (!decision || (row.decision?.trim() || 'En attente') === decision) &&
        (!professeur || responsable(row) === professeur) &&
        (!sujet || row.sujet?.titre === sujet) &&
        [row.cne, row.candidat?.nom, row.candidat?.prenom, row.sujet?.titre, responsable(row)]
            .some(value => value?.toLowerCase().includes(searchTerm.trim().toLowerCase()))
    );

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
        >
            {message && <p role="alert">{message}</p>}
            <div className="mb-4 flex flex-wrap gap-2">
                {choix('Commission', commission, setCommission, results.map(r => String(r.commission ?? '')))}
                {choix('Sujet', sujet, setSujet, results.map(r => r.sujet?.titre))}
                {choix('Professeur', professeur, setProfesseur, results.map(responsable))}
                {choix('Décision', decision, setDecision, results.map(r => r.decision?.trim() || 'En attente'))}
            </div>
            <DataTable>
                <TableHeader>
                    <TableRow>
                        <TableHead>CNE</TableHead>
                        <TableHead>Candidat</TableHead>
                        <TableHead>Sujet</TableHead>
                        <TableHead>Note de dossier</TableHead>
                        <TableHead>Note d'entretien</TableHead>
                        <TableHead>Responsable</TableHead>
                        <TableHead>Commission</TableHead>
                        <TableHead>Validation</TableHead>
                        <TableHead>Publication</TableHead>
                        <TableHead>Décision</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {filteredResults.map((result) => (
                        <TableRow key={result.id}>
                            <TableCell>
                                <Button 
                                    variant="link" 
                                    className="p-0 h-auto font-normal text-blue-600 hover:text-blue-800"
                                    onClick={async () => {
                                        // Create a joined data object similar to what CandidatesTab uses
                                        const candidateData = {
                                            id: result.candidat?.id || 0,
                                            cne: result.cne,
                                            nom: result.candidat?.nom || '',
                                            prenom: result.candidat?.prenom || '',
                                            sujetPostule: result.sujet?.titre || '',
                                            directeurNom: '', // Not available in this context
                                            directeurPrenom: '',
                                            codirecteurNom: '',
                                            codirecteurPrenom: '',
                                            formationDoctorale: '' // Not available in this context
                                        };
                                        await onViewCandidateDetails(candidateData);
                                    }}
                                >
                                    {result.cne}
                                </Button>
                            </TableCell>
                            <TableCell>{result.candidat?.nom} {result.candidat?.prenom}</TableCell>
                            <TableCell>{result.sujet?.titre}</TableCell>

                            <TableCell>{result.noteDossier ?? '-'}</TableCell>
                            <TableCell>{result.noteEntretien ?? '-'}</TableCell>
                            <TableCell>{responsable(result) || '-'}</TableCell>
                            <TableCell>{result.commission ?? '-'}</TableCell>
                            <TableCell>
                                {result.publier ? 'Validé' : <Button size="sm" variant="outline"
                                    disabled={saving !== null || !result.decision?.trim()}
                                    onClick={() => valider(result)}>
                                    {saving === result.id ? '...' : result.valider ? 'Annuler la validation' : 'Valider'}
                                </Button>}
                            </TableCell>
                            <TableCell>{result.publier ? 'Publié' : 'Non publié'}</TableCell>
                            <TableCell><DecisionBadge decision={result.decision} /></TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </DataTable>

            {filteredResults.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                    Aucun résultat trouvé
                </div>
            )}
        </motion.div>
    );
};

export default ResultsTab;