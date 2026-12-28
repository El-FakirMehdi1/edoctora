import type {InscritCed} from './types'
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from '@/components/ui/table'

export function InscritsTab({inscrits}:{inscrits:InscritCed[]}) {
  if(!inscrits.length) return <p>Aucun dossier correspondant.</p>
  return <Table>
    <TableHeader><TableRow><TableHead>Nom</TableHead><TableHead>Prenom</TableHead><TableHead>Sujet</TableHead><TableHead>Laboratoire</TableHead><TableHead>Formation doctorale</TableHead></TableRow></TableHeader>
    <TableBody>{inscrits.map(row=><TableRow key={row.id}>
      <TableCell>{row.nom}</TableCell>
      <TableCell>{row.prenom}</TableCell>
      <TableCell>{row.sujet}</TableCell>
      <TableCell>{row.laboratoire}</TableCell>
      <TableCell>{row.formationDoctorale}</TableCell>
    </TableRow>)}</TableBody>
  </Table>
}
