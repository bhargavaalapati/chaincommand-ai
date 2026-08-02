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
      // 1. Fetch tools dynamically from the MCP Server
      const toolListResult = await mcpClient.listTools();
      const geminiTools = mapMcpToGeminiTools(toolListResult.tools);

      agentChat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: "You are an enterprise Supply Chain Agent. You must only recommend actions based on the tools provided. If an item is low in stock, proactively suggest drafting a purchase order. Do not guess contract terms, always use the tool.",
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