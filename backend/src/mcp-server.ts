import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { Product, ActionLog } from './models/index.js';
import { getPineconeIndex } from './config/pinecone.js';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export const mcpServer = new Server({
  name: 'chaincommand-inventory-mcp',
  version: '1.0.0',
}, {
  capabilities: {
    tools: {}
  }
});

// Define Tools
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_current_stock',
        description: 'Query the MongoDB database for real-time inventory of a specific SKU.',
        inputSchema: {
          type: 'object',
          properties: {
            sku_number: { type: 'string', description: 'The product ID to check, e.g., SKU-101' }
          },
          required: ['sku_number']
        }
      },
      {
        name: 'draft_purchase_order',
        description: 'Creates a pending action log to reorder stock. This stages the order for human approval.',
        inputSchema: {
          type: 'object',
          properties: {
            product_id: { type: 'string', description: 'The product ID to order.' },
            quantity: { type: 'number', description: 'Amount of units to order.' },
            supplier_id: { type: 'string', description: 'The ID of the supplier.' }
          },
          required: ['product_id', 'quantity', 'supplier_id']
        }
      },
      {
        name: 'search_supplier_contracts',
        description: 'Searches legal supplier contracts for compliance rules, lead times, and penalties using Vector RAG.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'The search query to match against supplier contracts (e.g. "SUP-001 lead time" or "penalties")' }
          },
          required: ['query']
        }
      }
    ]
  };
});

// Handle Tool Execution
mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  let result;

  try {
    if (name === 'get_current_stock') {
      const sku_number = args?.sku_number as string;
      const product = await Product.findOne({ product_id: sku_number }).exec();
      
      result = product
        ? { current_stock: product.current_stock, reorder_threshold: product.reorder_threshold, supplier_id: product.primary_supplier_id }
        : { error: "SKU not found in database." };
    } 
    else if (name === 'draft_purchase_order') {
      const product_id = args?.product_id as string;
      const quantity = args?.quantity as number;
      const supplier_id = args?.supplier_id as string;
      
      const order_id = `PO-${Date.now()}`;

      await ActionLog.create({
        order_id,
        product_id,
        quantity,
        status: "Staged by AI"
      });

      result = { status: "Success", order_id, message: "Awaiting human approval." };
    }
    else if (name === 'search_supplier_contracts') {
      const query = args?.query as string;
      
      // Generate embedding for query
      const response = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: query,
        config: { outputDimensionality: 768 }
      });

      const queryVector = response.embeddings?.[0]?.values;
      if (!queryVector) {
        throw new Error("Failed to generate embedding for query.");
      }

      // Query Pinecone
      const index = getPineconeIndex();
      const queryResponse = await index.query({
        vector: queryVector,
        topK: 2,
        includeMetadata: true
      });

      if (queryResponse.matches.length > 0) {
        result = {
          matches: queryResponse.matches.map(match => ({
            supplier_id: match.metadata?.supplier_id,
            content: match.metadata?.content,
            score: match.score
          }))
        };
      } else {
        result = { error: "No relevant contract terms found." };
      }
    }
    else {
      throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [{ type: 'text', text: JSON.stringify(result) }]
    };
  } catch (error: any) {
    console.error(`Error executing tool ${name}:`, error);
    return {
      isError: true,
      content: [{ type: 'text', text: `Error: ${error.message}` }]
    };
  }
});
