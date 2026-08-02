import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  product_id: { type: String, required: true, unique: true },
  sku_name: { type: String, required: true },
  current_stock: { type: Number, required: true },
  reorder_threshold: { type: Number, required: true },
  primary_supplier_id: { type: String, required: true }
}, { timestamps: true });

const supplierSchema = new mongoose.Schema({
  supplier_id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  lead_time_days: { type: Number, required: true },
  risk_score: { type: Number, required: true }
}, { timestamps: true });

const actionLogSchema = new mongoose.Schema({
  order_id: { type: String, required: true, unique: true },
  product_id: { type: String, required: true },
  quantity: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ["Staged by AI", "Approved by Human", "Executed", "Cancelled"], 
    required: true 
  }
}, { timestamps: true });

const contractSchema = new mongoose.Schema({
  supplier_id: { type: String, required: true, unique: true },
  contract_terms: { type: String, required: true }
}, { timestamps: true });

export const Product = mongoose.model('Product', productSchema);
export const Supplier = mongoose.model('Supplier', supplierSchema);
export const ActionLog = mongoose.model('ActionLog', actionLogSchema);
export const Contract = mongoose.model('Contract', contractSchema);