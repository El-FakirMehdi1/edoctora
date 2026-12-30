import React, { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AlertCircle, Camera, CheckCircle, Download, FileText, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ArabicKeyboard from '../components/ArabicKeyboard';
import {
  getCandidatFile,
  getCandidatInfo,
  updateCandidatInfo,
  uploadCandidatFile,
  CandidatResponse
} from '@/api/candidatService';

interface CandidatInfo {
  nom: string;
  prenom: string;
  nomCandidatAr: string;
  prenomCandidatAr: string;
  cin: string;
  cne: string;
  dateDeNaissance: string;
  sexe: string;
  villeDeNaissance: string;
  villeDeNaissanceAr: string;
  adresse: string;
  ville: string;
  telCandidat: string;
  pays: string;
  fonctionnaire: string;
  pathPhoto?: string;
  pathCv?: string;
}

// Les 3 champs qui ouvrent le clavier arabe
type ChampArabe = 'nomCandidatAr' | 'prenomCandidatAr' | 'villeDeNaissanceAr';

interface ApiError extends Error {
  friendlyMessage?: string;
}

const countries = [
  { country: 'Maroc' },
  { country: 'France' },
  { country: 'Algérie' },
  { country: 'Tunisie' },
  { country: 'Espagne' },
  { country: 'Belgique' },
  { country: 'Canada' },
  { country: 'Autre' }
];

const InfoPersonnellesPage: React.FC = () => {
  const refreshMenu = useOutletContext<() => void>();
  const [clavier, setClavier] = useState<{ champ: ChampArabe; input: HTMLInputElement } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedCv, setSelectedCv] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [savedPhotoUrl, setSavedPhotoUrl] = useState<string | null>(null);
  const [isDownloadingCv, setIsDownloadingCv] = useState(false);

  const [formData, setFormData] = useState<CandidatInfo>({
    nom: '',
    prenom: '',
    nomCandidatAr: '',
    prenomCandidatAr: '',
    cin: '',
    cne: '',
    dateDeNaissance: '',
    sexe: 'm',
    villeDeNaissance: '',
    villeDeNaissanceAr: '',
    adresse: '',
    ville: '',
    telCandidat: '',
    pays: 'Maroc',
    fonctionnaire: 'non'
  });

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const candidatData = await getCandidatInfo();
        
        // Map API response to form data
        setFormData({
          nom: candidatData.nom || '',
          prenom: candidatData.prenom || '',
          nomCandidatAr: candidatData.nomCandidatAr || '',
          prenomCandidatAr: candidatData.prenomCandidatAr || '',
          cin: candidatData.cin || '',
          cne: candidatData.cne || '',
          dateDeNaissance: candidatData.dateDeNaissance || '',
          sexe: candidatData.sexe || 'm',
          villeDeNaissance: candidatData.villeDeNaissance || '',
          villeDeNaissanceAr: candidatData.villeDeNaissanceAr || '',
          adresse: candidatData.adresse || '',
          ville: candidatData.ville || '',
          telCandidat: candidatData.telCandidat || '',
          pays: candidatData.pays || 'Maroc',
          fonctionnaire: candidatData.fonctionnaire === 'true' ? 'oui' : 'non',
          pathPhoto: candidatData.pathPhoto,
          pathCv: candidatData.pathCv
        });

        // Update localStorage with latest user info
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          localStorage.setItem('user', JSON.stringify({
            ...userData,
            nom: candidatData.nom,
            prenom: candidatData.prenom,
            email: candidatData.email,
            pathPhoto: candidatData.pathPhoto
          }));
        }
      } catch (err: unknown) {
        console.error('Error fetching candidat info:', err);
        const apiError = err as ApiError;
        setError(apiError.friendlyMessage || 'Impossible de charger vos informations. Veuillez réessayer plus tard.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    if (!formData.pathPhoto) {
      setSavedPhotoUrl(null);
      return;
    }

    getCandidatFile('photo')
      .then((file) => {
        objectUrl = URL.createObjectURL(file);
        if (active) {
          setSavedPhotoUrl(objectUrl);
        } else {
          URL.revokeObjectURL(objectUrl);
        }
      })
      .catch((err: unknown) => {
        console.error('Error loading candidat photo:', err);
        if (active) {
          setError('Impossible de charger votre photo enregistrée.');
        }
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [formData.pathPhoto]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleInputChange = (field: keyof CandidatInfo, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
    setSuccess(null);
  };

  // Attributs communs aux champs arabes. inputMode="none" : sur téléphone, seul notre clavier s'ouvre.
  const champArabe = (champ: ChampArabe) => ({
    dir: 'rtl',
    lang: 'ar',
    inputMode: 'none' as const,
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => setClavier({ champ, input: e.currentTarget }),
    onClick: (e: React.MouseEvent<HTMLInputElement>) => setClavier({ champ, input: e.currentTarget })
  });
  const fermerClavier = useCallback(() => setClavier(null), []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const extension = file.name.split('.').pop()?.toLowerCase();
      const allowedTypes = ['image/png', 'image/jpeg', 'image/bmp'];
      const allowedExtensions = ['png', 'jpg', 'jpeg', 'bmp'];
      if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(extension || '')) {
        setError('Veuillez sélectionner une image PNG, JPEG ou BMP.');
        event.target.value = '';
        return;
      }
      if (file.size > 1000000) {
        setError('La taille du fichier ne peut pas être supérieure à 1 Mo.');
        event.target.value = '';
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleCvSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.name.split('.').pop()?.toLowerCase() !== 'pdf') {
      setError('Le CV doit être un fichier PDF.');
      event.target.value = '';
      return;
    }
    if (file.size > 1000000) {
      setError('La taille du CV ne peut pas être supérieure à 1 Mo.');
      event.target.value = '';
      return;
    }

    setSelectedCv(file);
    setError(null);
    setSuccess(null);
  };

  const handleCvDownload = async () => {
    setIsDownloadingCv(true);
    setError(null);
    try {
      const file = await getCandidatFile('cv');
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'cv.pdf';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: unknown) {
      console.error('Error downloading candidat CV:', err);
      const apiError = err as ApiError;
      setError(apiError.friendlyMessage || 'Impossible de télécharger votre CV.');
    } finally {
      setIsDownloadingCv(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      // Prepare data for API
      const updateData: Partial<CandidatResponse> = {
        nom: formData.nom,
        prenom: formData.prenom,
        cne: formData.cne,
        cin: formData.cin,
        nomCandidatAr: formData.nomCandidatAr,
        prenomCandidatAr: formData.prenomCandidatAr,
        adresse: formData.adresse,
        sexe: formData.sexe,
        villeDeNaissance: formData.villeDeNaissance,
        villeDeNaissanceAr: formData.villeDeNaissanceAr,
        ville: formData.ville,
        dateDeNaissance: formData.dateDeNaissance,
        telCandidat: formData.telCandidat,
        pays: formData.pays,
        fonctionnaire: formData.fonctionnaire
      };

      await updateCandidatInfo(updateData);

      if (selectedFile) {
        const updatedCandidat = await uploadCandidatFile('photo', selectedFile);
        setFormData((previous) => ({ ...previous, pathPhoto: updatedCandidat.pathPhoto }));
        setSelectedFile(null);
        setPreviewUrl(null);
      }

      if (selectedCv) {
        const updatedCandidat = await uploadCandidatFile('cv', selectedCv);
        setFormData((previous) => ({ ...previous, pathCv: updatedCandidat.pathCv }));
        setSelectedCv(null);
      }

      setSuccess('Vos informations ont été mises à jour avec succès.');
      refreshMenu?.();

      // Update localStorage
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        localStorage.setItem('user', JSON.stringify({
          ...userData,
          nom: formData.nom,
          prenom: formData.prenom
        }));
      }
    } catch (err: unknown) {
      console.error('Error updating candidat info:', err);
      const apiError = err as ApiError;
      setError(apiError.friendlyMessage || "Une erreur s'est produite lors de la mise à jour. Revérifiez vos données ou réessayez plus tard.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="cd-loading" role="status"><Loader2 className="cd-spin" /> Chargement de vos informations...</div>;
  }

  const photo = previewUrl || savedPhotoUrl;

  return (
    <div className={clavier ? 'cd-page cd-page-clavier' : 'cd-page'}>
      <div>
        <h2 className="cd-title">Informations personnelles</h2>
        <p className="cd-lead">Ces données figurent dans votre dossier de candidature.</p>
      </div>

      <form onSubmit={handleSubmit} className="cd-page">
        {/* Photo et CV */}
        <section className="cd-hero">
          <div className="cd-portrait cd-portrait-grand cd-tilt">
            <div className="cd-portrait-cadre" />
            <div className="cd-portrait-photo cd-plan-1">
              {photo
                ? <img src={photo} alt="Votre photo de profil" className="cd-portrait-img" />
                : <>{formData.prenom.charAt(0)}{formData.nom.charAt(0)}</>}
            </div>
          </div>

          <div className="cd-hero-text">
            <div>
              <p className="cd-hero-name">{formData.prenom} {formData.nom}</p>
              {(formData.prenomCandidatAr || formData.nomCandidatAr) && (
                <p className="cd-hero-ar" lang="ar"><bdi>{formData.prenomCandidatAr} {formData.nomCandidatAr}</bdi></p>
              )}
            </div>

            <div className="cd-field">
              <div className="cd-actions">
                <input id="photo-upload" type="file" accept="image/png, image/jpeg, image/bmp" onChange={handleFileSelect} className="cd-file-hidden" />
                <label htmlFor="photo-upload" className="cd-file-btn"><Camera className="cd-icon" /> Choisir une photo</label>
              </div>
              <p className="cd-hint">
                {selectedFile ? `Nouvelle photo : ${selectedFile.name}. Enregistrez pour la garder.` : 'PNG, JPEG ou BMP, 1 Mo maximum.'}
              </p>
            </div>

            <div className="cd-field">
              <div className="cd-actions">
                <input id="cv-upload" type="file" accept="application/pdf,.pdf" onChange={handleCvSelect} className="cd-file-hidden" />
                <label htmlFor="cv-upload" className="cd-file-btn cd-file-btn-clair"><FileText className="cd-icon" /> Choisir un CV</label>
                {formData.pathCv && !selectedCv && (
                  <Button type="button" variant="ghost" onClick={handleCvDownload} disabled={isDownloadingCv}>
                    <Download className="cd-icon" /> {isDownloadingCv ? 'Téléchargement...' : 'Télécharger mon CV'}
                  </Button>
                )}
              </div>
              <p className="cd-hint">
                {selectedCv ? `Nouveau CV : ${selectedCv.name}. Enregistrez pour le garder.` : 'PDF, 1 Mo maximum.'}
              </p>
            </div>
          </div>
        </section>

        {/* Identity Information */}
        <section className="cd-card">
          <div>
            <h3 className="cd-card-title">Identité</h3>
            <p className="cd-card-desc">Vos informations d'identité officielles</p>
          </div>
          <div className="cd-card-body">
            <div className="cd-fields">
              <div className="cd-field">
                <Label htmlFor="nom" className="text-sm font-medium">
                  Nom <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="nom"
                  value={formData.nom}
                  onChange={(e) => handleInputChange('nom', e.target.value)}
                  placeholder="Votre nom"
                  required
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="prenom" className="text-sm font-medium">
                  Prénom <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="prenom"
                  value={formData.prenom}
                  onChange={(e) => handleInputChange('prenom', e.target.value)}
                  placeholder="Votre prénom"
                  required
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="cin" className="text-sm font-medium">
                  CIN <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="cin"
                  value={formData.cin}
                  onChange={(e) => handleInputChange('cin', e.target.value)}
                  placeholder="AB123456"
                  maxLength={12}
                  required
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="cne" className="text-sm font-medium">
                  CNE <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="cne"
                  value={formData.cne}
                  onChange={(e) => handleInputChange('cne', e.target.value)}
                  placeholder="R123456789"
                  maxLength={12}
                  required
                />
              </div>
            </div>

            <div className="cd-fields">
              <div className="cd-field">
                <Label htmlFor="nomAr" className="text-sm font-medium">
                  الاسم العائلي (Nom en arabe)
                </Label>
                <Input
                  id="nomAr"
                  value={formData.nomCandidatAr}
                  onChange={(e) => handleInputChange('nomCandidatAr', e.target.value)}
                  placeholder="الاسم العائلي"
                  {...champArabe('nomCandidatAr')}
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="prenomAr" className="text-sm font-medium">
                  الاسم الشخصي (Prénom en arabe)
                </Label>
                <Input
                  id="prenomAr"
                  value={formData.prenomCandidatAr}
                  onChange={(e) => handleInputChange('prenomCandidatAr', e.target.value)}
                  placeholder="الاسم الشخصي"
                  {...champArabe('prenomCandidatAr')}
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="dateNaissance" className="text-sm font-medium">
                  Date de naissance <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="dateNaissance"
                  type="date"
                  value={formData.dateDeNaissance}
                  onChange={(e) => handleInputChange('dateDeNaissance', e.target.value)}
                  required
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="sexe" className="text-sm font-medium">
                  Sexe <span aria-hidden="true">*</span>
                </Label>
                <Select value={formData.sexe} onValueChange={(value) => handleInputChange('sexe', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="m">Masculin</SelectItem>
                    <SelectItem value="f">Féminin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </section>

        {/* Address Information */}
        <section className="cd-card">
          <div>
            <h3 className="cd-card-title">Adresse et Contact</h3>
            <p className="cd-card-desc">Vos coordonnées de contact</p>
          </div>
          <div className="cd-card-body">
            <div className="cd-fields">
              <div className="cd-field">
                <Label htmlFor="villeNaissance" className="text-sm font-medium">
                  Lieu de naissance <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="villeNaissance"
                  value={formData.villeDeNaissance}
                  onChange={(e) => handleInputChange('villeDeNaissance', e.target.value)}
                  placeholder="Ville de naissance"
                  required
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="villeNaissanceAr" className="text-sm font-medium">
                  مكان الازدياد (Lieu en arabe)
                </Label>
                <Input
                  id="villeNaissanceAr"
                  value={formData.villeDeNaissanceAr}
                  onChange={(e) => handleInputChange('villeDeNaissanceAr', e.target.value)}
                  placeholder="مكان الازدياد"
                  {...champArabe('villeDeNaissanceAr')}
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="adresse" className="text-sm font-medium">
                  Adresse de résidence <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="adresse"
                  value={formData.adresse}
                  onChange={(e) => handleInputChange('adresse', e.target.value)}
                  placeholder="Votre adresse complète"
                  required
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="ville" className="text-sm font-medium">
                  Ville <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="ville"
                  value={formData.ville}
                  onChange={(e) => handleInputChange('ville', e.target.value)}
                  placeholder="Ville actuelle"
                  required
                />
              </div>
            </div>

            <div className="cd-fields">
              <div className="cd-field">
                <Label htmlFor="telephone" className="text-sm font-medium">
                  Téléphone <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="telephone"
                  type="tel"
                  value={formData.telCandidat}
                  onChange={(e) => handleInputChange('telCandidat', e.target.value)}
                  placeholder="0612345678"
                  required
                />
              </div>
              <div className="cd-field">
                <Label htmlFor="pays" className="text-sm font-medium">
                  Pays <span aria-hidden="true">*</span>
                </Label>
                <Select value={formData.pays} onValueChange={(value) => handleInputChange('pays', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un pays" />
                  </SelectTrigger>
                  <SelectContent>
                    {countries.map((c) => (
                      <SelectItem key={c.country} value={c.country}>
                        {c.country}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="cd-field">
                <Label htmlFor="fonctionnaire" className="text-sm font-medium">
                  Fonctionnaire <span aria-hidden="true">*</span>
                </Label>
                <Select value={formData.fonctionnaire} onValueChange={(value) => handleInputChange('fonctionnaire', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="oui">Oui</SelectItem>
                    <SelectItem value="non">Non</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </section>

        {/* Messages, à côté du bouton pour être visibles après l'enregistrement */}
        {error && <div className="cd-note cd-note-error" role="alert"><AlertCircle className="cd-note-icon" /><p>{error}</p></div>}
        {success && <div className="cd-note cd-note-ok" role="status"><CheckCircle className="cd-note-icon" /><p>{success}</p></div>}

        <div className="cd-actions cd-actions-end">
          <Button type="submit" size="lg" disabled={isSaving}>
            {isSaving ? <Loader2 className="cd-icon animate-spin" /> : <Save className="cd-icon" />}
            {isSaving ? 'Enregistrement...' : 'Enregistrer'}
          </Button>
        </div>
      </form>

      {clavier && (
        <ArabicKeyboard
          input={clavier.input}
          onChange={(value) => handleInputChange(clavier.champ, value)}
          onClose={fermerClavier}
        />
      )}
    </div>
  );
};

export default InfoPersonnellesPage;
