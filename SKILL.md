---
name: agent-commerce-kit
description: |
  Hace que TU SaaS sea "comprable por un agente de IA" en 3 piezas, sin que tú ni tu
  cliente toquen Web3. Genera catálogo + acción comprable + herramientas del agente, con
  un adaptador de riel que funciona en modo mock (local, sin gastar) o conectado a
  SmartDolar (dólares invisibles liquidados en USDC).

  Usar cuando: "agent commerce", "que mi SaaS lo pueda comprar un agente", "pagos por
  agente", "agente que paga", "x402", "comprable por IA", "monetizar mi agente",
  "SmartDolar kit", "que un agente compre en mi app", "vender a agentes".

  NO USAR para: checkout humano normal (usar /add-payments con Polar), pagos cripto
  directos expuestos al usuario.
allowed-tools: Bash(npm *), Bash(npx *), Read, Write, Edit, Glob, Grep
---

# Agent-Commerce Kit — haz tu SaaS comprable por agentes de IA

> Tú construyes el servicio (reservar, comprar, agendar, pedir). Este kit le pone la capa
> para que un **agente de IA pague por el cliente** — escondiendo todo el Web3.
> Tu cliente ve dólares; por detrás se liquida en USDC. Tú solo cobras.

**NO PREGUNTES detalles innecesarios. Ejecuta el patrón completo y déjalo corriendo en modo mock.**

---

## La idea en una imagen

```
   TU SaaS (la oferta)              EL RIEL (la demanda + el dinero)
   ───────────────────             ─────────────────────────────────
   • Catálogo / disponibilidad     • Wallet de dólares invisibles (USDC)
   • Acción comprable        ◄────►• Agente que decide y PAGA (chat/voz)
   • Herramientas del agente        • Liquidación gasless (x402) + recibo
```

- **Tú no tocas cripto.** Expones tu servicio; el pago se liquida por el riel.
- **Tu cliente no toca cripto.** Ve dólares en su tarjeta/wallet.
- **Efecto de red:** cada SaaS comprable por agentes = un lugar más donde los agentes gastan.

---

## Las 3 piezas (esto es lo que genera el skill)

### 1) Catálogo / disponibilidad — *qué se puede comprar*
Solo lectura, sin pago. Expón lo que vendes y si está disponible.

### 2) Acción comprable — *aquí pasa el cobro*
Cuando el agente confirma, tu endpoint cobra **vía el riel** (`liquidar()`).
Patrón x402: sin prueba de pago → responde `402 Payment Required` con un reto;
con prueba (o en modo mock) → ejecuta y devuelve `{ ok, recibo, saldo, tx_hash }`.

### 3) Herramientas del agente — *cómo el agente usa tu SaaS*
Tool-calling (`ver_disponibilidad`, `comprar`, `consultar_saldo`) con **memoria**,
**autorización explícita** del cliente y **anti-alucinación**.

---

## Principios críticos (NO los negocies)

- **Anti-alucinación = regla de oro.** El agente NUNCA confirma una compra que la
  herramienta no ejecutó de verdad. Si la tool no devolvió `tx_hash`, NO hubo compra.
- **Autorización explícita.** El cliente activa el "modo agéntico" con límites
  (por compra / diario / # de tx). Sin consentimiento, el agente consulta pero NO paga.
- **El recibo del riel es la verdad.** Nunca confíes en el frontend para dar por pagado.
- **Esconde el Web3.** El usuario ve dólares. Jamás le muestres wallets, gas, ni USDC.
- **Idempotencia.** La misma orden no debe cobrar dos veces (usa un `order_id`).

---

## Dos modos (configurable con env)

| Modo | `RAIL_MODE` | Qué hace | Cuándo |
|------|-------------|----------|--------|
| **mock** | `mock` (default) | Liquida contra un ledger local en memoria. Sin red, sin gasto. | Construir y demostrar |
| **smartdolar** | `smartdolar` | Liquida llamando al riel de SmartDolar (sandbox = simulado, prod = USDC real). | Conectar a compradores reales |

El código es idéntico en ambos modos: solo cambia el adaptador `lib/rail.ts`.

---

## Pasos (ejecútalos en orden)

1. **Detecta el stack.** Lee `package.json`. Si es Next.js (App Router) → usa los templates
   `app/api/...`. Si es Hono/Cloudflare Workers → adapta los handlers (misma lógica).
2. **Copia los templates** de `templates/` a la app del usuario:
   - `lib/rail.ts` → adaptador del riel (mock + smartdolar)
   - `lib/agent-tools.ts` → definiciones de herramientas (Vercel AI SDK v5)
   - `app/api/catalogo/route.ts` → pieza 1
   - `app/api/comprar/route.ts` → pieza 2
   - `app/api/agente/route.ts` → chat con tool-calling (pieza 3)
3. **Adapta el catálogo** a lo que vende el usuario (pregunta SOLO qué vende y con qué campos;
   reemplaza el `CATALOGO_DEMO`).
4. **Variables de entorno** en `.env.local`:
   ```
   RAIL_MODE=mock
   # Para conectar a SmartDolar (pídele el endpoint + token de sandbox a Pedro):
   # RAIL_MODE=smartdolar
   # SMARTDOLAR_BASE=https://smartdolar.smartpasses.workers.dev
   # SMARTDOLAR_MERCHANT=<tu merchant id>
   ```
5. **Prueba en mock** (ver sección Pruebas). Demuestra: el agente consulta → compra →
   el saldo baja → devuelve `tx_hash`. Si funciona en mock, está listo.
6. **(Opcional) Conecta a SmartDolar** cambiando `RAIL_MODE=smartdolar` + las vars.

---

## El contrato del riel (lo que `liquidar()` espera/devuelve)

```ts
// Entrada
{ token: string,        // identifica al comprador (su wallet de dólares)
  merchant: string,     // a quién se le paga (tu SaaS)
  amount_usd: number,   // monto en dólares
  order_id: string,     // idempotencia
  concepto: string }    // descripción legible

// Salida (éxito)
{ ok: true, tx_hash: string, saldo_usd: number, recibo: {...} }
// Salida (fondos insuficientes / no autorizado)
{ ok: false, error: "saldo_insuficiente" | "no_autorizado" | ... }
```

> En modo **smartdolar** esto pega al riel real (sandbox simula, prod mueve USDC sobre Base).
> Para sandbox en vivo: deja tu endpoint en el post del Hackathon y te lo conectamos. 🦾

---

## Gotchas (aprendidos a los golpes en SmartDolar)

- **WebSocket saliente en Cloudflare Workers se abre con `https://`, NO `wss://`** (para voz/Gemini Live).
- **Ledger de doble registro > un campo `balance`.** Invariante `Σ = 0` te deja auditar y cuadrar.
- **El agente "amable" inventa compras.** Sin la regla anti-alucinación, confirma reservas que no pasaron.
- **Idempotencia real:** guarda `order_id`; si llega repetido, devuelve el mismo recibo, no cobres otra vez.

---

## Pruebas (modo mock, sin gastar nada)

```bash
# 1. Catálogo
curl localhost:3000/api/catalogo

# 2. Comprar sin saldo suficiente → debe fallar limpio
# 3. Comprar dentro de límites → { ok:true, tx_hash, saldo_usd }
curl -X POST localhost:3000/api/comprar \
  -H 'content-type: application/json' \
  -d '{"token":"demo","item_id":"item-1","cantidad":1}'

# 4. Pídele al agente por chat: "cómprame el item-1" → debe llamar la tool y devolver tx_hash
```

Demo lista: el agente compra, el saldo baja, y NUNCA confirma sin `tx_hash`.

---

*Agent-Commerce Kit — extraído de SmartDolar (el puente Web3→compras para SaaS agénticas).
Tu agente ya razona y ejecuta; con esto, también transacciona.*
