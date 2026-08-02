# ChainCommand AI 📦🤖

> **Theme 1: Smart Automation** - An autonomous, context-aware AI agent that monitors inventory, predicts supply chain disruptions, and drafts purchase orders in real-time.

```mermaid
flowchart TD
    %% Styling
    classDef frontend fill:#1e3a8a,stroke:#60a5fa,stroke-width:2px,color:#fff
    classDef backend fill:#0f172a,stroke:#94a3b8,stroke-width:2px,color:#fff
    classDef database fill:#064e3b,stroke:#34d399,stroke-width:2px,color:#fff
    classDef external fill:#4c1d95,stroke:#a78bfa,stroke-width:2px,color:#fff
    classDef mcp fill:#7c2d12,stroke:#fb923c,stroke-width:2px,color:#fff

    subgraph UserLayer [User Layer]
        U(["User / Operations Manager"])
    end

    subgraph FrontendApp [Frontend]
        UI["Command Center UI (Tailwind)"]:::frontend
        LF[("LocalForage (Session Storage)")]:::frontend
    end

    subgraph BackendServer [Backend]
        API["Express REST API"]:::backend
        AI["Agent Orchestrator (Google GenAI)"]:::backend
        MCP["MCP Server / Tool Router"]:::mcp
        
        subgraph Tools [MCP Operational Tools]
            T1("Search Contracts"):::mcp
            T2("Scan Low Stock"):::mcp
            T3("Assess Risk"):::mcp
            T4("Draft Purchase Order"):::mcp
        end
    end

    subgraph DataLayer [Data & AI Services]
        Gemini["Google Gemini 2.5 Flash (LLM)"]:::external
        Pinecone[("Pinecone Vector DB (RAG)")]:::database
        MongoDB[("MongoDB Cluster (Orders)")]:::database
    end

    %% Flow
    U -- "Natural Language Query / Approval" --> UI
    UI -- "Fetches Chat History" --> LF
    UI -- "POST /api/chat" --> API
    
    API -- "Formats Prompt" --> AI
    AI -- "Sends Prompt & Tools" --> Gemini
    Gemini -- "Returns Tool Call" --> AI
    AI -- "Routes Execution" --> MCP
    
    MCP -- "search_supplier_contracts" --> T1
    MCP -- "scan_all_low_stock_items" --> T2
    MCP -- "assess_supplier_risk" --> T3
    MCP -- "draft_purchase_order" --> T4
    
    T1 -- "Vector Search" --> Pinecone
    T2 -- "Query Thresholds" --> MongoDB
    T3 -- "Read Supplier Status" --> MongoDB
    T4 -- "Insert Pending PO" --> MongoDB
    
    MCP -- "Returns Tool Result" --> AI
    AI -- "Appends Result" --> Gemini
    Gemini -- "Final Text Response" --> AI
    AI -- "JSON Response" --> API
    API -- "Streams to Client" --> UI
```

## 🚨 The Problem

Modern supply chains and warehouse operations are highly reactive and crippled by siloed data.

Traditional inventory systems rely on rigid, rule-based automation and manual demand forecasting, meaning they cannot dynamically adapt to real-time disruptions like sudden demand spikes, supplier delays, or logistical bottlenecks.

For SMEs, this leads to massive capital tied up in overstock or devastating revenue losses from stockouts.

Enterprise solutions (like Manhattan Active or Oracle AI) are massively expensive and take months to deploy, while traditional ERPs are passive-waiting for a human to notice a red flashing light.

## 💡 The AI Solution

ChainCommand AI is a **Domain-Specific Autonomous Supply Chain Agent**. Instead of a passive dashboard, this agent actively observes real-time data, reasons through constraints, and takes action.

By leveraging Context Engineering and the open-source **Model Context Protocol (MCP)**, the agent connects directly to our warehouse database.

A warehouse manager can ask, _"What is the impact of the current port delay on our Q3 inventory?"_ The agent will query the database, identify the stock at risk, and autonomously propose purchase orders for alternative local suppliers to bridge the gap.

## 📊 Real-World Impact (Measurable ROI)

1. **Cost Reduction:** Optimizes stock levels and minimizes carrying costs, stopping the cash bleed on excess inventory.

2. **Resilience:** Shifts operations from reactive panic to proactive risk management, responding to supply disruptions in minutes instead of days.

3. **Productivity:** Eliminates manual spreadsheet crunching, allowing human workers to focus on strategic decisions while the agent handles the execution pipeline.

## 🛡️ The "Killer" Innovation: Human-in-the-Loop (HITL) Execution

In real-world enterprise AI, security is paramount. If an agent has the power to spend money (reorder stock), it is a massive security risk if left unchecked.

ChainCommand utilizes a **Human-in-the-Loop (HITL) protocol**. When the agent decides to reorder inventory, it stages the action and halts, rendering a UI component: _"Agent recommends reordering 500 units of SKU-123 from Supplier B to prevent stockout. [Approve] / [Reject]"_. This demonstrates enterprise-grade AI safety at the protocol layer.

## 🧪 Test it Yourself! (Sample Prompts for Judges)

Copy and paste these prompts into the Command Center to test the autonomous agent and see the 8 MCP tools + RAG in action:

**1. The "Ultimate Demo" (Multi-Tool Execution & HITL):**
> _"Do a full warehouse scan and identify all at-risk SKUs. Then assess the risk of our supplier SUP-002 and for the most urgent item, draft a purchase order from the safest available supplier."_

**2. Legal RAG & Contract Query:**
> _"What are the contract terms and minimum order quantity for SUP-001? Are there any penalties for late delivery?"_

**3. Inventory & Threshold Adjustment:**
> _"Check the current stock of SKU-105. Since demand is spiking, update its reorder threshold to 40 units."_

**4. Pipeline Tracking:**
> _"Get the order pipeline for SUP-003 and tell me the status of any pending shipments."_

## 🛠️ Technical Architecture

- **Frontend:** Next.js with Tailwind CSS (Deployed on Vercel).

- **Backend Host:** Node.js with Express acting as the MCP Client (Deployed on Render).

- **Database (Application State):** MongoDB managing CRUD operations for our Inventory, Supplier, and Action Log schemas.

- **Database (Vector/RAG):** Pinecone holding supplier contract embeddings to guarantee zero hallucinations.

- **AI Orchestration:** Google Gemini 2.5 Flash interacting via standardized JSON-RPC messages through MCP with dynamic agentic loops.

## 🚀 Local Setup

1. Clone the repository: `git clone https://github.com/YOUR_USERNAME/chaincommand-ai.git`

2. Install frontend dependencies: `cd frontend && npm install`

3. Install backend dependencies: `cd ../backend && npm install`

4. Create a `.env` file in the `backend` directory with your `MONGO_URI` and `GEMINI_API_KEY`.

5. Run the seed script: `npm run seed` (Requires setting up the script in package.json)

6. Start both development servers and begin automating your supply chain.

### Dockerized
---
Run the following command in your terminal from the root directory to build and orchestrate the multi-container application:

`
docker-compose up --build
`

Access the Application
Frontend UI: Navigate to http://localhost:3000

Backend API (Health Check): Navigate to http://localhost:5000/api/health

To cleanly shut down the containers and free up ports, run:

`
docker-compose down
`

---