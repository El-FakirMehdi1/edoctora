import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import service from "@/api/professeurService";
import { erreur } from "@/components/Publication";
import type { ExaminerResponse } from "@/models/ExaminerResponse";
import { Dossier, PV, SearchBox } from "./Jury";
import {
  type Decision,
  decisions,
  decisionLabel,
  matches,
  nom,
} from "./juryUtils";
import type { Job } from "./CommissionsPage";

const complete = (r: ExaminerResponse) =>
  r.decision === "ABSENT" ||
  (Object.keys(decisions).includes(r.decision) &&
    r.noteDossier != null &&
    r.noteEntretien != null);
const locked = (r: ExaminerResponse) => r.transmis || r.valider || r.publier;
export default function Examiner({
  c,
  id,
  busy,
  lock,
  dirty,
  change,
}: Job & { change: () => boolean }) {
  const client = useQueryClient();
  const key = ["examens", c.id, id];
  const query = useQuery({
    queryKey: key,
    gcTime: 0,
    queryFn: () => service.getExaminersByCommissionAndSujet(c.id, id),
    refetchOnWindowFocus: false,
  });
  const [search, filter] = useState("");
  const [status, setStatus] = useState("");
  const [current, open] = useState<number>();
  const [message, report] = useState("");
  const rows = query.data || [];
  const done = rows.filter(complete).length;
  const list = rows.filter(
    (r) =>
      matches(nom(r.candidat) + " " + r.cne, search) &&
      (!status ||
        (status === "done"
          ? complete(r)
          : status === "pending"
            ? !complete(r)
            : r.decision === status)),
  );
  const index = rows.findIndex((r) => r.id === current);
  const row = rows[index];
  function navigate(next?: number) {
    if (change()) {
      dirty(false);
      open(next);
      report("");
    }
  }
  if (query.isPending) return <p>Chargement des évaluations…</p>;
  if (query.isError)
    return (
      <p role="alert">
        Évaluations indisponibles.{" "}
        <button onClick={() => query.refetch()}>Réessayer</button>
      </p>
    );
  return (
    <>
      <div className="jury-line justify-between">
        <strong>
          {done} / {rows.length} évalués · {rows.length - done} restants ·{" "}
          {rows.filter((r) => r.decision === "ABSENT").length} absents
        </strong>
        <PV commission={c.id} sujet={id} />
      </div>
      <progress
        aria-label="Progression des évaluations"
        className="w-full mb-3"
        value={done}
        max={rows.length || 1}
      />
      {message && (
        <p className="jury-notice" role="status">
          {message}
        </p>
      )}
      {row ? (
        <>
          <div className="jury-line mb-3">
            <Button
              disabled={busy}
              variant="outline"
              onClick={() => navigate()}
            >
              Retour à la liste
            </Button>
            <button
              className="jury-link"
              disabled={!index || busy}
              onClick={() => navigate(rows[index - 1].id)}
            >
              Précédent
            </button>
            {index + 1} / {rows.length}
            <button
              className="jury-link"
              disabled={!rows[index + 1] || busy}
              onClick={() => navigate(rows[index + 1].id)}
            >
              Suivant
            </button>
          </div>
          <div className="jury-split" key={row.id}>
            <Dossier cne={row.cne} person={row.candidat} />
            <Grade
              row={row}
              readOnly={!!locked(row) || c.notationOuverte === false}
              busy={busy}
              dirty={dirty}
              next={!!rows[index + 1]}
              save={async (data, next) => {
                if (busy) return;
                lock(true);
                report("");
                try {
                  const updated = await service.updateEvaluation(
                    c.id,
                    id,
                    row.id,
                    data,
                  );
                  client.setQueryData(
                    key,
                    rows.map((r) => (r.id === row.id ? updated : r)),
                  );
                  dirty(false);
                  report("Évaluation enregistrée · " + nom(row.candidat));
                  if (next) open(rows[index + 1].id);
                  await client.invalidateQueries({
                    queryKey: ["bilan", "professeur"],
                  });
                } catch (e) {
                  report(erreur(e));
                } finally {
                  lock(false);
                }
              }}
            />
          </div>
        </>
      ) : (
        <>
          <div className="jury-line mb-3">
            <SearchBox value={search} change={filter} />
            <select
              aria-label="Évaluation"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">Toutes les évaluations</option>
              <option value="pending">À compléter</option>
              <option value="done">Évalués</option>
              <option value="ABSENT">Absents</option>
            </select>
          </div>
          {!list.length && (
            <p className="jury-empty">
              Aucun candidat à examiner pour cette sélection.
            </p>
          )}
          {list.map((r) => (
            <button
              key={r.id}
              className="jury-row jury-item"
              onClick={() => navigate(r.id)}
            >
              <strong>
                {nom(r.candidat)}
                <small>{r.cne}</small>
              </strong>
              <span>Dossier · {r.noteDossier ?? "—"}</span>
              <span>Entretien · {r.noteEntretien ?? "—"}</span>
              <span>{decisionLabel(r.decision)}</span>
              <span className={"jury-tag " + (complete(r) ? "ok" : "")}>
                {locked(r)
                  ? "Verrouillée"
                  : complete(r)
                    ? "Évalué"
                    : "À compléter"}
              </span>
              <span className="jury-link">Consulter</span>
            </button>
          ))}
        </>
      )}
    </>
  );
}
type GradeData = Parameters<typeof service.updateEvaluation>[3];
function Grade({
  row,
  readOnly,
  busy,
  dirty,
  next,
  save,
}: {
  row: ExaminerResponse;
  readOnly: boolean;
  busy: boolean;
  dirty: (v: boolean) => void;
  next: boolean;
  save: (data: GradeData, next: boolean) => void;
}) {
  const [file, setFile] = useState(String(row.noteDossier ?? ""));
  const [oral, setOral] = useState(String(row.noteEntretien ?? ""));
  const [decision, select] = useState(row.decision || "");
  const blank = file === "" && oral === "";
  const valid = blank
    ? decision === "ABSENT"
    : file !== "" &&
      oral !== "" &&
      +file >= 0 &&
      +file <= 20 &&
      Number.isInteger(+oral) &&
      +oral >= 0 &&
      +oral <= 20;
  const data = {
    noteDossier: file === "" ? null : +file,
    noteEntretien: oral === "" ? null : +oral,
    decision: (decision || null) as Decision | null,
  };
  return (
    <section className="jury-panel jury-grade">
      <h3>Décision du jury</h3>
      {readOnly && (
        <p className="jury-notice">
          {locked(row)
            ? row.publier ? "Résultat publié · lecture seule." : row.valider ? "Décision validée · lecture seule." : "Résultat transmis · lecture seule."
            : "Période de notation fermée."}
        </p>
      )}
      <fieldset disabled={busy || readOnly} onChange={() => dirty(true)}>
        <div className="jury-split">
          <label>
            Dossier / 20
            <input
              type="number"
              min="0"
              max="20"
              step="any"
              value={file}
              onChange={(e) => setFile(e.target.value)}
            />
          </label>
          <label>
            Entretien / 20
            <input
              type="number"
              min="0"
              max="20"
              step="1"
              value={oral}
              onChange={(e) => setOral(e.target.value)}
            />
          </label>
        </div>
        <label>
          Décision
          <select
            aria-label="Décision"
            value={decision}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">En attente</option>
            {Object.entries(decisions).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {!readOnly && (
          <>
            {!valid && (
              <p>
                Deux notes de 0 à 20, entretien entier. Pour une absence, les
                deux notes peuvent rester vides.
              </p>
            )}
            <div className="jury-line mt-5">
              <Button
                disabled={!valid || busy}
                onClick={() => save(data, false)}
              >
                Enregistrer
              </Button>
              {next && (
                <Button
                  variant="outline"
                  disabled={!valid || busy}
                  onClick={() => save(data, true)}
                >
                  Enregistrer et passer au suivant
                </Button>
              )}
            </div>
          </>
        )}
      </fieldset>
    </section>
  );
}
