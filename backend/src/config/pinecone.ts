import { Pinecone } from '@pinecone-database/pinecone';
import dotenv from 'dotenv';

dotenv.config();

// Ensure the API key is provided
if (!process.env.PINECONE_API_KEY) {
  console.warn("WARNING: PINECONE_API_KEY is not set in environment variables.");
}

export const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY || 'dummy-key-for-now',
});

export const PINECONE_INDEX_NAME = process.env.PINECONE_INDEX_NAME || 'chaincommand-contracts';

export const getPineconeIndex = () => {
  return pinecone.Index(PINECONE_INDEX_NAME);
};
