import { usePagination } from "./usePagination";
import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBilan, Stats } from "@/components/Bilan";
import { erreur, type Ligne } from "@/components/Publication";
import { CascadeFilters } from "@/components/CascadeFilters";
import { correspond } from "@/components/perimetre";
import api from "@/api/api";
import { Dossier, PV, SearchBox, Workspace } from "./Jury";
import { decisionLabel, decisions, matches } from "./juryUtils";

type Result = Ligne & { cne?: string };
function state(r: Result) {
  if (r.publie) return "Publiée par le Pôle";
  if (r.etat === "Validé labo") return "Validée par le laboratoire";
  if (r.etat === "Transmis") return "Transmise au laboratoire";
  if (
    r.etat === "En saisie" ||
    r.dossier != null ||
    r.entretien != null ||
    r.decision
  )
    return "Évaluation enregistrée";
  return "En attente";
}
export default function ResultatsPage() {
  const query = useBilan("professeur");
  const [search, filter] = useState("");
  const [scope, setScope] = useState({});
  const [commission, choose] = useState("");
  const [status, setStatus] = useState("");
  const [decision, select] = useState("");
  const [current, open] = useState<Result>();
  const [busy, lock] = useState(false);
  const [message, report] = useState("");
  const rows: Result[] = query.data?.lignes || [];
  const groups = new Map<string, Result[]>();
  const conflicts = new Map<string, Set<string>>();
  const dossier = (r: Result) => r.candidatId + "/" + r.sujet.id;
  for (const r of rows) {
    const key = r.commission + "/" + r.sujet.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
    if (r.decision && r.etat !== "Incomplet") {
      if (!conflicts.has(dossier(r))) conflicts.set(dossier(r), new Set());
      conflicts.get(dossier(r)).add(r.decision);
    }
  }
  const sections = Array.from(groups, ([key, group]) => {
    const ready = group.every((r) => r.etat === "En saisie");
    const visible = group.filter(
      (r) =>
        correspond(r, scope) &&
        (!commission || String(r.commission) === commission) &&
        (!decision || (r.decision || "pending") === decision) &&
        (!status || (status === "ready" ? ready : state(r) === status)) &&
        matches(
          [
            r.candidat,
            r.cne,
            r.sujet.titre,
            r.sujet.formation,
            r.sujet.laboratoire,
            r.commission,
          ].join(" "),
          search,
        ),
    );
    return { key, group, ready, visible };
  }).filter((s) => s.visible.length);
  const pagination = usePagination(sections, [search, scope, commission, status, decision]);
  async function send(key: string, total: number) {
    if (
      busy ||
      !confirm(
        "Transmettre les " +
          total +
          " évaluations du sujet, y compris celles masquées par les filtres ? La saisie sera verrouillée.",
      )
    )
      return;
    lock(true);
    try {
      await api.post("/api/flux/professeur/transmettre/" + key);
      report("Transmission enregistrée auprès du laboratoire.");
      await query.refetch();
    } catch (e) {
      report(erreur(e));
    } finally {
      lock(false);
    }
  }
  if (query.error) return <p role="alert">{erreur(query.error)}</p>;
  if (!query.data) return <p>Chargement des résultats…</p>;
  return (
    <main className="jury">
      <h2>Résultats des entretiens</h2>
      <div className="jury-line my-4">
        <SearchBox
          label="Candidat, CNE ou sujet"
          value={search}
          change={filter}
        />
        <select
          aria-label="Commission"
          value={commission}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Toutes les commissions</option>
          {Array.from(new Set(rows.map((r) => r.commission))).map((id) => (
            <option key={id} value={id}>
              Commission #{id}
            </option>
          ))}
        </select>
        <CascadeFilters rows={rows} value={scope} change={setScope} professeur />
        <select
          aria-label="Décision"
          value={decision}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">Toutes les décisions</option>
          <option value="pending">En attente</option>
          {Object.entries(decisions).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="État"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Tous les états</option>
          <option value="ready">Prête à transmettre</option>
          {Array.from(new Set(rows.map(state))).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <Stats rows={sections.flatMap((s) => s.visible)} />
      {message && (
        <p role="status" className="jury-notice">
          {message}
        </p>
      )}
      {!sections.length && (
        <p className="jury-empty">Aucun résultat pour cette sélection.</p>
      )}
      {pagination.controls}
      {pagination.items.map(({ group, key, visible, ready }) => {
        const first = group[0];
        return (
          <section className="jury-list mt-5" key={key}>
            <div className="jury-summary">
              <small>
                Commission #{first.commission} · {visible.length} sur{" "}
                {group.length} affichés
              </small>
              <h3>{first.sujet.titre}</h3>
              <div className="jury-line">
                <PV commission={first.commission} sujet={first.sujet.id} />
                {ready ? (
                  <>
                    <span className="jury-tag ok">Prête à transmettre</span>
                    <Button
                      disabled={busy}
                      onClick={() => send(key, group.length)}
                    >
                      <Send size={16} />
                      Transmettre au directeur du laboratoire
                    </Button>
                  </>
                ) : (
                  group.some((r) => r.etat === "Incomplet") && (
                    <p>
                      Transmission indisponible · Évaluations incomplètes ou
                      sujet non publié.
                    </p>
                  )
                )}
              </div>
            </div>
            {visible.map((r) => (
              <button
                key={r.id}
                className="jury-item jury-row"
                onClick={() => open(r)}
              >
                <strong>
                  {r.candidat}
                  <small>{r.cne}</small>
                  {conflicts.get(dossier(r))?.size > 1 && (
                    <small role="alert">Décisions contradictoires</small>
                  )}
                </strong>
                <span>Dossier · {r.dossier ?? "—"}</span>
                <span>Entretien · {r.entretien ?? "—"}</span>
                <span>{decisionLabel(r.decision)}</span>
                <span
                  className={"jury-tag " + (r.etat === "Incomplet" ? "" : "ok")}
                >
                  {state(r)}
                </span>
                <span className="jury-link">Détails</span>
              </button>
            ))}
          </section>
        );
      })}
      {current && (
        <Workspace
          title={current.candidat}
          subtitle={
            "Commission #" + current.commission + " · " + current.sujet.titre
          }
          close={() => open(undefined)}
        >
          <p className="jury-notice">
            {decisionLabel(current.decision)} · Dossier {current.dossier ?? "—"}{" "}
            / 20 · Entretien {current.entretien ?? "—"} / 20 · {state(current)}
          </p>
          {current.cne ? (
            <Dossier cne={current.cne} />
          ) : (
            <p>CNE indisponible.</p>
          )}
        </Workspace>
      )}
    </main>
  );
}
