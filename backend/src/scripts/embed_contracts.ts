import dotenv from 'dotenv';
import { getPineconeIndex } from '../config/pinecone.js';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

const dummyContracts = [
  {
    supplier_id: "SUP-001",
    name: "Global Tech Components",
    content: "Global Tech Components Contract. Pricing: Standard rate for microcontrollers is $5/unit. Minimum order quantity: 100 units. Lead time: 14 days standard, 7 days expedited. Penalty for delayed payment: 2% per month. Quality guarantee: Defect rate under 0.1% or full refund."
  },
  {
    supplier_id: "SUP-002",
    name: "Rapid Parts Inc.",
    content: "Rapid Parts Inc Contract. Pricing: Premium rate for fast microcontrollers is $8/unit. Minimum order quantity: 10 units. Lead time: 5 days. Urgent restock surcharge: 5% on top of base price. Liability: Maximum liability limited to order value."
  }
];

const embedAndUpsert = async () => {
  try {
    const index = getPineconeIndex();
    
    console.log("Generating embeddings for contracts...");
    
    for (const contract of dummyContracts) {
      // Generate embedding using Gemini
      const response = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: contract.content,
        config: { outputDimensionality: 768 }
      });

      const embedding = response.embeddings?.[0]?.values;
      
      if (!embedding) {
        throw new Error(`Failed to generate embedding for ${contract.supplier_id}`);
      }

      console.log(`Upserting ${contract.supplier_id} to Pinecone...`);
      await index.upsert({ records: [{
        id: contract.supplier_id,
        values: embedding,
        metadata: {
          supplier_id: contract.supplier_id,
          name: contract.name,
          content: contract.content
        }
      }] });
    }
    
    console.log("Successfully embedded and upserted contracts to Pinecone!");
    process.exit(0);
  } catch (error) {
    console.error("Error in embedAndUpsert:", error);
    process.exit(1);
  }
};

embedAndUpsert();
