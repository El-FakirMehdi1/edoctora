import { CascadeFilters } from '@/components/CascadeFilters'
import { correspond, type AcademicSubject } from '@/components/perimetre'
import { usePagination } from '@/components/usePagination'
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BookOpen, Building2, CalendarDays, Check, FileText, Loader2, Lock, Plus, Search, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  getPublishedSubjects, 
  getCandidatPostulations, 
  createPostulation, 
  deletePostulation,
  getBaseConfig,
  getPeriodeMessage,
  getErrorMessage,
  ConfigResponse,
  SujetResponse,
  PostulationResponse
} from '@/api/candidatService';

interface Sujet {
  fiche?: AcademicSubject;
  description?: string;
  id: number;
  titre: string;
  professeur: {
    nom: string;
    prenom: string;
  };
  formationDoctorale: {
    titre: string;
    ced: {
      titre: string;
    };
  };
  laboratoire: string;
}

interface SelectedSujet extends Sujet {
  postulerId?: number;
}

const PostulerPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [sujets, setSujets] = useState<Sujet[]>([]);
  const [selectedSujets, setSelectedSujets] = useState<SelectedSujet[]>([]);
  const [searchLabo, setSearchLabo] = useState('');
  const [searchSujet, setSearchSujet] = useState('');
  const [searchFormation, setSearchFormation] = useState('');
  const [maxSujets, setMaxSujets] = useState(3);
  const [config, setConfig] = useState<ConfigResponse | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Fetch configuration for max subjects
        try {
          const config = await getBaseConfig();
          setConfig(config);
          setMaxSujets(config.max_sujet_postuler || 3);
        } catch {
          setError('Période indisponible. Les modifications sont suspendues.');
        }

        // Fetch published subjects
        const sujetsResponse = await getPublishedSubjects(100, 0);
        const publishedSujets = sujetsResponse.results || [];
        
        // Map API response to component format
        while (publishedSujets.length < sujetsResponse.count && publishedSujets.length > 0) {
          const suite=await getPublishedSubjects(100,publishedSujets.length)
          if(!suite.results?.length)break
          publishedSujets.push(...suite.results)
        }
        const mappedSujets: Sujet[] = publishedSujets.map((s: SujetResponse) => ({
          fiche: {
            // Conserver les identifiants même lorsque deux intitulés sont identiques.
            id:s.id, titre:s.titre || s.intitule || '', cedId:s.cedId, ced:s.cedTitre || s.formationDoctorale?.ced?.titre || '',
            laboId:s.laboId, laboratoire:s.laboratoireTitre || s.laboratoire || '', profId:s.professeur?.id,
            professeur:[s.professeurPrenom || s.professeur?.prenom,s.professeurNom || s.professeur?.nom].join(' '),
            formationId:s.formationDoctorale?.id, formation:s.formationDoctoraleTitre || s.formationDoctorale?.titre || ''
          },
          id: s.id,
          description: s.description,
          titre: s.titre || s.intitule || '',
          professeur: {
            nom: s.professeurNom || s.professeur?.nom || '',
            prenom: s.professeurPrenom || s.professeur?.prenom || ''
          },
          formationDoctorale: {
            titre: s.formationDoctoraleTitre || s.formationDoctorale?.titre || '',
            ced: {
              titre: s.cedTitre || s.formationDoctorale?.ced?.titre || ''
            }
          },
          laboratoire: s.laboratoireTitre || s.laboratoire || ''
        }));
        setSujets(mappedSujets);

        // Fetch candidate's existing postulations
        try {
          const postulationsResponse = await getCandidatPostulations();
          const postulations = postulationsResponse.results || [];
          
          // Map postulations to selected sujets
          const selectedFromApi: SelectedSujet[] = postulations.map((p: PostulationResponse) => ({
            id: p.sujet?.id || p.sujetId || 0,
            postulerId: p.id,
            titre: p.sujet?.titre || p.sujetTitre || '',
            professeur: {
              nom: p.sujet?.professeur?.nom || p.professeurNom || '',
              prenom: p.sujet?.professeur?.prenom || p.professeurPrenom || ''
            },
            formationDoctorale: {
              titre: p.sujet?.formationDoctorale?.titre || '',
              ced: { titre: p.sujet?.formationDoctorale?.ced?.titre || '' }
            },
            laboratoire: p.sujet?.laboratoire || ''
          }));
          setSelectedSujets(selectedFromApi);
        } catch {
          setConfig(null);
          setError('Impossible de vérifier vos candidatures. Actualisez la page.');
        }

      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Impossible de charger les sujets disponibles.'));
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSelectSujet = async (sujet: Sujet, checked: boolean) => {
    setError(null);
    setIsSending(true);
    if (checked) {
      if (selectedSujets.length < maxSujets) {
        try {
          // Create postulation via API
          const response = await createPostulation(sujet.id);
          setSelectedSujets(prev => [...prev, { ...sujet, postulerId: response.id }]);
        } catch (err: unknown) {
          setError(getErrorMessage(err, 'Impossible de postuler à ce sujet.'));
        }
      }
    } else {
      const selected = selectedSujets.find(s => s.id === sujet.id);
      if (selected?.postulerId) {
        try {
          await deletePostulation(selected.postulerId);
          setSelectedSujets(prev => prev.filter(s => s.id !== sujet.id));
        } catch (err: unknown) {
          setError(getErrorMessage(err, 'Impossible de supprimer cette candidature.'));
        }
      } else {
        setSelectedSujets(prev => prev.filter(s => s.id !== sujet.id));
      }
    }
    setIsSending(false);
  };

  const [path,change] = useState({});
  const filteredSujets = sujets.filter(s => {
    const matchLabo = s.laboratoire.toLowerCase().includes(searchLabo.toLowerCase());
    const matchSujet = s.titre.toLowerCase().includes(searchSujet.toLowerCase());
    const matchFormation = s.formationDoctorale.titre.toLowerCase().includes(searchFormation.toLowerCase());
    return correspond({sujet:s.fiche},path) && matchLabo && matchSujet && matchFormation;
  });

  const {pageRows,pagination,reset}=usePagination(filteredSujets,12);
  const isOpen = config?.candidature_ouverte === true;
  const isParcoursComplet = config?.parcours_complet === true;
  const isMaxReached = selectedSujets.length >= maxSujets;

  const isSelected = (id: number) => selectedSujets.some(s => s.id === id);

  // Texte du bouton d'un sujet non choisi, avec la raison quand c'est bloqué
  const labelChoisir = !isOpen ? 'Candidatures fermées'
    : !isParcoursComplet ? 'Parcours incomplet'
    : isMaxReached ? `${maxSujets} sujets déjà choisis`
    : 'Choisir ce sujet';

  // L'API n'envoie pas toujours le laboratoire : sans lui, ce filtre ne trouverait rien
  const hasLabos = sujets.some(s => s.laboratoire);

  if (isLoading) {
    return <div className="cd-loading" role="status"><Loader2 className="cd-spin" /> Chargement des sujets disponibles...</div>;
  }

  return (
    <div className="cd-page">
      <div>
        <h2 className="cd-title">Postuler</h2>
        <p className="cd-lead">Choisissez jusqu'à {maxSujets} sujets de thèse. Vous pouvez les remplacer jusqu'à la fermeture.</p>
        {/* à remettre quand l'envoi existe :
        <p className="cd-lead">Importez votre projet de thèse pour chaque sujet choisi.</p>
        */}
      </div>

      {/* Période de candidature et choix actuels */}
      <section className="cd-tray" aria-label="Période et sujets choisis">
        <div className="cd-tray-period">
          {isOpen ? <CalendarDays className="cd-note-icon" /> : <Lock className="cd-note-icon" />}
          <p>{getPeriodeMessage(config)}{config && !isOpen && ' Vous ne pouvez ni ajouter ni retirer de sujet.'}</p>
        </div>
        <div className="cd-tray-slots">
          {Array.from({ length: Math.max(maxSujets, selectedSujets.length) }).map((_, index) => {
            const sujet = selectedSujets[index];
            return sujet ? (
              <div key={index} className="cd-tray-slot cd-tray-slot-full"><Check className="cd-icon" /><span className="cd-tray-text">{sujet.titre}</span></div>
            ) : (
              <div key={index} className="cd-tray-slot">Choix {index + 1} libre</div>
            );
          })}
        </div>
        {selectedSujets.length > 0 && (
          <p><Link to="/candidat-dashboard/sujets-choisis" className="cd-link">{isOpen ? 'Voir et confirmer mes choix' : 'Voir mes choix'}</Link></p>
        )}
      </section>

      {config && !isParcoursComplet && (
        <div className="cd-note cd-note-warn">
          <AlertCircle className="cd-note-icon" />
          <p>
            Votre parcours est incomplet : joignez le diplôme et le relevé de notes de chaque étape pour pouvoir postuler.{' '}
            <Link to="/candidat-dashboard/parcours" className="cd-link">Compléter mon parcours</Link>
          </p>
        </div>
      )}

      {isOpen && isParcoursComplet && isMaxReached && (
        <div className="cd-note">
          <AlertCircle className="cd-note-icon" />
          <p>Vous avez choisi {maxSujets} sujets, le maximum. Retirez un sujet pour le remplacer.</p>
        </div>
      )}

      {error && <div className="cd-note cd-note-error" role="alert"><AlertCircle className="cd-note-icon" /><p>{error}</p></div>}

      <div className="topic-tools">
      <div className="topic-keyword">
        <div className="cd-search">
          <Search className="cd-search-icon" />
          <Input aria-label="Rechercher un sujet" placeholder="Rechercher un sujet" value={searchSujet} onChange={(e) => setSearchSujet(e.target.value)} className="pl-10 bg-white" />
        </div></div><details className="topic-more"><summary>{hasLabos?'Formation et laboratoire':'Formation'}{(searchFormation||searchLabo)&&' · Filtre actif'}</summary>
        <div className="cd-search">
          <Search className="cd-search-icon" />
          <Input aria-label="Rechercher une formation" placeholder="Rechercher une formation" value={searchFormation} onChange={(e) => setSearchFormation(e.target.value)} className="pl-10 bg-white" />
        </div>
        {hasLabos && (
          <div className="cd-search">
            <Search className="cd-search-icon" />
            <Input aria-label="Rechercher un laboratoire" placeholder="Rechercher un laboratoire" value={searchLabo} onChange={(e) => setSearchLabo(e.target.value)} className="pl-10 bg-white" />
          </div>
        )}
      </details>

      <CascadeFilters rows={sujets.map(s=>({sujet:s.fiche}))} value={path} change={v=>{change(v);reset()}}/>
      </div><h3 className="cd-card-title">Sujets disponibles ({filteredSujets.length})</h3>
      {filteredSujets.length === 0 ? (
        <div className="cd-card cd-empty">
          <FileText className="cd-empty-icon" />
          <p>Aucun sujet trouvé. Modifiez votre recherche.</p>
        </div>
      ) : (
        <div className="cd-grid">
          {pageRows.map((sujet) => {
            const selected = isSelected(sujet.id);
            // Retirer un sujet : période ouverte. Ajouter un sujet : il faut aussi un parcours complet et moins de 3 sujets.
            const disabled = !isOpen || isSending || (!selected && (!isParcoursComplet || isMaxReached));

            return (
              <article key={sujet.id} className={selected ? 'cd-sujet cd-sujet-choisi cd-tilt' : 'cd-sujet cd-tilt'}>
                {selected && <span className="cd-tag cd-tag-ok cd-plan-2"><Check className="cd-tag-icon" /> Choisi</span>}
                <h4 className="cd-sujet-title cd-plan-1">{sujet.titre}</h4>
                {sujet.description && <details><summary className="cd-link cursor-pointer">Descriptif</summary>{sujet.description}</details>}
                <p className="cd-meta"><User className="cd-icon" /> {sujet.professeur.prenom} {sujet.professeur.nom}</p>
                {sujet.formationDoctorale.titre && <p className="cd-meta"><BookOpen className="cd-icon" /> {sujet.formationDoctorale.titre}</p>}
                {sujet.laboratoire && <p className="cd-meta"><Building2 className="cd-icon" /> {sujet.laboratoire}</p>}
                {sujet.formationDoctorale.ced.titre && <span className="cd-tag">{sujet.formationDoctorale.ced.titre}</span>}
                <div className="cd-sujet-foot cd-plan-1">
                  <Button variant={selected ? 'outline' : 'default'} disabled={disabled} onClick={() => handleSelectSujet(sujet, !selected)}>
                    {selected ? <X className="cd-icon" /> : isOpen && isParcoursComplet && !isMaxReached ? <Plus className="cd-icon" /> : <Lock className="cd-icon" />}
                    {selected ? 'Retirer ce sujet' : labelChoisir}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {pagination}
    </div>
  );
};

export default PostulerPage;
