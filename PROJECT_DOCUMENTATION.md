# ChainCommand AI — Project Guide

## 1. Problem Statement (PS)

Warehouse and supply-chain teams often work across disconnected inventory records, supplier data, contracts, and purchase-order trackers. This makes operations reactive: people notice low stock late, search contracts manually, compare suppliers under pressure, and then create orders by hand.

The result can be stockouts, excess inventory, delayed responses to supplier risk, and time lost moving information between systems. Large enterprise platforms can address some of this, but are often costly and slow to deploy for small and medium-sized teams.

## 2. Solution

ChainCommand AI is a conversational supply-chain operations assistant. A user asks a question in plain English, such as “scan the warehouse for low stock” or “assess supplier SUP-002,” and the agent chooses the relevant operational tools to retrieve live application data, contract context, and order status.

When a restock is needed, the system **stages** a purchase order instead of automatically placing it. A human must approve the order in the Command Center before its status changes. This keeps the AI useful for analysis and preparation while leaving spending decisions under human control.

## 3. What We Built

The application currently provides:

- A landing page that explains the product value and links to the Command Center.
- A responsive chat-based Command Center with prompt suggestions, tool-activity feedback, conversation history, and request timeouts.
- Persistent client-side chat sessions and approval/dismissal UI state using browser storage.
- An Express API for chat, health checks, MCP connectivity, and purchase-order approval.
- A Gemini 2.5 Flash agent that can run multiple tools in one request before writing a final answer.
- Eight MCP tools for stock, supplier, contract, threshold, shipment, and order-lifecycle work.
- MongoDB models for products, suppliers, purchase-order action logs, and contracts.
- Pinecone-backed retrieval of supplier-contract text using Gemini embeddings.
- Docker configuration to run the frontend and backend as separate containers.

## 4. Full App Walkthrough

### A. Open the application

1. The user visits the landing page at `/`.
2. The page explains the workflow: **Ask → Assess → Approve**.
3. Selecting **Launch Console** opens `/command-center`.

### B. Ask an operational question

1. The Command Center accepts a natural-language prompt (up to 500 characters).
2. The frontend removes basic HTML/control characters, adds the message to the active chat, and sends it to `POST /api/chat`.
3. The backend passes the prompt to the AI agent.

Example prompts:

- `Scan all low-stock items`
- `Assess risk of SUP-002`
- `What are the terms and minimum order quantity for SUP-001?`
- `Show pending orders`
- `Receive 50 units for SKU-105 and close PO-...`

### C. Agent reasoning and tool use

1. On its first request, the backend connects an MCP client to its MCP server through an in-memory transport and asks the server which tools are available.
2. It converts the MCP tool schemas into Gemini function declarations.
3. Gemini selects one or more tools based on the user’s question.
4. The backend executes each requested tool, returns structured data to Gemini, and repeats this loop until the model has no more tool calls.
5. Gemini produces the final, plain-language answer. The API also returns the tool names and their data for the UI.

This lets a single request combine, for example, a low-stock scan, supplier-risk assessment, contract lookup, and purchase-order draft.

### D. Display the result

The Command Center shows the answer plus the tools that ran. It can render retrieved contract text and highlights a staged purchase order with an approval panel. Chat sessions and action-panel state are stored locally in the browser using LocalForage; operational records remain in MongoDB.

### E. Human approval and order lifecycle

1. `draft_purchase_order` creates an `ActionLog` record with status **Staged by AI**.
2. The user selects **Approve Order** in the UI.
3. The frontend calls `PUT /api/orders/:orderId/approve`.
4. The backend changes the order status to **Approved by Human** in MongoDB.
5. When stock arrives, `receive_stock_shipment` raises inventory and can mark an approved order as **Executed**.

The intended lifecycle is:

```text
AI stages order → Human approves → Shipment arrives → Order is executed
```

## 5. MCP Tool Inventory

| Tool | What it does | Data source / effect |
| --- | --- | --- |
| `get_current_stock` | Gets stock, threshold, and primary supplier for one SKU. | Reads MongoDB `Product`. |
| `scan_all_low_stock_items` | Finds SKUs at or below their reorder threshold and sorts them by urgency. | Reads MongoDB `Product`. |
| `search_supplier_contracts` | Retrieves the most relevant supplier-contract passages. | Creates a Gemini embedding and queries Pinecone. |
| `assess_supplier_risk` | Combines supplier risk score and lead time with retrieved contract context. | Reads MongoDB `Supplier` and queries Pinecone. |
| `draft_purchase_order` | Creates an AI-staged purchase-order action. | Writes MongoDB `ActionLog`. |
| `get_order_pipeline` | Lists recent orders, optionally filtered by lifecycle status. | Reads MongoDB `ActionLog`. |
| `update_reorder_threshold` | Changes a SKU’s threshold after the agent confirms the requested change. | Updates MongoDB `Product`. |
| `receive_stock_shipment` | Increases inventory and can close an approved order. | Updates `Product` and optionally `ActionLog`. |

## 6. Architecture

```mermaid
flowchart LR
  U[Operations user] --> F[Next.js Command Center]
  F -->|POST /api/chat| API[Express API]
  API --> A[Gemini agent loop]
  A <--> MCP[MCP tools]
  MCP <--> M[(MongoDB)]
  MCP <--> P[(Pinecone contract index)]
  A -->|answer + tool data| API
  API --> F
  F -->|approve order| API
  API --> M
```

There is also an SSE MCP endpoint (`GET /mcp` and `POST /mcp/messages`) for MCP connectivity. The agent’s own tool calls use the in-memory client/server connection inside the backend process.

## 7. Tech Stack and Why It Fits

| Layer | Technology | Justification |
| --- | --- | --- |
| Web UI | Next.js 16, React 19, TypeScript | Component-based UI, routing, and type safety for a responsive operations console. |
| Styling | Tailwind CSS, shadcn/Radix utilities, Lucide icons | Fast, consistent interface construction with accessible primitives and clear visual status cues. |
| Client persistence | LocalForage | Keeps chat history and temporary approval UI state available across browser refreshes without building a separate session service. |
| API | Node.js, Express 5, TypeScript | Lightweight HTTP API suitable for chat requests, approvals, and service integration. |
| Agent model | Google Gemini 2.5 Flash via `@google/genai` | Supports fast natural-language responses, embeddings, and function calling for the agent loop. |
| Tool protocol | Model Context Protocol (MCP) SDK | Gives the model a standardized, extensible interface to operational capabilities rather than hard-coded prompt-only behavior. |
| Operational database | MongoDB with Mongoose | Flexible document models for products, suppliers, and order-action records. |
| Retrieval / RAG | Pinecone + Gemini embeddings | Makes supplier-contract passages retrievable at answer time, helping ground recommendations in stored contract text. |
| Deployment | Docker / Docker Compose | Provides a repeatable way to run frontend and backend services together. |

## 8. Key Innovations and Differentiators

### Tool-using domain agent

This is more than a chat interface over static text. The agent can inspect inventory, query contracts, assess suppliers, change thresholds, and record received stock through specialized MCP tools.

### Multi-step operational workflow

The backend supports an agentic loop: after one tool returns data, Gemini can decide to call another tool before responding. That enables end-to-end scenarios rather than a single database lookup.

### Retrieval-grounded contract intelligence

Supplier contract content is embedded into Pinecone and retrieved for relevant queries. This gives the agent factual contract context such as MOQ, lead time, pricing, or penalties instead of relying only on model memory.

### Human-in-the-loop (HITL) control

Purchase orders are staged first and require explicit UI approval. This is the most important governance feature because purchase decisions have real financial impact.

### Closed-loop inventory handling

The design supports the full sequence from detecting risk, to staging and approving an order, to recording receipt and marking the order executed.

## 9. How to Explain It to a Friend

### 30-second version

“ChainCommand AI is like a chat assistant for a warehouse manager. Instead of searching spreadsheets and supplier contracts manually, you ask it what is low in stock or which supplier is safest. It checks the inventory and contract data, recommends the next move, and can draft a purchase order. It never spends money automatically—the manager has to approve the order.”

### Slightly more technical version

“The frontend is a Next.js chat console. A Node/Express backend sends each question to Gemini, which uses MCP tools to query MongoDB for live stock and supplier data and Pinecone for contract text. The model can make multiple tool calls in one conversation turn. Any purchase order is saved as ‘Staged by AI’ and must be approved by a human before it moves forward.”

### Good demo story

1. Ask the app to scan all low-stock items.
2. Ask it to assess the risk of the supplier tied to the most urgent SKU.
3. Ask it to retrieve that supplier’s contract terms.
4. Ask it to draft a purchase order from the safest suitable supplier.
5. Show that the order is staged rather than automatically executed.
6. Approve the order and explain that shipment receipt later updates inventory and closes the lifecycle.

## 10. Current Limitations

This repository is a strong prototype/demo foundation, but several production concerns remain:

- **No authentication or user roles:** the API does not identify who can read data or approve orders.
- **No authorization or audit identity:** approval changes an order status but does not record the approver, reason, or approval timestamp beyond Mongoose’s general timestamps.
- **Approval does not transmit a real supplier order:** it changes the MongoDB status; no supplier/ERP/email integration is implemented.
- **Demo contract data:** `embed_contracts.ts` contains two hard-coded sample contracts, so the RAG corpus is not yet an ingestion pipeline for real contract documents.
- **No predictive forecasting:** current risk detection is threshold-based. The product vision mentions forecasting/disruption awareness, but demand forecasting, port feeds, and live logistics integrations are not implemented here.
- **Supplier is not persisted on the order record:** the draft tool accepts `supplier_id`, but the current `ActionLog` schema does not store it. This should be fixed before real purchasing workflows.
- **Global in-memory chat:** the backend shares one `agentChat` object rather than isolating conversation history per user/session. It is unsuitable for multiple users and does not persist across restarts.
- **Mutable tools need stronger confirmation:** the system instruction asks the agent to confirm threshold updates, but that is prompt-level guidance, not a server-enforced approval workflow.
- **Validation and resilience are limited:** numeric quantities are not comprehensively validated, and there are no rate limits, retries, background jobs, queues, or idempotency keys.
- **Single shared MCP SSE transport:** the exposed MCP transport is held in one global variable, which is not designed for concurrent client connections.
- **Security hardening is incomplete:** secrets are environment variables, but there is no secrets manager, request authentication, database tenancy, structured audit logging, or production monitoring.
- **No automated test suite is present:** behavior should be covered with unit, integration, and end-to-end tests before production use.

## 11. Future Scope

### High-priority production work

1. Add sign-in, role-based access control, and an immutable audit trail for every tool call and approval.
2. Store supplier, price, currency, delivery location, approver, and approval metadata on each purchase order.
3. Enforce confirmation/approval server-side for every state-changing tool, not only in model instructions or the UI.
4. Add robust request validation, idempotency, rate limits, error handling, and observability.
5. Make agent sessions user-scoped and persistent; avoid global chat state.

### Business integrations

1. Connect to an ERP/WMS, supplier APIs, email/EDI, and shipment carriers.
2. Ingest real contracts from PDF, DOCX, or storage systems with chunking, metadata, versioning, access control, and re-indexing.
3. Synchronize real-time inventory, open POs, demand, and supplier performance data.
4. Send alerts through email, Slack, or Teams for critical inventory events and pending approvals.

### Intelligence improvements

1. Add demand forecasting, safety-stock optimization, seasonal trends, and disruption signals.
2. Rank supplier choices using price, lead time, MOQ, quality, location, carbon footprint, and contract constraints.
3. Add simulations: “What happens if supplier X is delayed by seven days?”
4. Show dashboards for stock risk, savings, service levels, order aging, and recommendation confidence.

## 12. Local Run Notes

The backend needs credentials for MongoDB, Gemini, and Pinecone. Docker Compose expects:

```env
MONGO_URI=...
GEMINI_API_KEY=...
PINECONE_API_KEY=...
PINECONE_INDEX_NAME=...
```

From the repository root, run:

```bash
docker-compose up --build
```

Then open:

- Frontend: `http://localhost:3000`
- Backend health check: `http://localhost:5000/api/health`

To stop the services:

```bash
docker-compose down
```

## 13. One-Line Summary

ChainCommand AI turns supply-chain questions into grounded, tool-assisted actions—while keeping humans in control of consequential decisions.
