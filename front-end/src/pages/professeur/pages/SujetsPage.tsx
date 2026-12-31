import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/components/ui/alert-dialog';
import React, { useState, useEffect } from 'react';
import { BookOpen, Search, Plus, Edit, Trash2, MoreHorizontal } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ProfesseurService } from '@/api/professeurService';
import { SujetResponse } from '@/models/SujetResponse';
import { FormationDoctorale } from '@/models/FormationDoctorale';
import { Professeur } from '@/models/Professeur';
import { useToast } from '@/hooks/use-toast';

const SujetsPage: React.FC = () => {
  const [sujets, setSujets] = useState<SujetResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSujetDialogOpen, setIsSujetDialogOpen] = useState(false);
  const [formations, setFormations] = useState<FormationDoctorale[]>([]);
  const [professeurs, setProfesseurs] = useState<Professeur[]>([]);
  const { toast } = useToast();

  const [sujetFormData, setSujetFormData] = useState({
    titre: '',
    description: '',
    formationDoctorale: '',
    coDirecteur: '',
  });

  useEffect(() => {
    fetchSujets();
    fetchFormations();
    fetchProfesseurs();
  }, []);

  const fetchSujets = async () => {
    setLoading(true);
    try {
      const response = await ProfesseurService.getSujets();
      setSujets(response || []);
    } catch (error) {
      console.error('Error fetching sujets:', error);
      setSujets([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchFormations = async () => {
    try {
      const response = await ProfesseurService.getFormationsDoctorales();
      setFormations(response.results || []);
    } catch (error) {
      console.error('Error fetching formations:', error);
      setFormations([]);
    }
  };

  const fetchProfesseurs = async () => {
    try {
      const response = await ProfesseurService.getProfesseurs();
      setProfesseurs(response.results || []);
    } catch (error) {
      console.error('Error fetching professeurs:', error);
      setProfesseurs([]);
    }
  };

  
  const [pendingDelete, setPendingDelete] = useState<SujetResponse | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const ouvrir = (sujet?: SujetResponse) => {
    setEditingId(sujet?.id ?? null);
    setSujetFormData({
      titre: sujet?.titre ?? '',
      description: sujet?.description ?? '',
      formationDoctorale: sujet?.formationDoctorale?.id?.toString() ?? '',
      coDirecteur: sujet?.coDirecteur?.id?.toString() ?? '',
    });
    setIsSujetDialogOpen(true);
  };

  async function supprimer() {
    if (!pendingDelete || saving) return;
    setSaving(true);
    setDeleteError('');
    try {
      await ProfesseurService.deleteSujet(pendingDelete.id);
      setSujets(current => current.filter(s => s.id !== pendingDelete.id));
      setPendingDelete(null);
      toast({ title: 'Sujet supprimé' });
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status;
      if (status === 404) {
        setPendingDelete(null);
        await fetchSujets();
        toast({ title: 'Ce sujet n’existe plus.' });
      } else {
        setDeleteError(status === 409
          ? 'Ce sujet est publié ou lié à une commission ou à une candidature. Il ne peut plus être supprimé.'
          : status === 403 ? 'Vous ne pouvez pas supprimer ce sujet.'
          : 'La suppression a échoué. Vérifiez votre connexion et réessayez.');
      }
    } finally {
      setSaving(false);
    }
  }

  const actions = (sujet: SujetResponse) => !sujet.publier && (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" disabled={saving}
          aria-label={'Actions pour ' + sujet.titre}
          className="h-9 w-9 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-primary data-[state=open]:bg-blue-50">
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 rounded-xl p-1.5 shadow-lg">
        <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg py-2" onSelect={() => ouvrir(sujet)}>
          <Edit className="h-4 w-4" /> Modifier
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={sujet.enCommission}
          className="cursor-pointer gap-2 rounded-lg py-2 text-red-700 focus:bg-red-50 focus:text-red-800"
          onSelect={() => { setDeleteError(''); setPendingDelete(sujet); }}>
          <Trash2 className="h-4 w-4" /> Supprimer
        </DropdownMenuItem>
        {sujet.enCommission && (
          <p className="px-2 pb-1 text-xs leading-5 text-muted-foreground">
            Suppression bloquée par une commission liée à ce sujet.
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const handleCreateSujet = async () => {
    if (saving) return;
    setSaving(true);
  try {
    const newSujet = {
      titre: sujetFormData.titre,
      description: sujetFormData.description,
      formationDoctoraleId: sujetFormData.formationDoctorale
        ? parseInt(sujetFormData.formationDoctorale)
        : undefined,
      coDirecteurId: sujetFormData.coDirecteur
        ? parseInt(sujetFormData.coDirecteur)
        : undefined,
    };

    if (editingId === null) await ProfesseurService.createSujet(newSujet);
    else await ProfesseurService.updateSujet(editingId, newSujet);

    toast({
      title: "Succès",
      description: editingId === null ? "Sujet enregistré." : "Modifications enregistrées.",
    });

    setSujetFormData({
      titre: '',
      description: '',
      formationDoctorale: '',
      coDirecteur: '',
    });

    setIsSujetDialogOpen(false);
    await fetchSujets();

  } catch (error) {
    console.error('Error creating sujet:', error);

    toast({
      title: "Erreur",
      description: "Erreur lors de la création du sujet",
      variant: "destructive",
    });
  } finally { setSaving(false); }
};


  const query = searchTerm.trim().toLocaleLowerCase('fr');
  const filteredSujets = sujets.filter(sujet =>
    [sujet.titre, sujet.description, sujet.motsCles].some(value => value?.toLocaleLowerCase('fr').includes(query))
  );

  const getStatusBadge = (publier: boolean) => (
    <Badge variant="outline" className={'shrink-0 gap-1.5 whitespace-nowrap py-1 font-medium ' + (publier
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : 'border-amber-200 bg-amber-50 text-amber-900')}>
      <span aria-hidden="true" className={'h-1.5 w-1.5 rounded-full ' + (publier ? 'bg-emerald-600' : 'bg-amber-500')} />
      {publier ? 'Publié' : 'N publié'}
    </Badge>
  );

  const formatDate = (value: string | null | undefined) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    const pad = (n: number) => String(n).padStart(2, '0');
    return [pad(date.getDate()), pad(date.getMonth() + 1), date.getFullYear()].join('/')
      + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Mes Sujets de Recherche
          </CardTitle>
          <Button onClick={() => ouvrir()} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Ajouter un sujet
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="search" aria-label="Rechercher un sujet"
            placeholder="Rechercher par titre, description ou mots-clés..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {filteredSujets.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Aucun sujet trouvé</p>
            <p className="text-sm mt-1">{query ? 'Essayez un autre mot-clé.' : 'Vous n’avez pas encore créé de sujet de recherche.'}</p>
          </div>
        ) : (
          <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titre</TableHead>
                  <TableHead>Formation Doctorale</TableHead>
                  <TableHead>Date de Dépôt</TableHead>
                  <TableHead className="whitespace-nowrap">Co-directeur</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="w-16 text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSujets.map((sujet) => (
                  <TableRow key={sujet.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{sujet.titre}</p>
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {sujet.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {sujet.formationDoctorale?.titre || 'N/A'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(sujet.dateDepot)}</TableCell>
                    <TableCell>
                      {sujet.coDirecteur 
                        ? `${sujet.coDirecteur.prenom} ${sujet.coDirecteur.nom}`
                        : 'Aucun'}
                    </TableCell>
                    <TableCell>{getStatusBadge(sujet.publier)}</TableCell>
                    <TableCell className="text-center">{actions(sujet)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Sujet Cards for mobile view */}
        <div className="lg:hidden space-y-4 mt-4">
          {filteredSujets.map((sujet) => (
            <Card key={sujet.id} className="bg-muted/30">
              <CardContent className="pt-4">
                <div className="flex justify-between items-start gap-3 mb-3">
                  <div>
                    <p className="font-semibold">{sujet.titre}</p>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {sujet.description}
                    </p>
                  </div>
                  {actions(sujet)}
                </div>
                <div className="mb-3">{getStatusBadge(sujet.publier)}</div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-muted-foreground" />
                    <span>{sujet.formationDoctorale?.titre || 'N/A'}</span>
                  </div>
                  <p className="text-muted-foreground">
                    Déposé le {formatDate(sujet.dateDepot)}
                  </p>
                  {sujet.coDirecteur && (
                    <p className="text-muted-foreground">
                      Co-directeur: {sujet.coDirecteur.prenom} {sujet.coDirecteur.nom}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>

      <AlertDialog open={!!pendingDelete} onOpenChange={open => { if (!open && !saving) setPendingDelete(null); }}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce sujet ?</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              Le sujet « {pendingDelete?.titre} » sera supprimé définitivement.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Annuler</AlertDialogCancel>
            <Button variant="destructive" disabled={saving} onClick={supprimer}>
              {saving ? 'Suppression…' : 'Supprimer'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={isSujetDialogOpen} onOpenChange={setIsSujetDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId === null ? 'Proposer un sujet' : 'Modifier le sujet'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="titre" className="text-right">Titre</Label>
              <Input
                id="titre"
                value={sujetFormData.titre}
                onChange={(e) => setSujetFormData({ ...sujetFormData, titre: e.target.value })}
                className="col-span-3"
                placeholder="Titre du sujet de recherche"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className="text-right">Description</Label>
              <Textarea
                id="description"
                value={sujetFormData.description}
                onChange={(e) => setSujetFormData({ ...sujetFormData, description: e.target.value })}
                className="col-span-3"
                placeholder="Description du sujet de recherche"
                rows={4}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="formation" className="text-right">Formation Doctorale</Label>
              <Select
                value={sujetFormData.formationDoctorale}
                onValueChange={(value) => setSujetFormData({ ...sujetFormData, formationDoctorale: value })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Sélectionner une formation" />
                </SelectTrigger>
                <SelectContent>
                  {formations.map((formation) => (
                    <SelectItem key={formation.id} value={String(formation.id)}>
                      {formation.titre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="coDirecteur" className="text-right">Co-directeur</Label>
              <Select
                value={sujetFormData.coDirecteur}
                onValueChange={(value) => setSujetFormData({ ...sujetFormData, coDirecteur: value })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Sélectionner un co-directeur (optionnel)" />
                </SelectTrigger>
                <SelectContent>
                  {professeurs.map((professeur) => (
                    <SelectItem key={professeur.id} value={String(professeur.id)}>
                      {professeur.prenom} {professeur.nom}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsSujetDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleCreateSujet} disabled={saving || !sujetFormData.titre.trim() || !sujetFormData.formationDoctorale}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default SujetsPage;
