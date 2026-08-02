import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import { Product, ActionLog } from './models/index.js';
import dotenv from 'dotenv';

dotenv.config();

// 1. Fix: Explicitly pass the API key object to satisfy TypeScript
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

// 2. Fix: Strongly type the tools using the SDK's FunctionDeclaration and Type enum
const checkCurrentStockTool: FunctionDeclaration = {
  name: 'check_current_stock',
  description: 'Query the MongoDB database for real-time inventory of a specific SKU.',
  parametersJsonSchema: {
    type: Type.OBJECT,
    properties: {
      sku_number: {
        type: Type.STRING,
        description: 'The product ID to check, e.g., SKU-101',
      },
    },
    required: ['sku_number'],
  },
};

const draftPurchaseOrderTool: FunctionDeclaration = {
  name: 'draft_purchase_order',
  description: 'Creates a pending action log to reorder stock. This stages the order for human approval.',
  parametersJsonSchema: {
    type: Type.OBJECT,
    properties: {
      product_id: { type: Type.STRING, description: 'The product ID to order.' },
      quantity: { type: Type.INTEGER, description: 'Amount of units to order.' },
      supplier_id: { type: Type.STRING, description: 'The ID of the supplier.' },
    },
    required: ['product_id', 'quantity', 'supplier_id'],
  },
};

const searchSupplierContractsTool: FunctionDeclaration = {
  name: 'search_supplier_contracts',
  description: 'Searches legal supplier contracts for compliance rules, lead times, and penalties.',
  parametersJsonSchema: {
    type: Type.OBJECT,
    properties: {
      supplier_id: { type: Type.STRING, description: 'The supplier ID to search.' },
    },
    required: ['supplier_id'],
  },
};

// Initialize a stateful chat session to manage conversational memory automatically
const chat = ai.chats.create({
  model: 'gemini-2.5-flash',
  config: {
    systemInstruction: "You are an enterprise Supply Chain Agent. You must only recommend actions based on the tools provided. If an item is low in stock, you proactively suggest drafting a purchase order.",
    tools: [{ functionDeclarations: [checkCurrentStockTool, draftPurchaseOrderTool, searchSupplierContractsTool] }]
  }
});

// 3. Execution Logic
export const processAgentQuery = async (userPrompt: string) => {
  try {
    // Send the prompt to the stateful chat
    let response = await chat.sendMessage({ message: userPrompt });

    // 4. Fix: Safely check for function calls on the robust chat response object
    if (response.functionCalls && response.functionCalls.length > 0) {
      const call = response.functionCalls[0];
      const callName = call.name;
      const callArgs = call.args as Record<string, any>; // Cast for TS safety
      let apiResponse;

      console.log(`[Agent Action] Tool called: ${callName}`, callArgs);

      if (callName === 'check_current_stock') {
        const product = await Product.findOne({ product_id: callArgs.sku_number }).exec();
        apiResponse = product
          ? { current_stock: product.current_stock, reorder_threshold: product.reorder_threshold, supplier_id: product.primary_supplier_id }
          : { error: "SKU not found in database." };
      }
      else if (callName === 'draft_purchase_order') {
        const { product_id, quantity, supplier_id } = callArgs;
        const order_id = `PO-${Date.now()}`;

        await ActionLog.create({
          order_id,
          product_id,
          quantity,
          status: "Staged by AI" // Critical for Human-in-the-Loop governance
        });

        apiResponse = { status: "Success", order_id, message: "Awaiting human approval." };
      }
      else if (callName === 'search_supplier_contracts') {
        // Simulated Document Retrieval (RAG)
        const contracts: Record<string, string> = {
          "SUP-001": "Global Tech Components Agreement: Minimum order quantity: 50 units. Standard lead time: 14 days. Penalty for delayed payment: 2% compounding. High risk of delay during Q3.",
          "SUP-002": "Rapid Parts Inc Agreement: No minimum order quantity. Expedited lead time: 5 days. Urgent restock surcharge applies."
        };

        const contractText = contracts[callArgs.supplier_id] || "No contract found for this supplier. Proceed with caution.";
        apiResponse = { supplier_id: callArgs.supplier_id, retrieved_contract_terms: contractText };
      }

      // Feed the database execution result back to Gemini so it can answer the user
      response = await chat.sendMessage({
        message: [{
          functionResponse: {
            name: callName,
            response: apiResponse
          }
        }]
      });

      return {
        text: response.text || "Database action executed.",
        toolUsed: callName,
        toolData: apiResponse
      };
    }

    // Standard text response if no tools were required
    return {
      text: response.text || "No response generated.",
      toolUsed: null,
      toolData: null
    };

  } catch (error) {
    console.error("AI Processing Error:", error);
    return { text: "System encountered an error processing the request.", toolUsed: null, toolData: null };
  }
};