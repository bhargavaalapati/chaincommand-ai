# ChainCommand AI 📦🤖

> **Theme 1: Smart Automation** - An autonomous, context-aware AI agent that monitors inventory, predicts supply chain disruptions, and drafts purchase orders in real-time.

![ChainCommand Architecture](https://via.placeholder.com/1200x400.png?text=ChainCommand+AI+Architecture)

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

4. Create a `.env` file in the `backend` directory with your `MONGO_URI` and `OPENAI_API_KEY`.

5. Run the seed script: `npm run seed` (Requires setting up the script in package.json)

6. Start both development servers and begin automating your supply chain.
