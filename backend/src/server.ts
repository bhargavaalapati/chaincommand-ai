import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { processAgentQuery } from './ai.js';
import { ActionLog } from './models/index.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Essential Middleware
// Strict CORS configuration
const allowedOrigins = [
  'http://localhost:3000', // Local development
  process.env.FRONTEND_URL // Your production Vercel URL (e.g., 'https://chaincommand-ai.vercel.app')
];


app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());

import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { mcpServer } from './mcp-server.js';

let transport: SSEServerTransport | null = null;

app.get('/mcp', async (req, res) => {
  transport = new SSEServerTransport('/mcp/messages', res);
  await mcpServer.connect(transport);
});

app.post('/mcp/messages', async (req, res) => {
  if (transport) {
    await transport.handlePostMessage(req, res);
  } else {
    res.status(500).send('MCP Server not initialized');
  }
});

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'active', message: 'ChainCommand AI Agent API is running.' });
});

// Human-in-the-Loop: Approve Purchase Order
app.put('/api/orders/:orderId/approve', async (req, res) => {
  try {
    const { orderId } = req.params;
    
    // Find the staged order and update its status
    const updatedOrder = await ActionLog.findOneAndUpdate(
      { order_id: orderId },
      { status: "Approved by Human" },
      { returnDocument: 'after' } // Returns the newly updated document
    );

    if (!updatedOrder) {
      return res.status(404).json({ error: "Order not found in database." });
    }

    return res.status(200).json({ success: true, order: updatedOrder });
  } catch (error) {
    console.error("Error approving PO:", error);
    return res.status(500).json({ error: "Failed to approve purchase order." });
  }
});

// AI Agent Chat Endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    const agentResponse = await processAgentQuery(prompt);
    return res.status(200).json(agentResponse);
  } catch (error) {
    console.error("Error in /api/chat route:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

// Start Server & Connect DB
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();