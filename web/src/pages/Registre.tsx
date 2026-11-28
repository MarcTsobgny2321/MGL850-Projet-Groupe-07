// Registre public (domaine A) : comptes de test, émetteurs reconnus par l'administrateur, lots scellés.
// L'ajout et le retrait sont signés par le compte qui a le rôle d'administrateur sur ProofAnchor.
import { ReactNode, useCallback, useState } from "react";
import { Badge, Group, Paper, Select, Stack, Table, Text, Title } from "@mantine/core";
import { usePlateforme } from "../hooks/usePlateforme";
import { useLecture } from "../hooks/useLecture";
import { BoutonTransaction } from "../components/BoutonTransaction";
import { ValeurCopiable } from "../components/ValeurCopiable";
import { CompteRegistre, EtatRegistre } from "../services/Plateforme";
import { abreger, dateLisible } from "../format";

function Bloc({ titre, droite, children }: { titre: string; droite?: ReactNode; children: ReactNode }) {
  return (
    <Paper withBorder shadow="xs" p="lg">
      <Stack gap="sm">
        <Group justify="space-between">
          <Title order={4}>{titre}</Title>
          {droite}
        </Group>
        {children}
      </Stack>
    </Paper>
  );
}

export function Registre() {
  const plateforme = usePlateforme();
  const lire = useCallback(() => plateforme.registre(), [plateforme]);
  const { donnees: r, erreur, recharger } = useLecture(lire);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Registre public</Title>
        <Text c="neutre.7">
          L'administrateur reconnaît ou retire les émetteurs. Le scelleur publie les lots. Un émetteur retiré reste
          reconnu pour les documents émis avant son retrait.
        </Text>
      </div>

      {erreur && <Text c="erreur.7">La chaîne ne répond pas : {erreur}</Text>}
      {r && (
        <>
          <Comptes comptes={r.comptes} />
          <Emetteurs r={r} apres={recharger} />
          <Lots r={r} />
        </>
      )}
    </Stack>
  );
}

function etatEmetteur(c: CompteRegistre): ReactNode {
  if (!c.ajoute) return <Text fz="sm" c="neutre.7">jamais ajouté</Text>;
  if (c.retire) {
    return (
      <Stack gap={0}>
        <Badge color="neutre" variant="light" radius="sm" tt="none" fw={600}>Retiré le {dateLisible(c.retire)}</Badge>
        <Text fz="xs" c="neutre.7">reconnu à partir du {dateLisible(c.ajoute)}</Text>
      </Stack>
    );
  }
  return (
    <Badge color="succes" variant="light" radius="sm" tt="none" fw={600}>
      Reconnu depuis le {dateLisible(c.ajoute)}
    </Badge>
  );
}

function Comptes({ comptes }: { comptes: CompteRegistre[] }) {
  return (
    <Bloc titre="Comptes">
      <Table verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Rôle</Table.Th>
            <Table.Th>Adresse</Table.Th>
            <Table.Th>Sur le contrat</Table.Th>
            <Table.Th>Émetteur</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {comptes.map((c) => (
            <Table.Tr key={c.adresse}>
              <Table.Td fw={500}>{c.role}</Table.Td>
              <Table.Td><ValeurCopiable valeur={c.adresse} court /></Table.Td>
              <Table.Td fz="sm">{[c.admin && "Administrateur", c.scelleur && "Scelleur"].filter(Boolean).join(", ")}</Table.Td>
              <Table.Td>{etatEmetteur(c)}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Bloc>
  );
}

function Emetteurs({ r, apres }: { r: EtatRegistre; apres: () => void }) {
  const plateforme = usePlateforme();
  const [choisi, setChoisi] = useState<string | null>(null);
  const admin = r.comptes.find((c) => c.admin);
  // Une adresse ne sert qu'une fois : seuls les comptes jamais ajoutés sont proposés
  const candidats = r.comptes.filter((c) => !c.ajoute);
  const actifs = r.comptes.filter((c) => c.ajoute && !c.retire);
  const nom = (adresse: string) => r.comptes.find((c) => c.adresse === adresse)?.role ?? abreger(adresse);

  if (!admin) {
    return (
      <Bloc titre="Émetteurs">
        <Text c="erreur.7">Aucun compte de test n'a le rôle d'administrateur sur ProofAnchor.</Text>
      </Bloc>
    );
  }
  const actions = plateforme.administrer(admin);

  return (
    <Bloc titre="Émetteurs" droite={<Text fz="sm" c="neutre.7">Signé par : {admin.role}</Text>}>
      <Text fz="sm" fw={500}>Ajouter un émetteur</Text>
      <Group align="flex-start">
        <Select
          aria-label="Compte à ajouter"
          placeholder="Choisir un compte"
          w={280}
          value={choisi}
          onChange={setChoisi}
          data={candidats.map((c) => ({ value: c.adresse, label: `${c.role} (${abreger(c.adresse)})` }))}
        />
        <BoutonTransaction
          libelle="Ajouter comme émetteur"
          disabled={!choisi}
          action={() => actions.ajouterEmetteur(choisi!)}
          enSucces={() => `${nom(choisi!)} ajouté comme émetteur.`}
          apres={() => {
            setChoisi(null);
            apres();
          }}
        />
      </Group>

      <Text fz="sm" fw={500} mt="sm">Émetteurs actifs</Text>
      {actifs.length === 0 && <Text fz="sm" c="neutre.7">Aucun émetteur actif.</Text>}
      {actifs.map((c) => (
        <Group key={c.adresse} justify="space-between" align="flex-start">
          <Group gap="sm">
            <Text w={90} fw={500}>{c.role}</Text>
            <ValeurCopiable valeur={c.adresse} court />
            <Text fz="sm" c="neutre.7">reconnu depuis le {dateLisible(c.ajoute!)}</Text>
          </Group>
          <BoutonTransaction
            libelle="Retirer"
            variant="light"
            color="erreur"
            size="xs"
            action={() => actions.retirerEmetteur(c.adresse)}
            enSucces={() => `${c.role} retiré du registre. Ses documents déjà émis restent valides.`}
            apres={apres}
          />
        </Group>
      ))}
    </Bloc>
  );
}

function Lots({ r }: { r: EtatRegistre }) {
  return (
    <Bloc titre="Lots scellés">
      {r.lots.length === 0 && <Text c="neutre.7">Aucun lot scellé. Lancer npm run sceller.</Text>}
      {r.lots.length > 0 && (
        <Table verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Lot</Table.Th>
              <Table.Th>Scellé le</Table.Th>
              <Table.Th>Racine</Table.Th>
              <Table.Th>Documents</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {r.lots.map((l) => (
              <Table.Tr key={l.numero}>
                <Table.Td fw={600}>{l.numero}</Table.Td>
                <Table.Td fz="sm">{dateLisible(l.dateScellement)}</Table.Td>
                <Table.Td><ValeurCopiable valeur={l.racine} court /></Table.Td>
                <Table.Td>{l.nbDocuments ?? <Text span fz="sm" c="avertissement.8">fichier du lot absent</Text>}</Table.Td>
                <Table.Td ta="right">
                  {l.enVigueur && <Badge color="primaire" variant="light" radius="sm" tt="none" fw={600}>En vigueur</Badge>}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Bloc>
  );
}
