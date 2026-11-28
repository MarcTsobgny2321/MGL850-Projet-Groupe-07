// Frontière entre l'interface et la chaîne (ADR 0003).
// Les pages ne connaissent que ces types : jamais de bigint, de struct ni d'erreur ethers.
import type { Recu } from "../../../scripts/formats";

export type { Recu };

export type EtatDossier = "EnAttenteAccord" | "Actif" | "Ferme" | "FermeNonConforme";

export interface Compte {
  role: string;
  adresse: string;
}

export interface DocumentDuDossier {
  type: string;
  emetteur: Compte;
  deposant: Compte;
  dateLimite: number; // secondes
  dateDepot?: number;
  enRetard: boolean;
  expire: boolean;
}

export interface Dossier {
  id: number;
  etat: EtatDossier;
  immeuble: string;
  courtier: Compte;
  vendeur: Compte;
  acheteur: Compte;
  notaire: Compte;
  accordVendeur: boolean;
  accordAcheteur: boolean;
  documents: DocumentDuDossier[];
  conformeSiFermeMaintenant: boolean;
}

// Une étape de la vérification ; ok à false marque celle qui a échoué
export interface Etape {
  nom: string;
  valeur: string;
  ok: boolean;
  technique?: string; // hash, adresse ou signature, affiché en bloc copiable
}

export interface Verification {
  valide: boolean;
  date: number;
  raison?: string;
  etapes: Etape[];
}

export interface Infos {
  proofAnchor: string;
  transactionWorkflow: string;
  nbLots: number;
  nbDossiers: number;
  heureChaine: number;
}

// Un compte de test vu par ProofAnchor : ses rôles sur le contrat et son état d'émetteur
export interface CompteRegistre extends Compte {
  admin: boolean;
  scelleur: boolean;
  ajoute?: number; // date d'ajout comme émetteur (secondes), absente s'il n'a jamais été ajouté
  retire?: number; // date de retrait, absente s'il est encore actif
  reconnuMaintenant: boolean;
}

export interface LotScelle {
  numero: number;
  racine: string;
  dateScellement: number;
  nbDocuments?: number; // absent si le fichier public du lot manque
  enVigueur: boolean; // le dernier lot scellé
}

export interface EtatRegistre {
  comptes: CompteRegistre[];
  lots: LotScelle[]; // du plus récent au plus ancien
  heureChaine: number;
}

export interface Plateforme {
  infos(): Promise<Infos>;
  comptes(): Promise<Compte[]>;
  verifier(pdf: Uint8Array, recu: Recu, date?: number, cadastre?: string): Promise<Verification>;
  listerDossiers(): Promise<Dossier[]>;
  lireDossier(id: number): Promise<Dossier>;
  pour(compte: Compte): ActionsDossier; // actions signées par ce compte
  registre(): Promise<EtatRegistre>;
  administrer(compte: Compte): ActionsRegistre; // actions sur le registre, signées par ce compte
}

export interface ActionsRegistre {
  ajouterEmetteur(adresse: string): Promise<void>;
  retirerEmetteur(adresse: string): Promise<void>;
}

export interface ActionsDossier {
  ouvrir(cadastre: string, jours: number): Promise<number>;
  approuver(id: number): Promise<void>;
  deposer(id: number, pdf: Uint8Array, recu: Recu): Promise<void>;
  fermer(id: number): Promise<EtatDossier>;
}

// Refus d'un contrat (message du require), traduit une seule fois par l'implémentation
export class RefusContrat extends Error {}
