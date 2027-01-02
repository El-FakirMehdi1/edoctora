import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, FileText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import DownloadPV from "@/components/DownloadPV";
import api from "@/api/api";
import { nom } from "./juryUtils";
import type { Candidat } from "@/models/Candidat";
import "./jury.css";

export function SearchBox({
  value,
  change,
  label = "Nom ou CNE",
}: {
  value: string;
  change: (s: string) => void;
  label?: string;
}) {
  return (
    <label className="jury-search">
      <Search size={17} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
export function PV({
  commission,
  sujet,
}: {
  commission: number;
  sujet: number;
}) {
  return (
    <DownloadPV
      label="PV individuel"
      path={`/api/commissions/${commission}/sujets/${sujet}/pv/`}
    />
  );
}
export function Workspace({
  title,
  subtitle,
  close,
  children,
}: {
  title: string;
  subtitle: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="jury jury-modal max-w-6xl gap-0 p-0">
        <header className="jury-head">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{subtitle}</DialogDescription>
        </header>
        <div className="jury-body">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
type Diploma = {
  id: number;
  intitule: string;
  type: string;
  mention: string;
  specialite: string;
  etablissement: string;
  moyen_generale?: number;
  ville?: string;
  pays?: string;
};
type Piece = { cle: string; libelle: string };
function useDocument(base: string, key?: string) {
  const query = useQuery({
    queryKey: [base, key],
    enabled: !!key,
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      const { data } = await api.get<Blob>(base + "/" + key, {
        responseType: "blob",
      });
      const bytes = new Uint8Array(await data.slice(0, 5).arrayBuffer());
      const type =
        String.fromCharCode(...bytes) === "%PDF-"
          ? "application/pdf"
          : bytes[0] === 137
            ? "image/png"
            : bytes[0] === 255
              ? "image/jpeg"
              : "";
      if (!type) throw Error("Format indisponible");
      return data.slice(0, data.size, type);
    },
  });
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!query.data) {
      setUrl("");
      return;
    }
    const link = URL.createObjectURL(query.data);
    setUrl(link);
    return () => URL.revokeObjectURL(link);
  }, [query.data]);
  return { url, error: query.isError, type: query.data?.type };
}
export function Dossier({ cne, person }: { cne: string; person?: Candidat }) {
  const id = encodeURIComponent(cne);
  const base = "/api/dossiers/" + id + "/documents";
  const [piece, select] = useState("");
  const info = useQuery({
    queryKey: ["jury-person", id],
    gcTime: 0,
    enabled: !person,
    queryFn: async () =>
      (await api.get<Candidat>("/api/get-candidat-by-cne/" + id)).data,
  });
  const candidate = person || info.data;
  const diplomas = useQuery({
    queryKey: ["jury-degrees", id],
    gcTime: 0,
    queryFn: async () =>
      (
        await api.get<{ results: Diploma[] }>(
          "/api/get-candidat-diplome-by-cne/" + id,
        )
      ).data.results,
  });
  const files = useQuery({
    queryKey: [base],
    gcTime: 0,
    queryFn: async () => (await api.get<Piece[]>(base)).data,
  });
  const photo = useDocument(
    base,
    files.data?.find((p) => p.cle === "photo")?.cle,
  );
  const doc = useDocument(base, piece);
  return (
    <section className="jury-panel jury-record">
      <div className="record-info"><div className="jury-line">
        {!photo.url&&candidate&&<span aria-hidden="true" className="record-monogram">{candidate.prenom?.[0]}{candidate.nom?.[0]}</span>}
        {photo.url && (
          <img
            className="h-16 w-16 rounded-xl object-cover"
            src={photo.url}
            alt="Portrait du candidat"
          />
        )}
        <div>
          <h3>{candidate && nom(candidate)}</h3>
          <small>CNE · {cne}</small>
          <p>
            {[candidate?.email, candidate?.telCandidat]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>
      {candidate && (
        <details className="my-3">
          <summary>Informations personnelles</summary>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              ["CIN", candidate.cin], ["Date de naissance", candidate.dateDeNaissance],
              ["Lieu de naissance", candidate.villeDeNaissance], ["Pays", candidate.pays],
              ["Ville", candidate.ville], ["Adresse", candidate.adresse],
            ].map(([label, value]) => (
              <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt>
                <dd>{value || "Non renseigné"}</dd></div>
            ))}
          </dl>
        </details>
      )}
      <h4>Parcours universitaire</h4>
      {diplomas.isPending && "Chargement…"}
      {diplomas.data?.length === 0 && "Aucun diplôme renseigné."}
      {diplomas.data?.map((d) => (
        <div className="jury-degree" key={d.id}>
          <strong>{[d.type, d.intitule].filter(Boolean).join(" · ")}</strong>
          <p>
            {[d.specialite, d.etablissement, d.ville, d.pays, d.mention]
              .filter((v) => v != null && v !== "")
              .join(" · ")}
          </p>
          <strong>{d.moyen_generale == null ? "Moyenne non renseignée"
            : "Moyenne " + d.moyen_generale.toLocaleString("fr-FR") + " / 20"}</strong>
        </div>
      ))}
      </div><div className="record-docs"><h4>Pièces du dossier</h4>
      {(files.isError || info.isError || diplomas.isError || photo.error) && (
        <p role="alert">Une partie du dossier est indisponible.</p>
      )}
      {files.data?.length === 0 && "Aucune pièce disponible."}
      <div className="jury-line">
        {files.data?.map((p) => (
          <button
            className="jury-link"
            aria-pressed={piece===p.cle}
            key={p.cle}
            onClick={() => select(piece === p.cle ? "" : p.cle)}
          >
            <FileText size={16} />
            {p.libelle}
          </button>
        ))}
      </div>
      {piece &&
        (doc.error ? (
          <p role="alert">Aperçu indisponible.</p>
        ) : doc.url ? (
          <>
            <a
              href={doc.url}
              className="underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ouvrir dans un onglet
            </a>
            {doc.type === "application/pdf" ? (
              <iframe
                title="Justificatif"
                className="w-full h-96"
                src={doc.url}
              />
            ) : (
              <img src={doc.url} alt="Pièce du dossier" />
            )}
          </>
        ) : (
          "Chargement…"
        ))}
    </div></section>
  );
}
