import type {CandidatCed} from './types'
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from '@/components/ui/table'

export function CandidatsTab({candidats}:{candidats:CandidatCed[]}) {
  if(!candidats.length) return <p>Aucun dossier correspondant.</p>
  return <Table>
    <TableHeader><TableRow><TableHead>Nom</TableHead><TableHead>Prenom</TableHead><TableHead>Email</TableHead></TableRow></TableHeader>
    <TableBody>{candidats.map(row=><TableRow key={row.id}>
      <TableCell>{row.nom}</TableCell>
      <TableCell>{row.prenom}</TableCell>
      <TableCell>{row.email}</TableCell>
    </TableRow>)}</TableBody>
  </Table>
}
