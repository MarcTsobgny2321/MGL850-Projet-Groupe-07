// Logs des actions clés, préfixés par l'étape du flow (doc/Flow_transaction_immobiliere_blockchain.md).
// Utilisable par Node (serveur Vite) et par le navigateur.
// Ex. : [Étape 8 · DÉPOSER] REFUS : Document en retard

export interface Journal {
  info(message: string): void;
  refus(message: string): void; // refus attendu (règle du contrat ou du protocole)
  erreur(message: string): void; // panne imprévue (chaîne arrêtée, fichier absent...)
}

export function journal(etape: string, action: string): Journal {
  const prefixe = `[Étape ${etape} · ${action}]`;
  return {
    info: (m) => console.info(`${prefixe} ${m}`),
    refus: (m) => console.warn(`${prefixe} REFUS : ${m}`),
    erreur: (m) => console.error(`${prefixe} ERREUR : ${m}`),
  };
}
