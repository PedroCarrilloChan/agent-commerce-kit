/**
 * Adaptador del RIEL de pago para agentes.
 *
 * Modo "mock"      → liquida contra un ledger local en memoria (sin red, sin gasto).
 * Modo "smartdolar"→ liquida llamando al riel de SmartDolar (sandbox simula, prod = USDC).
 *
 * El resto de tu app SIEMPRE llama liquidar() / saldoDe(); nunca le importa el modo.
 */

export interface OrdenPago {
  token: string; // identifica al comprador (su wallet de dólares)
  merchant: string; // a quién se le paga (tu SaaS)
  amount_usd: number; // monto en dólares
  order_id: string; // idempotencia: la misma orden no cobra dos veces
  concepto: string; // descripción legible
}

export interface Recibo {
  ok: boolean;
  tx_hash?: string;
  saldo_usd?: number;
  error?: string;
}

const MODE = process.env.RAIL_MODE ?? "mock";

/** Liquida un pago. Devuelve un recibo con tx_hash si tuvo éxito. */
export async function liquidar(orden: OrdenPago): Promise<Recibo> {
  return MODE === "smartdolar" ? liquidarSmartDolar(orden) : liquidarMock(orden);
}

/** Consulta el saldo en dólares del comprador. */
export async function saldoDe(token: string): Promise<number> {
  return MODE === "smartdolar" ? saldoSmartDolar(token) : saldoMock(token);
}

// ─────────────────────────────────────────────────────────────────────────
// MODO MOCK — ledger local (doble registro: Σ = 0). Solo para construir/demostrar.
// ─────────────────────────────────────────────────────────────────────────

type Mov = { order_id: string; token: string; amount_usd: number; tx_hash: string };
const SALDO_INICIAL = Number(process.env.MOCK_SALDO_INICIAL ?? 100);
const ledger: Mov[] = [];
const saldos = new Map<string, number>();

function saldoMock(token: string): number {
  if (!saldos.has(token)) saldos.set(token, SALDO_INICIAL);
  return Number(saldos.get(token)!.toFixed(2));
}

function liquidarMock(orden: OrdenPago): Recibo {
  // Idempotencia: si ya procesamos esta orden, devuelve el mismo recibo.
  const previo = ledger.find((m) => m.order_id === orden.order_id);
  if (previo) return { ok: true, tx_hash: previo.tx_hash, saldo_usd: saldoMock(orden.token) };

  const saldo = saldoMock(orden.token);
  if (orden.amount_usd <= 0) return { ok: false, error: "monto_invalido" };
  if (orden.amount_usd > saldo) return { ok: false, error: "saldo_insuficiente" };

  const tx_hash = `mock_${orden.order_id}`;
  saldos.set(orden.token, saldo - orden.amount_usd);
  ledger.push({ order_id: orden.order_id, token: orden.token, amount_usd: orden.amount_usd, tx_hash });
  return { ok: true, tx_hash, saldo_usd: saldoMock(orden.token) };
}

// ─────────────────────────────────────────────────────────────────────────
// MODO SMARTDOLAR — pega al riel real. Sandbox simula; producción mueve USDC sobre Base.
// Pide endpoint + merchant + token de sandbox a Pedro (post del Hackathon).
// ─────────────────────────────────────────────────────────────────────────

const BASE = process.env.SMARTDOLAR_BASE ?? "https://smartdolar.smartpasses.workers.dev";
const MERCHANT = process.env.SMARTDOLAR_MERCHANT ?? "";

async function liquidarSmartDolar(orden: OrdenPago): Promise<Recibo> {
  const res = await fetch(`${BASE}/api/simular-consumo`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      token: orden.token,
      merchant: MERCHANT || orden.merchant,
      amount_usd: orden.amount_usd,
      order_id: orden.order_id,
      concepto: orden.concepto,
    }),
  });
  if (!res.ok) return { ok: false, error: `riel_${res.status}` };
  const data = (await res.json()) as Recibo;
  return data;
}

async function saldoSmartDolar(token: string): Promise<number> {
  const res = await fetch(`${BASE}/api/pase?token=${encodeURIComponent(token)}`);
  if (!res.ok) return 0;
  const data = (await res.json()) as { saldo_usd?: number };
  return data.saldo_usd ?? 0;
}
