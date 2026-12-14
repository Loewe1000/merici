import type { IncomingMessage, ServerResponse } from "node:http";
export function bewerteRuecksprung(query: URLSearchParams): { klasse: string; text: string };
export function beschreibeClaims(claims: unknown): { schluessel: string[]; gruppen: { claim: string; anzahl: number; alsUuid: number } | null };
export function baueAuthorizeUrl(o: { authorizeUrl: string; clientId: string; publicUrl: string; prompt: string; state: string; nonce: string; gemeinsam?: boolean }): string;
export function spikeBehandeln(req: IncomingMessage, res: ServerResponse, o: { env: Record<string, string | undefined>; publicUrl: string; holen?: typeof fetch }): Promise<boolean>;
export function ruecksprungUrl(publicUrl: string, gemeinsam?: boolean): string;
