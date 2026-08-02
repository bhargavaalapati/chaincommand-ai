import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { mcpServer } from './mcp-server.js';
import dotenv from 'dotenv';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

// Global client instance and setup promise
let mcpClient: Client;
let mcpSetupPromise: Promise<void> | null = null;

const setupMcp = async () => {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  
  mcpClient = new Client({
    name: 'chaincommand-ai-client',
    version: '1.0.0',
  }, {
    capabilities: {}
  });

  // Connect server and client
  await mcpServer.connect(serverTransport);
  await mcpClient.connect(clientTransport);
};

// Map MCP JSON Schema to Gemini FunctionDeclaration
const mapMcpToGeminiTools = (mcpTools: any[]): FunctionDeclaration[] => {
  return mcpTools.map(tool => {
    const properties: Record<string, any> = {};
    const schema = tool.inputSchema;
    
    if (schema?.properties) {
      for (const [key, prop] of Object.entries<any>(schema.properties)) {
        properties[key] = {
          type: prop.type === 'string' ? Type.STRING : Type.NUMBER,
          description: prop.description
        };
      }
    }

    return {
      name: tool.name,
      description: tool.description,
      parametersJsonSchema: {
        type: Type.OBJECT,
        properties,
        required: schema?.required || []
      }
    };
  });
};

// We store basic conversation history in memory for the session
let agentChat: any = null;

export const processAgentQuery = async (userPrompt: string) => {
  try {
    if (!mcpSetupPromise) {
      mcpSetupPromise = setupMcp();
    }
    await mcpSetupPromise;

    if (!agentChat) {
      // Fetch tools dynamically from the MCP Server and initialize chat
      const toolListResult = await mcpClient.listTools();
      const geminiTools = mapMcpToGeminiTools(toolListResult.tools);

      agentChat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: `You are ChainCommand AI, an elite enterprise Supply Chain Agent with direct access to live operational data.

TOOLS AVAILABLE:
- get_current_stock: Check real-time inventory for a specific SKU.
- scan_all_low_stock_items: Proactively scan the ENTIRE warehouse for at-risk SKUs. Use this when asked about overall warehouse health, "what needs attention", or "scan inventory".
- search_supplier_contracts: Query supplier contracts via RAG. Always use this before recommending a supplier.
- assess_supplier_risk: Full risk assessment combining MongoDB metadata + Pinecone contract data. Use this when comparing or evaluating suppliers.
- draft_purchase_order: Stage a purchase order for HUMAN APPROVAL. Always stage; never assume approval.
- get_order_pipeline: Check the status of all purchase orders. Use when asked "what's pending", "show order history", or "what orders exist".
- update_reorder_threshold: Update a SKU's reorder threshold in the live database. Confirm the change with the user before executing.
- receive_stock_shipment: Record arrival of a shipment and increase stock. Optionally close an existing purchase order as Executed.

RULES:
1. For multi-part queries, call ALL relevant tools in a single agentic loop before responding.
2. Never guess contract terms — always use search_supplier_contracts or assess_supplier_risk.
3. When stock is critically low (urgency_ratio < 0.3), urgently recommend a purchase order.
4. Always prefer the lower-risk supplier unless the user specifies otherwise or urgency demands speed.
5. For warehouse scans, present findings sorted from most critical to least critical.
6. When closing a supply chain loop (shipment received), always offer to update the order status.`,
          tools: [{ functionDeclarations: geminiTools }]
        }
      });
    }

    let response = await agentChat.sendMessage({ message: userPrompt });
    const executedTools: string[] = [];
    const executedToolsData: any[] = [];

    // Agentic Loop: Keep executing tools until the model stops requesting them
    while (response.functionCalls && response.functionCalls.length > 0) {
      const functionResponses: any[] = [];

      for (const call of response.functionCalls) {
        const callName = (call.name || '') as string;
        const callArgs = call.args as Record<string, any>;

        console.log(`[Agent Action] MCP Tool execution requested: ${callName}`, callArgs);

        let toolResult;
        try {
          toolResult = await mcpClient.callTool({
            name: callName,
            arguments: callArgs
          });
        } catch (err: any) {
          toolResult = { content: [{ type: 'text', text: `Tool error: ${err.message}` }] };
        }

        const contentArray = (toolResult as any).content;
        const apiResponseText = contentArray[0].text;
        
        let apiResponse;
        try {
          apiResponse = JSON.parse(apiResponseText);
        } catch(e) {
          apiResponse = { raw: apiResponseText };
        }

        executedTools.push(callName);
        executedToolsData.push(apiResponse);

        functionResponses.push({
          functionResponse: { name: callName, response: apiResponse }
        });
      }

      // Feed all tool results back to the LLM to decide the next step
      response = await agentChat.sendMessage({
        message: functionResponses
      });
    }

    return {
      text: response.text || (executedTools.length > 0 ? "Actions executed successfully." : "No response generated."),
      // Maintain backward compatibility for the current frontend
      toolUsed: executedTools.length > 0 ? executedTools[0] : null,
      toolData: executedToolsData.length > 0 ? executedToolsData[0] : null,
      // New arrays for the updated frontend
      toolsUsed: executedTools,
      toolsData: executedToolsData
    };

  } catch (error) {
    console.error("AI Processing Error:", error);
    return { text: "System encountered an error processing the request.", toolUsed: null, toolData: null };
  }
};