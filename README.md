# 🤝 Agent-Commerce Kit

> **Haz que tu SaaS sea "comprable por un agente de IA" en 3 piezas.**
> Tú construyes el servicio; el kit le pone la capa para que un agente **pague por el cliente**
> — escondiendo todo el Web3. Tu cliente ve dólares; por detrás se liquida en USDC. Tú cobras.

Extraído de **SmartDolar**, el puente que vuelve el Web3 (que casi nadie entiende) en compras
reales dentro de cualquier SaaS agéntica.

---

## ¿Qué te da?

Tres piezas, listas para tu app (Next.js App Router; adaptables a Hono/Workers):

1. **Catálogo** (`app/api/catalogo`) — qué se puede comprar.
2. **Acción comprable** (`app/api/comprar`) — el cobro pasa por el riel (patrón x402).
3. **Herramientas del agente** (`lib/agent-tools.ts` + `app/api/agente`) — tool-calling con
   memoria, autorización y **anti-alucinación** (nunca confirma sin `tx_hash`).

Más un **adaptador de riel** (`lib/rail.ts`) con dos modos:
- **mock** (default): liquida en un ledger local. Sin red, sin gasto. Para construir y demostrar.
- **smartdolar**: liquida contra el riel de SmartDolar (sandbox simula; prod mueve USDC sobre Base).

---

## Instalar

### 🧑‍💻 Si eres técnico
Copia la carpeta `skills/agent-commerce-kit` a `~/.claude/skills/agent-commerce-kit/` y reinicia
Claude Code. Luego en tu proyecto: `/agent-commerce-kit`.

O copia los archivos de `templates/` directo a tu app y ajusta el catálogo.

### 🤖 Si prefieres que Claude lo haga
Pega esto en Claude Code dentro de tu proyecto:

```
Instala el Agent-Commerce Kit: copia los templates de catálogo, acción comprable,
herramientas del agente y el adaptador de riel (modo mock), y adapta el catálogo a
lo que vendo. Déjalo corriendo y pruébalo.
```

---

## Probar (modo mock, sin gastar)

```bash
npm i ai @ai-sdk/openai zod
npm run dev
curl localhost:3000/api/catalogo
curl -X POST localhost:3000/api/comprar -H 'content-type: application/json' \
  -d '{"token":"demo","item_id":"item-1","cantidad":1}'
# → { ok:true, tx_hash:"mock_...", saldo_usd: 91 }
```

---

## Conectar a compradores reales (SmartDolar)

```
RAIL_MODE=smartdolar
SMARTDOLAR_BASE=https://smartdolar.smartpasses.workers.dev
SMARTDOLAR_MERCHANT=<tu merchant id>
```

👉 ¿Quieres una demo en vivo donde un agente le compra a TU SaaS en sandbox?
Deja en el post del Hackathon qué vende tu SaaS y te lo conectamos. 🦾

---

*Tu agente ya razona y ejecuta; con esto, también transacciona.*
