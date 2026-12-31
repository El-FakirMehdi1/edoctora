import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, Bell, CheckCircle2, ChevronDown, MailPlus,
  MousePointerClick, Send, UserRound, Users,
} from 'lucide-react';
import { ProfesseurService, type PostulerCandidateResponse as Application } from '@/api/professeurService';
import type { Commission } from '@/models/Commission';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import CandidateProfile from './CandidateProfile';

function fullName({ candidat: c }: Application) {
  return [c.prenom, c.nom].filter(Boolean).join(' ')
    || [c.prenomCandidatAr, c.nomCandidatAr].filter(Boolean).join(' ') || c.cne;
}

type Props = { commission: Commission; onClose: () => void };

export default function ConvocationDialog({ commission, onClose }: Props) {
  const [subject, setSubject] = useState('');
  const [selected, setSelected] = useState<number[]>([]);
  const [profile, setProfile] = useState<Application | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<number | null>(null);
  const group = useId();
  const reduced = useReducedMotion();
  const subjects = commission.sujets.filter(s => commission.sujetsResponsable?.includes(s.id));
  const query = useQuery({
    queryKey: ['professeur', 'convocations', commission.id, subject],
    enabled: !!subject,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const [applications, exams] = await Promise.all([
        ProfesseurService.getCandidatsBySujetAndCommission(commission.id, Number(subject)),
        ProfesseurService.getExaminersByCommissionAndSujet(commission.id, Number(subject)),
      ]);
      const invited = new Set(exams.map(e => e.candidat?.id));
      return applications.results.map(row => ({ ...row, invited: invited.has(row.candidat.id) }));
    },
  });

  const rows = query.data ?? [];
  const pending = rows.filter(r => !r.invited && selected.includes(r.postulerId));
  const remaining = rows.filter(r => !pending.includes(r));
  const locked = (row: Application) => rows.some(r => r.postulerId === row.postulerId && r.invited);
  const isSelected = (row: Application) => selected.includes(row.postulerId);

  function move(row: Application) {
    if (sending || locked(row)) return;
    setError('');
    setSelected(ids => ids.includes(row.postulerId)
      ? ids.filter(id => id !== row.postulerId)
      : [...ids, row.postulerId]);
  }

  async function send() {
    if (sending || !pending.length) return;
    setSending(true);
    setError('');
    try {
      const response = await ProfesseurService.sendConvocations(
        commission.id, Number(subject), pending.map(row => row.postulerId)
      );
      setSent(response.results.length);
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      setError(status === 409
        ? 'Envoi impossible. Vérifiez la période des convocations, la date de la commission et la transmission des résultats.'
        : 'Envoi impossible. Vérifiez votre connexion puis réessayez.');
    } finally {
      setSending(false);
    }
  }

  function column(right: boolean) {
    const items = right ? pending : remaining;
    const Icon = right ? Bell : Users;
    const label = right ? 'À notifier' : 'Candidats postulants';
    return (
      <section aria-label={label} className={'min-w-0 rounded-2xl border p-3 ' + (right
        ? 'border-blue-200 bg-blue-50/70' : 'border-slate-200 bg-slate-50')}>
        <div className="mb-3 flex items-center gap-2 px-1 pt-1">
          <Icon className="h-4 w-4 text-primary" />
          <h3 className="font-sans text-sm font-semibold text-slate-900">{label}</h3>
          <span className={'ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ' +
            (right ? 'bg-primary text-white' : 'bg-slate-200 text-slate-700')}>{items.length}</span>
        </div>
        {!items.length && (
          <div className={'flex min-h-36 flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center sm:min-h-52 ' +
            (right ? 'border-blue-200' : 'border-slate-200')}>
            <span className="rounded-full bg-white p-3 text-primary shadow-sm">
              {right ? <MailPlus size={22} /> : <CheckCircle2 size={22} />}
            </span>
            <p className="text-sm font-medium">{right ? 'Aucun candidat sélectionné' : 'Tous les candidats sont sélectionnés'}</p>
            {right && <p className="text-xs text-slate-500">Les candidats à convoquer apparaîtront ici.</p>}
          </div>
        )}
        <motion.ul layoutScroll className="space-y-2">
          {items.map(row => {
            const name = fullName(row);
            const Direction = right ? ArrowLeft : ArrowRight;
            const action = (right ? 'Retirer ' : 'Ajouter ') + name;
            return (
              <motion.li key={row.postulerId} layoutId={reduced ? undefined : String(row.postulerId)}
                transition={{ type: 'spring', stiffness: 430, damping: 36 }}
                onDoubleClick={() => move(row)}
                className={'flex select-none items-center gap-2 rounded-xl border bg-white px-2.5 py-3 shadow-sm transition-colors ' +
                  (row.invited ? 'border-slate-200' : 'cursor-pointer border-slate-200 hover:border-blue-300')}>
                <span aria-hidden="true" className={'hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold uppercase min-[380px]:flex sm:hidden md:flex ' +
                  (right ? 'bg-primary text-white' : 'bg-blue-50 text-primary')}>
                  {name.split(/\s+/).map(part => part[0]).slice(0, 2).join('')}
                </span>
                <div className="min-w-0 flex-1">
                  <p dir="auto" className="break-words text-sm font-semibold leading-5 text-slate-900">{name}</p>
                  <p className="break-all text-xs text-slate-500">{row.candidat.cne}</p>
                  {row.invited && <p className="mt-1 text-xs font-medium text-emerald-700">Déjà convoqué</p>}
                </div>
                <Button size="sm" variant="ghost" disabled={sending} aria-label={'Profil de ' + name}
                  className="gap-1 px-2 text-primary hover:bg-blue-50 hover:text-primary"
                  onDoubleClick={e => e.stopPropagation()} onClick={() => setProfile(row)}>
                  <UserRound /> Profil
                </Button>
                {!row.invited && (
                  <Button size="icon" variant="ghost" disabled={sending} title={action} aria-label={action}
                    onDoubleClick={e => e.stopPropagation()} onClick={() => move(row)}
                    className="h-9 w-9 shrink-0 bg-blue-50 text-primary hover:bg-primary hover:text-white">
                    <Direction />
                  </Button>
                )}
              </motion.li>
            );
          })}
        </motion.ul>
      </section>
    );
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !sending) onClose(); }}>
      <DialogContent
        onEscapeKeyDown={e => { if (profile) { e.preventDefault(); setProfile(null); } }}
        onPointerDownOutside={e => { if (selected.length || profile) e.preventDefault(); }}
        className="flex max-h-[92dvh] w-[96vw] max-w-5xl flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 sm:rounded-2xl">
        <DialogHeader className="shrink-0 border-b px-4 py-4 pr-10 text-left sm:px-6 sm:py-5">
          <DialogTitle className="flex items-center gap-3 text-xl sm:text-2xl">
            <span className="rounded-xl bg-blue-50 p-2.5 text-primary"><UserRound size={20} /></span>
            {profile ? fullName(profile) : 'Sélection des candidats'}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600 sm:pl-[52px] sm:text-sm">
            {profile ? 'Dossier de candidature · ' + profile.candidat.cne :
              'Commission n° ' + commission.id + ' · ' + commission.dateCommission.split('-').reverse().join('/') +
              ' à ' + commission.heure.slice(0, 5) + ' · ' + commission.lieu}
          </DialogDescription>
        </DialogHeader>

        {sent !== null ? (
          <div role="status" className="space-y-4 p-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <p className="font-semibold">{sent === 0 ? 'Ces candidats ont déjà été convoqués.' :
              sent === 1 ? 'Une convocation envoyée.' : sent + ' convocations envoyées.'}</p>
            <Button onClick={onClose}>Fermer</Button>
          </div>
        ) : profile ? (
          <>
            <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
              <CandidateProfile cne={profile.candidat.cne} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t p-4 sm:px-6">
              <Button variant="ghost" onClick={() => setProfile(null)}><ArrowLeft /> Retour</Button>
              {locked(profile) ? <span className="text-sm text-emerald-700">Déjà convoqué</span> :
                <Button className="px-3" onClick={() => { move(profile); setProfile(null); }}>
                  {isSelected(profile) ? 'Retirer de la sélection' : 'Sélectionner'} <ArrowRight />
                </Button>}
            </div>
          </>
        ) : (
          <>
            <motion.div layoutScroll className="min-h-0 overflow-y-auto p-4 sm:px-6 sm:py-5">
              <label className="mb-2 block text-sm font-semibold" htmlFor="convocation-sujet">Sélectionner un sujet</label>
              <div className="relative">
                <select id="convocation-sujet" disabled={sending} value={subject}
                  className="h-11 w-full appearance-none truncate rounded-xl border border-slate-300 bg-white pl-3 pr-10 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary"
                  onChange={e => { setSubject(e.target.value); setSelected([]); setError(''); }}>
                  <option value="">Choisir un sujet…</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.titre}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-3 h-5 w-5 text-slate-500" />
              </div>
              {subject && (query.isPending ? <p className="py-8 text-center" role="status">Chargement des candidatures…</p>
                : query.isError ? (
                  <div className="space-y-2 py-6 text-center" role="alert">
                    <p>Impossible de charger les candidatures.</p>
                    <Button variant="outline" onClick={() => query.refetch()}>Réessayer</Button>
                  </div>
                ) : !rows.length ? <p className="py-8 text-center text-sm text-muted-foreground">Aucune candidature confirmée pour ce sujet.</p> : (
                  <LayoutGroup id={group}>
                    <p className="my-4 flex items-center gap-2 text-xs text-slate-600 sm:text-sm">
                      <MousePointerClick className="h-4 w-4 shrink-0 text-primary" />
                      Double-cliquez sur un candidat ou utilisez la flèche pour le déplacer.
                    </p>
                    <div className="grid items-stretch gap-4 sm:grid-cols-2">
                      {column(false)}
                      {column(true)}
                    </div>
                  </LayoutGroup>
                ))}
            </motion.div>
            {error && <p role="alert" className="px-5 pb-3 text-sm text-red-700">{error}</p>}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t bg-slate-50/70 px-4 py-3 sm:px-6 sm:py-4">
              <p aria-live="polite" className="text-sm font-medium text-slate-600">
                {pending.length === 0 ? 'Aucune sélection' : pending.length === 1 ? '1 candidat sélectionné' : pending.length + ' candidats sélectionnés'}
              </p>
              <Button className="w-full sm:w-auto" onClick={send} disabled={!pending.length || sending || query.isError}>
                <Send /> {sending ? 'Envoi en cours…' : pending.length === 1 ? 'Envoyer la convocation' : 'Envoyer les convocations'}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
