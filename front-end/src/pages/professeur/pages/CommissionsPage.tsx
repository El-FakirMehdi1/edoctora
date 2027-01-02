import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { usePagination } from "./usePagination";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MapPin,
  Send,
  ClipboardCheck,
  Users,
  Plus,
  Minus,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePerimetre } from "@/components/usePerimetre";
import service from "@/api/professeurService";
import { erreur } from "@/components/Publication";
import type { Commission } from "@/models/Commission";
import { Dossier, PV, SearchBox, Workspace } from "./Jury";
import { matches, nom } from "./juryUtils";
import Examiner from "./Examiner";

type Mode = "Commission" | "Convoquer" | "Examiner";
const owned = (c: Commission) =>
  c.sujets.filter((s) => c.sujetsResponsable?.includes(s.id));
const date = (c: Commission) =>
  c.dateCommission?.split("-").reverse().join("/") || "Date à préciser";
const time = (c: Commission) => c.heure?.slice(0, 5) || "Heure à préciser";
const jury = (c: Commission) => c.participants.map(nom).join(", ");
export default function CommissionsPage() {
  const query = useQuery({
    queryKey: ["jury-commissions"],
    queryFn: service.getCommissions,
    gcTime: 0,
  });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [active, open] = useState<{ commission: Commission; mode: Mode }>();
  const scope = usePerimetre("professeur", query.data?.results.flatMap(c => c.sujets) ?? []);
  const rows = (query.data?.results || []).filter(
    (c) =>
      (!status || status === (c.valider ? "ok" : "pending")) &&
      (scope.tous || c.sujets.some((s) => scope.sujet(s.id))) &&
      matches(
        [c.id, c.lieu, date(c), time(c), jury(c), ...c.sujets.map((s) => s.titre)].join(
          " ",
        ),
        search,
      ),
  );
  const pagination = usePagination(rows, [search, status, scope.choix]);
  return (
    <main className="jury">
      <div className="jury-line justify-between">
        <h2>Mes commissions</h2>
        <span>
          {rows.length} commission{rows.length > 1 ? "s" : ""}
        </span>
      </div>
      <div className="jury-line my-4">
        <SearchBox
          label="Référence, lieu, membre ou sujet"
          value={search}
          change={setSearch}
        />
        <select
          aria-label="Validation"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Tous les statuts</option>
          <option value="ok">Validées</option>
          <option value="pending">Non validées</option>
        </select>
        {scope.filtres}
      </div>
      {query.isPending ? (
        "Chargement…"
      ) : query.isError ? (
        <p role="alert">
          Commissions indisponibles.{" "}
          <button onClick={() => query.refetch()}>Réessayer</button>
        </p>
      ) : !rows.length ? (
        <p className="jury-empty">Aucune commission pour cette sélection.</p>
      ) : (
        <div className="jury-list">
          {pagination.controls}
          {pagination.items.map((c) => {
            const authorized = c.valider && owned(c).length > 0;
            return (
              <article className="jury-session" key={c.id}>
                <div className="jury-calendar">
                  <strong>{date(c)}</strong>
                  <span>{time(c)}</span>
                </div>
                <div className="min-w-0">
                  <div className="jury-line">
                    <button
                      className="jury-link"
                      onClick={() =>
                        open({ commission: c, mode: "Commission" })
                      }
                    >
                      Commission #{c.id}
                      <ChevronRight size={16} />
                    </button>
                    <span className={c.valider ? "jury-tag ok" : "jury-tag"}>
                      {c.valider
                        ? "Validée"
                        : c.statut === "REFUSEE"
                          ? "Refusée"
                          : "Non validée"}
                    </span>
                  </div>
                  <p className="jury-line">
                    <MapPin size={15} />
                    {c.lieu || "Lieu à préciser"}
                    <Users size={15} />
                    {c.participants.length} membre
                    {c.participants.length > 1 ? "s" : ""}{" "}
                    {c.candidatsResponsable != null &&
                      " · " +
                        c.candidatsResponsable +
                        (c.candidatsResponsable > 1
                          ? " candidats"
                          : " candidat") +
                        " sous ma responsabilité"}
                  </p>
                  <details>
                    <summary>
                      {c.sujets.length} sujet{c.sujets.length > 1 ? "s" : ""} ·
                      Jury
                    </summary>
                    <p>{jury(c)}</p>
                    {c.sujets.map((s) => (
                      <p key={s.id}>• {s.titre}</p>
                    ))}
                  </details>
                </div>
                <div className="jury-line">
                  <Button
                    variant="outline"
                    title={!c.valider ? "Commission non validée" : !authorized ? "Aucun sujet sous votre responsabilité" : c.convocationOuverte===false ? "Convocations fermées pour cette séance" : undefined}
                    disabled={!authorized || c.convocationOuverte === false}
                    onClick={() => open({ commission: c, mode: "Convoquer" })}
                  >
                    <Send size={16} />
                    Convoquer
                  </Button>
                  <Button
                    disabled={!authorized}
                    onClick={() => open({ commission: c, mode: "Examiner" })}
                  >
                    <ClipboardCheck size={16} />
                    Examiner
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {active && <Session {...active} close={() => open(undefined)} />}
    </main>
  );
}
function Session({
  commission: c,
  mode,
  close,
}: {
  commission: Commission;
  mode: Mode;
  close: () => void;
}) {
  const subjects = owned(c);
  const [id, setId] = useState(subjects.length === 1 ? subjects[0].id : 0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const change = () =>
    !busy &&
    (!dirty ||
      window.confirm("Abandonner les modifications non enregistrées ?"));
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const title = subjects.find((s) => s.id === id)?.titre;
  return (
    <Workspace
      title={mode + " · Commission #" + c.id}
      subtitle={[date(c), time(c), c.lieu].join(" · ")}
      close={() => {
        if (change()) close();
      }}
    >
      {mode === "Commission" ? (
        <>
          <h3>Membres du jury</h3>
          <p>{jury(c) || "Aucun membre renseigné"}</p>
          <h4>Sujets de la commission</h4>
          {!c.sujets.length && "Aucun sujet associé."}
          {c.sujets.map((s) => (
            <div className="jury-line jury-item" key={s.id}>
              <strong className="flex-1">{s.titre}</strong>
              {subjects.includes(s) && <PV commission={c.id} sujet={s.id} />}
            </div>
          ))}
          {c.convocationOuverte === false && (
            <p>Convocations fermées pour cette séance.</p>
          )}
        </>
      ) : (
        <>
          <label className="block">
            Sujet de recherche
            <select
              className="w-full my-2"
              disabled={busy}
              value={id}
              onChange={(e) => {
                if (change()) {
                  setDirty(false);
                  setId(Number(e.target.value));
                }
              }}
            >
              <option value={0}>Choisir un sujet</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  Sujet #{s.id} · {s.titre.slice(0, 48)}
                  {s.titre.length > 48 ? "…" : ""}
                </option>
              ))}
            </select>
          </label>
          {dirty && mode==="Examiner"&&<p role="status" className="jury-notice">Modifications non enregistrées</p>}
          {title && (
            <>
              <p className="font-medium mb-4">{title}</p>
              {mode === "Convoquer" ? (
                <Invite
                  key={id}
                  c={c}
                  id={id}
                  title={title}
                  busy={busy}
                  lock={setBusy}
                  dirty={setDirty}
                />
              ) : (
                <Examiner
                  key={id}
                  c={c}
                  id={id}
                  busy={busy}
                  lock={setBusy}
                  dirty={setDirty}
                  change={change}
                />
              )}
            </>
          )}
        </>
      )}
    </Workspace>
  );
}
export type Job = {
  c: Commission;
  id: number;
  busy: boolean;
  lock: (v: boolean) => void;
  dirty: (v: boolean) => void;
};
function Invite({ c, id, title, busy, lock, dirty }: Job & { title: string }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["invite", c.id, id],
    gcTime: 0,
    queryFn: () => service.getCandidatsBySujetAndCommission(c.id, id),
  });
  const [selection, set] = useState<number[]>([]);
  const [selectedQuery, findSelected] = useState("");
  const [pane, showPane] = useState(0);
  const [search, filter] = useState("");
  const reduced = useReducedMotion();
  const [profile, showProfile] = useState("");
  const [review, confirm] = useState(false);
  const [message, report] = useState("");
  const rows = query.data?.results || [];
  const chosen = rows.filter(
    (r) => !r.convoque && selection.includes(r.postulerId),
  );
  const available = rows.filter(
    (r) =>
      !r.convoque &&
      !selection.includes(r.postulerId) &&
      matches(nom(r.candidat) + " " + r.candidat.cne, search),
  );
  const matching = chosen.filter(r=>matches(nom(r.candidat)+" "+r.candidat.cne,selectedQuery));
  const invited = rows.filter((r) => r.convoque);
  function update(ids: number[]) {
    set(ids);
    dirty(ids.length > 0);
    report("");
  }
  async function send() {
    if (busy || !chosen.length) return;
    lock(true);
    try {
      const result = await service.sendConvocations(
        c.id,
        id,
        chosen.map((r) => r.postulerId),
      );
      update([]);
      findSelected("");
      showPane(0);
      confirm(false);
      report(
        result.results.length +
          " notification(s) interne(s) créée(s). Aucun courriel envoyé par ce service.",
      );
      await Promise.all([
        query.refetch(),
        client.invalidateQueries({ queryKey: ["jury-commissions"] }),
        client.invalidateQueries({ queryKey: ["bilan", "professeur"] }),
      ]);
    } catch (e) {
      report(erreur(e));
      confirm(false);
    } finally {
      lock(false);
    }
  }
  if (query.isPending) return <p>Chargement des candidatures…</p>;
  if (query.isError)
    return (
      <p role="alert">
        Liste indisponible.{" "}
        <button onClick={() => query.refetch()}>Actualiser</button>
      </p>
    );
  if (profile) return (
    <>
      <Button variant="outline" className="mb-3" autoFocus onClick={() => showProfile("")}>
        Retour à la sélection
      </Button>
      <Dossier cne={profile} />
    </>
  );
  return (
    <>
      {message && (
        <p className="jury-notice" role="status">
          {message}
        </p>
      )}
      {review ? (
        <div className="jury-panel">
          <h3>Confirmer la convocation de {chosen.length} candidat(s)</h3>
          <p>{title}</p>
          <ul className="jury-review">{chosen.map(r=><li key={r.postulerId}>{nom(r.candidat)} · {r.candidat.cne}</li>)}</ul>
          <p>
            Commission #{c.id} · {date(c)} à {time(c)} · {c.lieu}
          </p>
          <p>
            Une notification interne sera créée pour chaque candidat. Aucun
            envoi par courriel.
          </p>
          <div className="jury-line mt-5">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => confirm(false)}
            >
              Modifier
            </Button>
            <Button disabled={busy || !chosen.length} onClick={send}>
              Confirmer la convocation
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="sr-only" role="status">{chosen.length} candidat(s) à convoquer</p>
          <LayoutGroup id={String(id)}>
          <div className="jury-tabs" role="group" aria-label="Listes des candidats">
            <button aria-pressed={pane===0} onClick={()=>showPane(0)}>Disponibles · {available.length}</button>
            <button aria-pressed={pane===1} onClick={()=>showPane(1)}>Sélection · {chosen.length}</button>
          </div>
          <div className="jury-split jury-transfer">
            {[available, matching].map((list, i) => (
              <section className="jury-panel" key={i} data-visible={pane===i}><div className="stage-label">{i?"02 · À convoquer":"01 · Vivier"}</div>
                <h3>
                  {i ? "Candidats à convoquer" : "Candidats disponibles"} ·{" "}
                  {i ? chosen.length : list.length}
                </h3>
                {i ? <SearchBox value={selectedQuery} change={findSelected} label="Rechercher dans la sélection" /> : <SearchBox value={search} change={filter} />}
                <button
                  className="jury-link"
                  disabled={!list.length}
                  onClick={() =>
                    update(
                      i
                        ? selection.filter(x=>!matching.some(r=>r.postulerId===x))
                        : [...selection, ...available.map((r) => r.postulerId)],
                    )
                  }
                >
                  {i
                    ? selectedQuery ? "Retirer les résultats ("+matching.length+")" : "Vider la sélection"
                    : "Tout sélectionner (" + available.length + " affichés)"}
                </button>
                <motion.div layoutScroll className="jury-scroll">
                  {!list.length && (
                    <p className="jury-empty">
                      {i ? chosen.length ? "Aucun résultat dans la sélection" : "Sélection vide" : "Aucune candidature disponible"}
                    </p>
                  )}
                  {list.map(({ postulerId, candidat: p }) => (
                    <motion.div className="jury-item jury-line" key={postulerId}
                      layoutId={reduced ? undefined : String(postulerId)}
                      transition={{ duration: reduced ? 0 : 0.22 }}>
                    <button className="jury-line flex-1 min-w-0 text-left"
                      aria-label={(i ? "Retirer " : "Ajouter ") + nom(p)}
                      disabled={busy}
                      onClick={() =>
                        update(
                          i
                            ? selection.filter((x) => x !== postulerId)
                            : [...selection, postulerId],
                        )
                      }
                    >
                      <span aria-hidden="true" className="initial">{nom(p).slice(0,1)}</span><span className="flex-1">
                        <strong>{nom(p)}</strong>
                        <small>
                          {[p.cne, p.academie, p.ville]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </span>
                      {i ? (
                        <Minus aria-label="Retirer" />
                      ) : (
                        <Plus aria-label="Ajouter" />
                      )}
                    </button>
                    <button className="jury-link" disabled={busy || !p.cne}
                      aria-label={"Profil de " + nom(p)} onClick={() => showProfile(p.cne)}>Profil</button>
                    </motion.div>
                  ))}
                </motion.div>
              </section>
            ))}
          </div>
          </LayoutGroup>
          <div className="jury-line jury-send mt-4 justify-between">
            <details>
              <summary>Déjà convoqués ({invited.length})</summary>
              {invited.map((r) => (
                <p key={r.postulerId}>
                  <button className="jury-link" disabled={!r.candidat.cne || busy}
                    onClick={() => showProfile(r.candidat.cne)}>
                    {nom(r.candidat)} · {r.candidat.cne} · Profil
                  </button>
                </p>
              ))}
            </details>
            <Button
              disabled={!chosen.length || busy}
              onClick={() => confirm(true)}
            >
              Convoquer les candidats ({chosen.length})
            </Button>
          </div>
        </>
      )}
    </>
  );
}
