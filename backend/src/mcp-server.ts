import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { Product, Supplier, ActionLog } from './models/index.js';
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
            query: { type: 'string', description: 'The search query to match against supplier contracts' }
          },
          required: ['query']
        }
      },
      {
        name: 'scan_all_low_stock_items',
        description: 'Proactively scans ALL products in the warehouse and returns every SKU at or below its reorder threshold. Use this for a full inventory health check. Returns items sorted from most-urgent to least-urgent.',
        inputSchema: {
          type: 'object',
          properties: {
            threshold_override: {
              type: 'number',
              description: 'Optional: Override the per-product threshold with a custom value.'
            }
          },
          required: []
        }
      },
      {
        name: 'assess_supplier_risk',
        description: 'Performs a comprehensive risk assessment on a specific supplier by combining their operational metadata (lead time, risk score) from MongoDB with their contract terms from Pinecone. Use this before choosing a supplier for a purchase order.',
        inputSchema: {
          type: 'object',
          properties: {
            supplier_id: { type: 'string', description: 'The supplier ID to assess, e.g., SUP-001 or SUP-002' }
          },
          required: ['supplier_id']
        }
      },
      {
        name: 'get_order_pipeline',
        description: 'Retrieves the current order pipeline from MongoDB, showing all purchase orders and their statuses. Use this to answer questions about pending, approved, or executed orders.',
        inputSchema: {
          type: 'object',
          properties: {
            status_filter: {
              type: 'string',
              description: 'Optional filter. One of: "Staged by AI", "Approved by Human", "Executed", "Cancelled", or "all". Defaults to "all".'
            }
          },
          required: []
        }
      },
      {
        name: 'update_reorder_threshold',
        description: 'Updates the reorder threshold for a specific SKU in the live MongoDB database. Use this when the current threshold is no longer optimal.',
        inputSchema: {
          type: 'object',
          properties: {
            sku_number: { type: 'string', description: 'The product ID to update, e.g., SKU-101' },
            new_threshold: { type: 'number', description: 'The new reorder threshold quantity.' }
          },
          required: ['sku_number', 'new_threshold']
        }
      },
      {
        name: 'receive_stock_shipment',
        description: 'Records the receipt of a shipment by increasing the current stock of a SKU. Optionally closes an associated purchase order by marking it as Executed. Use this when an ordered shipment arrives.',
        inputSchema: {
          type: 'object',
          properties: {
            sku_number: { type: 'string', description: 'The product ID receiving the shipment.' },
            quantity_received: { type: 'number', description: 'Number of units received.' },
            order_id: { type: 'string', description: 'Optional: Purchase order ID to close as Executed.' }
          },
          required: ['sku_number', 'quantity_received']
        }
      }
    ]
  };
});

mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  let result: any;

  try {
    if (name === 'get_current_stock') {
      const sku_number = args?.sku_number as string;
      const product = await Product.findOne({ product_id: sku_number }).exec();
      result = product
        ? { current_stock: product.current_stock, reorder_threshold: product.reorder_threshold, supplier_id: product.primary_supplier_id }
        : { error: 'SKU not found in database.' };
    }

    else if (name === 'draft_purchase_order') {
      const product_id = args?.product_id as string;
      const quantity = args?.quantity as number;
      const supplier_id = args?.supplier_id as string;
      const order_id = `PO-${Date.now()}`;
      await ActionLog.create({ order_id, product_id, quantity, status: 'Staged by AI' });
      result = { status: 'Success', order_id, message: 'Purchase order staged. Awaiting human approval.' };
    }

    else if (name === 'search_supplier_contracts') {
      const query = args?.query as string;
      const response = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: query,
        config: { outputDimensionality: 768 }
      });
      const queryVector = response.embeddings?.[0]?.values;
      if (!queryVector) throw new Error('Failed to generate embedding for query.');
      const index = getPineconeIndex();
      const queryResponse = await index.query({ vector: queryVector, topK: 2, includeMetadata: true });
      result = queryResponse.matches.length > 0
        ? { matches: queryResponse.matches.map(m => ({ supplier_id: m.metadata?.supplier_id, content: m.metadata?.content, score: m.score })) }
        : { error: 'No relevant contract terms found.' };
    }

    else if (name === 'scan_all_low_stock_items') {
      const threshold_override = args?.threshold_override as number | undefined;
      const allProducts = await Product.find({}).lean().exec();
      const atRisk = allProducts
        .filter(p => threshold_override != null ? p.current_stock <= threshold_override : p.current_stock <= p.reorder_threshold)
        .map(p => ({
          product_id: p.product_id,
          sku_name: p.sku_name,
          current_stock: p.current_stock,
          reorder_threshold: p.reorder_threshold,
          urgency_ratio: parseFloat((p.current_stock / p.reorder_threshold).toFixed(2)),
          supplier_id: p.primary_supplier_id,
          deficit: p.reorder_threshold - p.current_stock
        }))
        .sort((a, b) => a.urgency_ratio - b.urgency_ratio);
      result = { total_at_risk: atRisk.length, total_products_scanned: allProducts.length, items: atRisk };
    }

    else if (name === 'assess_supplier_risk') {
      const supplier_id = args?.supplier_id as string;
      const supplier = await Supplier.findOne({ supplier_id }).lean().exec();
      if (!supplier) {
        result = { error: `Supplier ${supplier_id} not found in database.` };
      } else {
        const risk_level = supplier.risk_score < 20 ? 'Low' : supplier.risk_score < 50 ? 'Medium' : 'High';
        const embedResponse = await ai.models.embedContent({
          model: 'gemini-embedding-2',
          contents: `${supplier_id} contract terms pricing lead time penalties`,
          config: { outputDimensionality: 768 }
        });
        const queryVector = embedResponse.embeddings?.[0]?.values;
        let contract_summary = 'Contract data not available in vector store.';
        if (queryVector) {
          const index = getPineconeIndex();
          const pineconeResult = await index.query({ vector: queryVector, topK: 1, includeMetadata: true });
          const topMatch = pineconeResult.matches[0];
          if (topMatch && topMatch.metadata?.supplier_id === supplier_id) {
            contract_summary = topMatch.metadata.content as string;
          }
        }
        result = {
          supplier_id: supplier.supplier_id,
          name: supplier.name,
          lead_time_days: supplier.lead_time_days,
          risk_score: supplier.risk_score,
          risk_level,
          contract_summary,
          recommendation: risk_level === 'Low'
            ? 'Preferred supplier. Suitable for large, planned orders.'
            : risk_level === 'Medium'
            ? 'Acceptable for urgent orders. Monitor for disruptions.'
            : 'High-risk supplier. Use only when no alternatives exist.'
        };
      }
    }

    else if (name === 'get_order_pipeline') {
      const status_filter = (args?.status_filter as string) || 'all';
      const validStatuses = ['Staged by AI', 'Approved by Human', 'Executed', 'Cancelled', 'all'];
      const safeFilter = validStatuses.includes(status_filter) ? status_filter : 'all';
      const query = safeFilter === 'all' ? {} : { status: safeFilter };
      const orders = await ActionLog.find(query as any).sort({ createdAt: -1 }).limit(20).lean().exec();
      result = {
        total_orders: orders.length,
        filter_applied: safeFilter,
        orders: orders.map(o => ({ order_id: o.order_id, product_id: o.product_id, quantity: o.quantity, status: o.status, created_at: o.createdAt }))
      };
    }

    else if (name === 'update_reorder_threshold') {
      const sku_number = args?.sku_number as string;
      const new_threshold = args?.new_threshold as number;
      if (new_threshold <= 0) {
        result = { error: 'Threshold must be a positive number.' };
      } else {
        const existing = await Product.findOne({ product_id: sku_number }).lean().exec();
        if (!existing) {
          result = { error: `SKU ${sku_number} not found in database.` };
        } else {
          await Product.findOneAndUpdate({ product_id: sku_number }, { reorder_threshold: new_threshold }, { returnDocument: 'after' });
          result = {
            success: true,
            product_id: sku_number,
            sku_name: existing.sku_name,
            old_threshold: existing.reorder_threshold,
            new_threshold,
            message: `Reorder threshold for ${sku_number} updated from ${existing.reorder_threshold} to ${new_threshold} units.`
          };
        }
      }
    }

    else if (name === 'receive_stock_shipment') {
      const sku_number = args?.sku_number as string;
      const quantity_received = args?.quantity_received as number;
      const order_id = args?.order_id as string | undefined;
      const existing = await Product.findOne({ product_id: sku_number }).lean().exec();
      if (!existing) {
        result = { error: `SKU ${sku_number} not found in inventory.` };
      } else {
        const old_stock = existing.current_stock;
        const updated = await Product.findOneAndUpdate(
          { product_id: sku_number },
          { $inc: { current_stock: quantity_received } },
          { returnDocument: 'after' }
        );
        let order_closed_message = 'No order ID provided.';
        if (order_id) {
          const orderUpdate = await ActionLog.findOneAndUpdate(
            { order_id, status: 'Approved by Human' },
            { status: 'Executed' },
            { returnDocument: 'after' }
          );
          order_closed_message = orderUpdate
            ? `Purchase order ${order_id} successfully marked as Executed.`
            : `Order ${order_id} not found or is not in Approved state.`;
        }
        result = {
          success: true,
          product_id: sku_number,
          sku_name: existing.sku_name,
          old_stock,
          quantity_received,
          new_stock: updated?.current_stock,
          is_above_threshold: (updated?.current_stock ?? 0) >= existing.reorder_threshold,
          order_closed: order_closed_message
        };
      }
    }

    else {
      throw new Error(`Unknown tool: ${name}`);
    }

    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  } catch (error: any) {
    console.error(`[MCP] Error executing tool ${name}:`, error);
    return { isError: true, content: [{ type: 'text', text: `Error: ${error.message}` }] };
  }
});
