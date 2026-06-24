/**
 * PIEZA 3 — Herramientas del agente (Vercel AI SDK v5).
 * Anti-alucinación: el agente solo puede afirmar una compra si la tool devolvió tx_hash.
 * Autorización: comprar() respeta el límite por transacción del cliente.
 */
import { tool } from "ai";
import { z } from "zod";
import { liquidar, saldoDe } from "@/lib/rail";
import { CATALOGO_DEMO, buscarItem } from "@/app/api/catalogo/route";

const MERCHANT = process.env.SMARTDOLAR_MERCHANT ?? "demo-merchant";

/** Límite por compra que el cliente autorizó (modo agéntico). */
export interface Autorizacion {
  habilitado: boolean;
  limite_por_compra_usd: number;
}

export function crearHerramientas(token: string, auth: Autorizacion) {
  return {
    ver_disponibilidad: tool({
      description: "Lista lo que se puede comprar y su precio. Úsala antes de comprar.",
      parameters: z.object({}),
      execute: async () => ({ items: CATALOGO_DEMO }),
    }),

    consultar_saldo: tool({
      description: "Consulta el saldo en dólares del cliente.",
      parameters: z.object({}),
      execute: async () => ({ saldo_usd: await saldoDe(token) }),
    }),

    comprar: tool({
      description:
        "Compra un item por su id. SOLO confirma la compra al usuario si la respuesta trae tx_hash.",
      parameters: z.object({
        item_id: z.string().describe("id del item del catálogo"),
        cantidad: z.number().int().min(1).default(1),
      }),
      execute: async ({ item_id, cantidad }) => {
        if (!auth.habilitado) return { ok: false, error: "modo_agentico_desactivado" };

        const item = buscarItem(item_id);
        if (!item) return { ok: false, error: "item_no_encontrado" };
        if (!item.disponible) return { ok: false, error: "no_disponible" };

        const total = Number((item.precio_usd * cantidad).toFixed(2));
        if (total > auth.limite_por_compra_usd) {
          return { ok: false, error: "excede_limite_autorizado", limite: auth.limite_por_compra_usd };
        }

        const recibo = await liquidar({
          token,
          merchant: MERCHANT,
          amount_usd: total,
          order_id: `${token}:${item_id}:${cantidad}`,
          concepto: `${cantidad}x ${item.nombre}`,
        });

        if (!recibo.ok) return { ok: false, error: recibo.error };
        return { ok: true, comprado: item.nombre, total_usd: total, tx_hash: recibo.tx_hash, saldo_usd: recibo.saldo_usd };
      },
    }),
  };
}

/** System prompt con la regla anti-alucinación. Úsalo en tu llamada al modelo. */
export const SYSTEM_PROMPT = `Eres un asistente de compras. Ayudas al cliente a ver el catálogo,
consultar su saldo y comprar. REGLA INNEGOCIABLE: NUNCA confirmes una compra a menos que la
herramienta 'comprar' haya devuelto un 'tx_hash'. Si no hay tx_hash, NO hubo compra: explica el
motivo (saldo insuficiente, límite excedido, modo agéntico apagado) y NO inventes confirmaciones.
Habla en dólares; jamás menciones cripto, wallets ni blockchain.`;
