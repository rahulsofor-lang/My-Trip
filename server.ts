import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import fs from "fs";

const app = express();
const PORT = 3000;

app.use(express.json());

// Database Setup
const db = new Database("mytrip.db");

// Initialize Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    year INTEGER,
    plate TEXT,
    tank_capacity REAL,
    odometer REAL DEFAULT 0,
    consumption_gas REAL,
    consumption_ethanol REAL,
    weight_condition TEXT DEFAULT 'medium',
    observations TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS fuelings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER NOT NULL,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    km_registered REAL NOT NULL,
    fuel_type TEXT NOT NULL, -- 'gasoline' or 'ethanol'
    liters REAL NOT NULL,
    price_per_liter REAL NOT NULL,
    total_value REAL,
    station TEXT,
    km_driven REAL,
    consumption_real REAL,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
  );

  CREATE TABLE IF NOT EXISTS maintenance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    date_execution DATETIME,
    km_execution REAL,
    next_km REAL,
    next_date DATETIME,
    details TEXT,
    cost REAL,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
  );

  CREATE TABLE IF NOT EXISTS simulations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER,
    distance_km REAL,
    price_gas REAL,
    price_ethanol REAL,
    consumption_gas REAL,
    consumption_ethanol REAL,
    weight_condition TEXT,
    result_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// API Routes
app.get("/api/vehicles", (req, res) => {
  const vehicles = db.prepare("SELECT * FROM vehicles ORDER BY created_at DESC").all();
  res.json(vehicles);
});

app.post("/api/vehicles", (req, res) => {
  const { name, year, plate, tank_capacity, odometer, consumption_gas, consumption_ethanol, weight_condition, observations } = req.body;
  const info = db.prepare(`
    INSERT INTO vehicles (name, year, plate, tank_capacity, odometer, consumption_gas, consumption_ethanol, weight_condition, observations)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, year, plate, tank_capacity, odometer, consumption_gas, consumption_ethanol, weight_condition, observations);
  res.json({ id: info.lastInsertRowid });
});

app.get("/api/vehicles/:id/fuelings", (req, res) => {
  const fuelings = db.prepare("SELECT * FROM fuelings WHERE vehicle_id = ? ORDER BY date DESC").all(req.params.id);
  res.json(fuelings);
});

app.post("/api/fuelings", (req, res) => {
  const { vehicle_id, date, km_registered, fuel_type, liters, price_per_liter, total_value, station } = req.body;
  
  // Calculate km_driven and consumption_real
  const lastFueling = db.prepare("SELECT km_registered FROM fuelings WHERE vehicle_id = ? ORDER BY km_registered DESC LIMIT 1").get(vehicle_id);
  
  let km_driven = 0;
  let consumption_real = 0;
  
  if (lastFueling) {
    km_driven = km_registered - lastFueling.km_registered;
    if (km_driven > 0) {
      consumption_real = km_driven / liters;
    }
  }

  const info = db.prepare(`
    INSERT INTO fuelings (vehicle_id, date, km_registered, fuel_type, liters, price_per_liter, total_value, station, km_driven, consumption_real)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(vehicle_id, date, km_registered, fuel_type, liters, price_per_liter, total_value, station, km_driven, consumption_real);

  // Update vehicle odometer
  db.prepare("UPDATE vehicles SET odometer = ? WHERE id = ?").run(km_registered, vehicle_id);

  res.json({ id: info.lastInsertRowid, km_driven, consumption_real });
});

app.get("/api/vehicles/:id/maintenance", (req, res) => {
  const maintenance = db.prepare("SELECT * FROM maintenance WHERE vehicle_id = ? ORDER BY date_execution DESC").all(req.params.id);
  res.json(maintenance);
});

app.post("/api/maintenance", (req, res) => {
  const { vehicle_id, type, date_execution, km_execution, next_km, next_date, details, cost } = req.body;
  const info = db.prepare(`
    INSERT INTO maintenance (vehicle_id, type, date_execution, km_execution, next_km, next_date, details, cost)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(vehicle_id, type, date_execution, km_execution, next_km, next_date, details, cost);
  res.json({ id: info.lastInsertRowid });
});

app.get("/api/stats/:vehicleId", (req, res) => {
  const { vehicleId } = req.params;
  const avgGas = db.prepare("SELECT AVG(consumption_real) as avg FROM fuelings WHERE vehicle_id = ? AND fuel_type = 'gasoline' AND consumption_real > 0").get(vehicleId);
  const avgEthanol = db.prepare("SELECT AVG(consumption_real) as avg FROM fuelings WHERE vehicle_id = ? AND fuel_type = 'ethanol' AND consumption_real > 0").get(vehicleId);
  
  res.json({
    avgGas: avgGas.avg || 0,
    avgEthanol: avgEthanol.avg || 0
  });
});

app.delete("/api/vehicles/:id/history", (req, res) => {
  const { id } = req.params;
  db.prepare("DELETE FROM fuelings WHERE vehicle_id = ?").run(id);
  db.prepare("DELETE FROM maintenance WHERE vehicle_id = ?").run(id);
  res.json({ success: true });
});

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
