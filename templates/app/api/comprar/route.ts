/**
 * PIEZA 2 — Acción comprable. AQUÍ pasa el cobro, vía el riel.
 * Patrón x402: sin prueba de pago el agente recibe un 402 con el reto; el riel liquida
 * y devuelve el recibo (tx_hash). En modo mock se liquida directo.
 */
import { NextResponse } from "next/server";
import { liquidar } from "@/lib/rail";
import { buscarItem } from "@/app/api/catalogo/route";

const MERCHANT = process.env.SMARTDOLAR_MERCHANT ?? "demo-merchant";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    token?: string;
    item_id?: string;
    cantidad?: number;
  } | null;

  if (!body?.token || !body?.item_id) {
    return NextResponse.json({ ok: false, error: "token e item_id requeridos" }, { status: 400 });
  }

  const item = buscarItem(body.item_id);
  if (!item) return NextResponse.json({ ok: false, error: "item_no_encontrado" }, { status: 404 });
  if (!item.disponible) return NextResponse.json({ ok: false, error: "no_disponible" }, { status: 409 });

  const cantidad = Math.max(1, Math.floor(body.cantidad ?? 1));
  const total = Number((item.precio_usd * cantidad).toFixed(2));

  // order_id determinista = idempotencia (mismo carrito no cobra dos veces).
  const order_id = `${body.token}:${item.id}:${cantidad}`;

  const recibo = await liquidar({
    token: body.token,
    merchant: MERCHANT,
    amount_usd: total,
    order_id,
    concepto: `${cantidad}x ${item.nombre}`,
  });

  if (!recibo.ok) {
    // 402: el reto de pago. El agente NO debe confirmar la compra.
    return NextResponse.json({ ok: false, error: recibo.error ?? "pago_fallido" }, { status: 402 });
  }

  // Verdad: hubo compra SOLO porque el riel devolvió tx_hash.
  return NextResponse.json({
    ok: true,
    compra: { item: item.nombre, cantidad, total_usd: total },
    tx_hash: recibo.tx_hash,
    saldo_usd: recibo.saldo_usd,
  });
}
