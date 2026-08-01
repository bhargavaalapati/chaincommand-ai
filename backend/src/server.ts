import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Server & DB
const startServer = async () => {
  await connectDB();
  
  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'active', message: 'ChainCommand AI Agent API is running.' });
  });

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();