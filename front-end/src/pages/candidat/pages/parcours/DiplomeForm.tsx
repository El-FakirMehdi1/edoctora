import React, { useState, useEffect, useRef } from 'react';
import { Save, AlertCircle, CheckCircle, Loader2, FileText, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Annexe } from '@/models/Annexe';
import { getCandidatParcours, addDiplome, updateDiplome, uploadDiplomeFile, getDiplomeFile, DiplomeDocumentType, DiplomeResponse } from '@/api/candidatService';

interface DiplomeFormProps {
  type: string; // 'BAC', 'BAC+2', 'LICENCE', 'MASTER', 'INGENIEUR'
  titre: string;
  description: string;
}

const DiplomeForm: React.FC<DiplomeFormProps> = ({ type, titre, description }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [diplomeId, setDiplomeId] = useState<number | null>(null);
  const [savedAnnexes, setSavedAnnexes] = useState<Annexe[]>([]);
  const [formData, setFormData] = useState({
    intitule: titre, type: type, specialite: '', dateCommission: '', mention: '',
    pays: 'Maroc', ville: '', province: '', etablissement: '', moyenGenerale: ''
  });
  
  const [diplomeFile, setDiplomeFile] = useState<File | null>(null);
  const [releveFile, setReleveFile] = useState<File | null>(null);
  const diplomeInputRef = useRef<HTMLInputElement>(null);
  const releveInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await getCandidatParcours();
        const existing = response.results.find(d => d.type?.toUpperCase() === type);
        if (existing) {
          setDiplomeId(existing.id);
          setSavedAnnexes(existing.annexes || []);
          setFormData({
            intitule: existing.intitule || titre,
            type: existing.type || type,
            specialite: existing.specialite || '',
            dateCommission: existing.dateCommission || '',
            mention: existing.mention || '',
            pays: existing.pays || 'Maroc',
            ville: existing.ville || '',
            province: existing.province || '',
            etablissement: existing.etablissement || '',
            moyenGenerale: existing.moyen_generale?.toString() || ''
          });
        }
      } catch (err) {
        setError('Erreur de chargement.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [type, titre]);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, docType: 'diplome' | 'releve') => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf' && file.size <= 4 * 1024 * 1024) {
      if (docType === 'diplome') setDiplomeFile(file);
      else setReleveFile(file);
      setError(null);
    } else {
      setError('Fichier invalide (PDF max 4 Mo).');
    }
  };

  const handleDownload = async (docType: DiplomeDocumentType) => {
    if (!diplomeId) return;
    try {
      const blob = await getDiplomeFile(diplomeId, docType);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `${docType}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { setError('Erreur de téléchargement.'); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true); setError(null); setSuccess(null);
    try {
      const dataToSave = {
        ...formData,
        moyen_generale: formData.moyenGenerale ? Number(formData.moyenGenerale) : undefined
      };

      let saved: DiplomeResponse;
      if (diplomeId) {
        saved = await updateDiplome(diplomeId, dataToSave);
      } else {
        const res = await addDiplome(dataToSave);
        saved = res.results.find(d => d.type?.toUpperCase() === type)!;
        setDiplomeId(saved.id);
      }

      if (diplomeFile) await uploadDiplomeFile(saved.id, 'DIPLOME', diplomeFile);
      if (releveFile) await uploadDiplomeFile(saved.id, 'RELEVE', releveFile);
      
      setSuccess('Diplôme enregistré avec succès !');
      setDiplomeFile(null); setReleveFile(null);
      if (diplomeInputRef.current) diplomeInputRef.current.value = '';
      if (releveInputRef.current) releveInputRef.current.value = '';
      
      const updated = await getCandidatParcours();
      const newSaved = updated.results.find(d => d.id === saved.id);
      setSavedAnnexes(newSaved?.annexes || []);
    } catch {
      setError("Erreur lors de l'enregistrement.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto" /></div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{titre}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {error && <Alert variant="destructive" className="mb-4"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert className="mb-4 border-green-500 bg-green-50"><CheckCircle className="h-4 w-4 text-green-600" /><AlertDescription className="text-green-800">{success}</AlertDescription></Alert>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><Label>Intitulé</Label><Input value={formData.intitule} onChange={(e) => handleChange('intitule', e.target.value)} required /></div>
            <div><Label>Spécialité</Label><Input value={formData.specialite} onChange={(e) => handleChange('specialite', e.target.value)} /></div>
            <div><Label>Date d'obtention</Label><Input type="date" value={formData.dateCommission} onChange={(e) => handleChange('dateCommission', e.target.value)} required /></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><Label>Établissement</Label><Input value={formData.etablissement} onChange={(e) => handleChange('etablissement', e.target.value)} required /></div>
            <div><Label>Ville</Label><Input value={formData.ville} onChange={(e) => handleChange('ville', e.target.value)} required /></div>
            <div><Label>Moyenne</Label><Input type="number" step="0.01" min="0" max="20" value={formData.moyenGenerale} onChange={(e) => handleChange('moyenGenerale', e.target.value)} /></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
            <div>
              <Label>Diplôme (PDF)</Label>
              {savedAnnexes.find(a => a.typeAnnexe === 'DIPLOME') && (
                <div className="text-sm text-green-600 mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4" /> Fichier enregistré
                  <Button type="button" variant="outline" size="sm" onClick={() => handleDownload('DIPLOME')}><Download className="w-4 h-4" /></Button>
                </div>
              )}
              <Input ref={diplomeInputRef} type="file" accept="application/pdf" onChange={(e) => handleFileChange(e, 'diplome')} required={!savedAnnexes.find(a => a.typeAnnexe === 'DIPLOME')} />
            </div>
            <div>
              <Label>Relevé de notes (PDF)</Label>
              {savedAnnexes.find(a => a.typeAnnexe === 'RELEVE') && (
                <div className="text-sm text-green-600 mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4" /> Fichier enregistré
                  <Button type="button" variant="outline" size="sm" onClick={() => handleDownload('RELEVE')}><Download className="w-4 h-4" /></Button>
                </div>
              )}
              <Input ref={releveInputRef} type="file" accept="application/pdf" onChange={(e) => handleFileChange(e, 'releve')} required={!savedAnnexes.find(a => a.typeAnnexe === 'RELEVE')} />
            </div>
          </div>

          <Button type="submit" disabled={isSaving} className="w-full">
            {isSaving ? <Loader2 className="animate-spin mr-2" /> : <Save className="mr-2" />} Enregistrer {titre}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default DiplomeForm;