import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { processAgentQuery } from './ai.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Essential Middleware
app.use(cors());
app.use(express.json());

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'active', message: 'ChainCommand AI Agent API is running.' });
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