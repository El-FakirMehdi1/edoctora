import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AlertCircle, CheckCircle, Download, FileCheck, FileUp, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Annexe } from '@/models/Annexe';
import { getCandidatParcours, addDiplome, updateDiplome, uploadDiplomeFile, getDiplomeFile, DiplomeDocumentType, DiplomeResponse } from '@/api/candidatService';

interface DiplomeFormProps {
  type: string; // 'BAC', 'BAC+2', 'LICENCE', 'MASTER', 'INGENIEUR'
  titre: string;
  description: string;
}

const DiplomeForm: React.FC<DiplomeFormProps> = ({ type, titre, description }) => {
  const onSaved = useOutletContext<() => void>();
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
      // On vide le champ pour ne pas garder un fichier refusé
      e.target.value = '';
      if (docType === 'diplome') setDiplomeFile(null);
      else setReleveFile(null);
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
      onSaved?.();
    } catch {
      setError("Erreur lors de l'enregistrement.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="cd-loading" role="status"><Loader2 className="cd-spin" /> Chargement...</div>;

  // Zone de dépôt d'un PDF (diplôme ou relevé)
  const renderDepot = (
    label: string, docType: DiplomeDocumentType, file: File | null,
    inputRef: React.RefObject<HTMLInputElement>, name: 'diplome' | 'releve'
  ) => {
    const isSaved = savedAnnexes.some(a => a.typeAnnexe === docType);
    return (
      <div className="cd-drop-col">
        <div className={isSaved || file ? 'cd-drop cd-drop-done' : 'cd-drop'}>
          {isSaved || file ? <FileCheck className="cd-nav-icon" /> : <FileUp className="cd-nav-icon" />}
          <span className="cd-drop-title">{label}</span>
          <span className="cd-drop-file">
            {file ? file.name : isSaved ? 'Fichier enregistré. Cliquez pour le remplacer.' : 'Cliquez ou déposez un PDF, 4 Mo maximum'}
          </span>
          <input ref={inputRef} type="file" accept="application/pdf" aria-label={`${label} (PDF)`} className="cd-drop-input"
            onChange={(e) => handleFileChange(e, name)} required={!isSaved} />
        </div>
        {isSaved && (
          <Button type="button" variant="outline" size="sm" onClick={() => handleDownload(docType)}>
            <Download className="cd-icon" /> Télécharger le fichier
          </Button>
        )}
      </div>
    );
  };

  return (
    <section className="cd-card">
      <h3 className="cd-card-title">{titre}</h3>
      <p className="cd-card-desc">{description}</p>

      <form onSubmit={handleSubmit} className="cd-card-body">
        <div className="cd-fields">
          <div className="cd-field"><Label htmlFor="intitule">Intitulé *</Label><Input id="intitule" value={formData.intitule} onChange={(e) => handleChange('intitule', e.target.value)} required /></div>
          <div className="cd-field"><Label htmlFor="specialite">Spécialité</Label><Input id="specialite" value={formData.specialite} onChange={(e) => handleChange('specialite', e.target.value)} /></div>
          <div className="cd-field"><Label htmlFor="etablissement">Établissement *</Label><Input id="etablissement" value={formData.etablissement} onChange={(e) => handleChange('etablissement', e.target.value)} required /></div>
          <div className="cd-field"><Label htmlFor="ville">Ville *</Label><Input id="ville" value={formData.ville} onChange={(e) => handleChange('ville', e.target.value)} required /></div>
          <div className="cd-field"><Label htmlFor="dateCommission">Date d'obtention *</Label><Input id="dateCommission" type="date" value={formData.dateCommission} onChange={(e) => handleChange('dateCommission', e.target.value)} required /></div>
          <div className="cd-field"><Label htmlFor="moyenne">Moyenne sur 20</Label><Input id="moyenne" type="number" step="0.01" min="0" max="20" value={formData.moyenGenerale} onChange={(e) => handleChange('moyenGenerale', e.target.value)} /></div>
        </div>

        <div className="cd-drops">
          {renderDepot('Diplôme', 'DIPLOME', diplomeFile, diplomeInputRef, 'diplome')}
          {renderDepot('Relevé de notes', 'RELEVE', releveFile, releveInputRef, 'releve')}
        </div>

        {error && <div className="cd-note cd-note-error" role="alert"><AlertCircle className="cd-note-icon" /><p>{error}</p></div>}
        {success && <div className="cd-note cd-note-ok" role="status"><CheckCircle className="cd-note-icon" /><p>{success}</p></div>}

        <div className="cd-actions cd-actions-end">
          <Button type="submit" size="lg" disabled={isSaving}>
            {isSaving ? <Loader2 className="cd-icon animate-spin" /> : <Save className="cd-icon" />} Enregistrer
          </Button>
        </div>
      </form>
    </section>
  );
};

export default DiplomeForm;
