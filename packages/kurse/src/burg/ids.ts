/** Die vier Bereiche von Crypto-Castle, zugleich die Level des Kurses */
export const BURG_IDS = ["burg-turm", "burg-hof", "burg-gruft", "burg-hoehle"] as const;
export type BurgBereichId = (typeof BURG_IDS)[number];
export const istBurgBereich = (id: string): id is BurgBereichId => (BURG_IDS as readonly string[]).includes(id);
