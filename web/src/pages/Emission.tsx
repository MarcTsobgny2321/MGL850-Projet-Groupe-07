// Émission d'un document, puis scellement par lot (manuel ou périodique) pour la démo locale.
import { useEffect, useState } from "react";
import {
  Button,
  FileInput,
  Group,
  NumberInput,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconFileText } from "@tabler/icons-react";
import { Recu } from "../../../scripts/formats";
import { Resultat } from "../components/Resultat";

type RoleEmetteur = "inspecteur" | "syndicat";

interface ReponseEmission {
  recu: Recu;
  enAttente: number;
}

interface ResultatScellement {
  numeroLot: number | null;
  acceptes: number;
  refus: string[];
  totalDocuments: number;
  origine: "manuel" | "automatique";
  date: number;
}

interface EtatFile {
  documents: { empreinte: string; emetteur: string; statut: number }[];
  prochainScellement: number | null;
  intervalleSecondes: number;
  dernierScellement: ResultatScellement | null;
}

function abreger(hex: string) {
  return `${hex.slice(0, 10)}…${hex.slice(-4)}`;
}

function delaiLisible(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
}

function telechargerRecu(recu: Recu) {
  const fichier = new Blob([JSON.stringify(recu, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(fichier);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = `${recu.document.replace(/\.pdf$/i, "")}.json`;
  lien.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function Emission() {
  const [pdf, setPdf] = useState<File | null>(null);
  const [role, setRole] = useState<RoleEmetteur>("inspecteur");
  const [cadastre, setCadastre] = useState("1234567");
  const [jours, setJours] = useState<number | string>(30);
  const [enCours, setEnCours] = useState(false);
  const [reponse, setReponse] = useState<ReponseEmission | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [file, setFile] = useState<EtatFile | null>(null);
  const [maintenant, setMaintenant] = useState(Date.now());
  const [scellementEnCours, setScellementEnCours] = useState(false);
  const [erreurScellement, setErreurScellement] = useState<string | null>(null);

  async function rafraichirFile() {
    const r = await fetch("/api/file-attente");
    if (r.ok) setFile((await r.json()) as EtatFile);
  }

  // Le scellement automatique se fait côté serveur : la page relit la file régulièrement
  useEffect(() => {
    rafraichirFile();
    const lecture = window.setInterval(rafraichirFile, 3000);
    const horloge = window.setInterval(() => setMaintenant(Date.now()), 1000);
    return () => {
      window.clearInterval(lecture);
      window.clearInterval(horloge);
    };
  }, []);

  async function sceller() {
    setScellementEnCours(true);
    setErreurScellement(null);
    try {
      const r = await fetch("/api/scellement", { method: "POST" });
      const corps = await r.json();
      if (!r.ok) throw new Error(corps.erreur ?? "Le scellement a échoué.");
    } catch (e) {
      setErreurScellement(e instanceof Error ? e.message : String(e));
    } finally {
      setScellementEnCours(false);
      rafraichirFile();
    }
  }

  async function emettre() {
    if (!pdf) return;
    setEnCours(true);
    setErreur(null);
    setReponse(null);

    try {
      const parametres = new URLSearchParams({
        role,
        cadastre,
        jours: String(jours),
        nom: pdf.name,
      });
      const resultat = await fetch(`/api/emission?${parametres}`, {
        method: "POST",
        headers: { "Content-Type": "application/pdf" },
        body: pdf,
      });
      const corps = (await resultat.json()) as ReponseEmission & {
        erreur?: string;
      };
      if (!resultat.ok)
        throw new Error(corps.erreur ?? "L'émission du document a échoué.");
      setReponse(corps);
      telechargerRecu(corps.recu);
      rafraichirFile();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : String(e));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Émettre un document</Title>
        <Text c="neutre.7">
          Pour la démo, téléversez le PDF : le compte de test de l’émetteur le
          signe et le place en file d’attente. Il devient vérifiable seulement
          quand le prochain lot est scellé. Le PDF temporaire est supprimé
          après l’émission.
        </Text>
      </div>

      <Paper withBorder shadow="xs" p="lg">
        <Stack>
          <FileInput
            label="Document PDF"
            placeholder="Choisir le PDF"
            accept="application/pdf"
            leftSection={<IconFileText size={16} />}
            clearable
            value={pdf}
            onChange={setPdf}
          />
          <Group grow align="flex-start">
            <Select
              label="Émetteur de démonstration"
              value={role}
              onChange={(valeur) => {
                if (valeur === "inspecteur" || valeur === "syndicat") {
                  setRole(valeur);
                  setJours(valeur === "inspecteur" ? 30 : 0);
                }
              }}
              data={[
                {
                  value: "inspecteur",
                  label: "Inspecteur - rapport d’inspection",
                },
                { value: "syndicat", label: "Syndicat - attestation" },
              ]}
            />
            <TextInput
              label="Cadastre de l’immeuble"
              description="Doit correspondre au dossier de vente"
              value={cadastre}
              onChange={(event) => setCadastre(event.currentTarget.value)}
            />
            <NumberInput
              label="Validité"
              description="Durée en jours; 0 signifie sans expiration"
              min={0}
              max={3650}
              value={jours}
              onChange={setJours}
            />
          </Group>
          <Group>
            <Button
              onClick={emettre}
              loading={enCours}
              disabled={
                !pdf ||
                !/^\d{1,12}$/.test(cadastre) ||
                typeof jours !== "number"
              }
            >
              Émettre
            </Button>
            {enCours && (
              <Text size="sm" c="neutre.7">
                Signature en cours…
              </Text>
            )}
          </Group>
        </Stack>
      </Paper>

      {erreur && <Text c="erreur.7">{erreur}</Text>}

      {reponse && (
        <Paper withBorder shadow="xs" p="lg">
          <Stack>
            <Resultat
              ok
              titre="Document signé, en attente du prochain lot"
              detail="Le reçu JSON a été téléchargé. Conservez-le avec le PDF. Le document ne sera vérifiable qu’après le scellement du lot."
            />
            <Group>
              <Button
                variant="light"
                onClick={() => telechargerRecu(reponse.recu)}
              >
                Télécharger le reçu à nouveau
              </Button>
            </Group>
          </Stack>
        </Paper>
      )}
      <Paper withBorder shadow="xs" p="lg">
        <Stack>
          <div>
            <Title order={3}>Service de scellement (simulé)</Title>
            <Text c="neutre.7">
              En réalité, ce service scelle seul, à intervalle fixe. Tous les
              documents en attente partent dans un seul lot, donc une seule
              transaction.
            </Text>
          </div>

          <Text>
            {file?.documents.length ?? 0} document(s) en attente.{" "}
            {file && file.intervalleSecondes > 0 && file.prochainScellement
              ? `Prochain scellement automatique dans ${delaiLisible(file.prochainScellement - maintenant)} (toutes les ${delaiLisible(file.intervalleSecondes * 1000)}).`
              : "Scellement automatique désactivé."}
          </Text>

          {file && file.documents.length > 0 && (
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Empreinte</Table.Th>
                  <Table.Th>Émetteur</Table.Th>
                  <Table.Th>Statut</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {file.documents.map((doc) => (
                  <Table.Tr key={`${doc.empreinte}-${doc.statut}`}>
                    <Table.Td ff="monospace">{abreger(doc.empreinte)}</Table.Td>
                    <Table.Td ff="monospace">{abreger(doc.emetteur)}</Table.Td>
                    <Table.Td>{["", "Valide", "Suspendu", "Annulé"][doc.statut]}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}

          <Group>
            <Button
              variant="light"
              onClick={sceller}
              loading={scellementEnCours}
              disabled={!file || file.documents.length === 0}
            >
              Sceller le lot maintenant
            </Button>
          </Group>

          {erreurScellement && <Text c="erreur.7">{erreurScellement}</Text>}

          {file?.dernierScellement && (
            <Resultat
              ok={file.dernierScellement.numeroLot !== null}
              titre={
                file.dernierScellement.numeroLot !== null
                  ? `Lot ${file.dernierScellement.numeroLot} scellé (${file.dernierScellement.origine}) : ${file.dernierScellement.acceptes} nouveau(x) document(s), 1 transaction`
                  : `Aucun lot scellé (${file.dernierScellement.origine})`
              }
              detail={[
                `Le ${new Date(file.dernierScellement.date).toLocaleString()}.`,
                file.dernierScellement.numeroLot !== null
                  ? `Le lot contient ${file.dernierScellement.totalDocuments} document(s) au total.`
                  : "",
                ...file.dernierScellement.refus.map((r) => `Refusé : ${r}.`),
              ].join(" ")}
            />
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
