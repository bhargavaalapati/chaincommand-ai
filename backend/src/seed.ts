import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { Product, Supplier } from './models/index.js';

dotenv.config();

const seedDatabase = async () => {
  await connectDB();

  try {
    // Clear existing collections
    await Product.deleteMany({});
    await Supplier.deleteMany({});

    const suppliers = [
      { supplier_id: "SUP-001", name: "Global Tech Components", lead_time_days: 14, risk_score: 12 },
      { supplier_id: "SUP-002", name: "Rapid Parts Inc.", lead_time_days: 5, risk_score: 45 }
    ];

    const products = Array.from({ length: 10 }, (_, i) => ({
      product_id: `SKU-10${i}`,
      sku_name: `Industrial Microcontroller v${i}`,
      current_stock: Math.floor(Math.random() * 100),
      reorder_threshold: 50,
      primary_supplier_id: i % 2 === 0 ? "SUP-001" : "SUP-002"
    }));

    await Supplier.insertMany(suppliers);
    await Product.insertMany(products);

    console.log("Database seeded successfully with initial operational data.");
    process.exit();
  } catch (error) {
    console.error(`Error seeding database: ${(error as Error).message}`);
    process.exit(1);
  }
};

seedDatabase();