/**
 * PIEZA 1 — Catálogo / disponibilidad. Solo lectura, sin pago.
 * Reemplaza CATALOGO_DEMO con lo que TÚ vendes (mismos campos).
 */
import { NextResponse } from "next/server";

export interface ItemCatalogo {
  id: string;
  nombre: string;
  descripcion: string;
  precio_usd: number;
  disponible: boolean;
}

// 👇 Cambia esto por tu oferta real (o conéctalo a tu DB).
export const CATALOGO_DEMO: ItemCatalogo[] = [
  { id: "item-1", nombre: "Plan Básico", descripcion: "Acceso 1 mes", precio_usd: 9.0, disponible: true },
  { id: "item-2", nombre: "Plan Pro", descripcion: "Acceso 1 mes + extras", precio_usd: 19.0, disponible: true },
  { id: "item-3", nombre: "Sesión 1:1", descripcion: "30 min de consultoría", precio_usd: 49.0, disponible: false },
];

export function buscarItem(id: string): ItemCatalogo | undefined {
  return CATALOGO_DEMO.find((i) => i.id === id);
}

export async function GET() {
  return NextResponse.json({ ok: true, items: CATALOGO_DEMO });
}
