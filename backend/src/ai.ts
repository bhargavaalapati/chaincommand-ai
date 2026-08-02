import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import { Product, ActionLog } from './models/index.js';
import dotenv from 'dotenv';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

// --- TOOL DECLARATIONS ---

const checkCurrentStockTool: FunctionDeclaration = {
  name: 'check_current_stock',
  description: 'Query the MongoDB database for real-time inventory of a specific SKU.',
  parametersJsonSchema: {
    type: Type.OBJECT,
    properties: {
      sku_number: { type: Type.STRING, description: 'The product ID to check, e.g., SKU-101' },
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
      supplier_id: { type: Type.STRING, description: 'The supplier ID to search contract rules for.' },
    },
    required: ['supplier_id'],
  },
};

// --- AGENT INITIALIZATION ---

const chat = ai.chats.create({
  model: 'gemini-2.5-flash',
  config: {
    systemInstruction: "You are an enterprise Supply Chain Agent. You must only recommend actions based on the tools provided. If an item is low in stock, proactively suggest drafting a purchase order.",
    tools: [{ functionDeclarations: [checkCurrentStockTool, draftPurchaseOrderTool, searchSupplierContractsTool] }]
  }
});

// --- EXECUTION LOGIC ---

export const processAgentQuery = async (userPrompt: string) => {
  try {
    let response = await chat.sendMessage({ message: userPrompt });

    if (response.functionCalls && response.functionCalls.length > 0) {
      const call = response.functionCalls[0];
      const callName = call.name;
      const callArgs = call.args as Record<string, any>;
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
          status: "Staged by AI"
        });

        apiResponse = { status: "Success", order_id, message: "Awaiting human approval." };
      }

      else if (callName === 'search_supplier_contracts') {
        const contracts: Record<string, string> = {
          "SUP-001": "Global Tech Components Contract: Minimum order quantity: 100 units. Lead time: 14 days. Penalty for delayed payment: 2%.",
          "SUP-002": "Rapid Parts Inc Contract: Minimum order quantity: 10 units. Lead time: 5 days. Urgent restock surcharge: 5%."
        };
        const contractText = contracts[callArgs.supplier_id] || "No contract found for this supplier.";
        apiResponse = { supplier_id: callArgs.supplier_id, contract_terms: contractText };
      }

      // Feed DB execution result back to Gemini
      response = await chat.sendMessage({
        message: [{ functionResponse: { name: callName, response: apiResponse } }]
      });

      return {
        text: response.text || "Action executed successfully.",
        toolUsed: callName,
        toolData: apiResponse
      };
    }

    return { text: response.text || "No response generated.", toolUsed: null, toolData: null };

  } catch (error) {
    console.error("AI Processing Error:", error);
    return { text: "System encountered an error processing the request.", toolUsed: null, toolData: null };
  }
};