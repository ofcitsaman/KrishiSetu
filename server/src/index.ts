import express from 'express';
import cors from 'cors';
import { CONFIG } from './config/env.js';
import { getDb } from './db/index.js';
import { seedDatabase } from './db/seed.js';
import { apiRouter } from './routes/api.js';
import { MarketService } from './services/marketService.js';

const app = express();

app.use(cors({
  origin: CONFIG.CORS_ORIGINS,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// API Routes
app.use('/api', apiRouter);

// Root & Health Check
app.get('/health', async (req, res) => {
  res.json({
    status: 'HEALTHY',
    service: 'KrishiSetu API Server',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

async function startServer() {
  try {
    console.log('🔄 Initializing database...');
    await getDb();
    await seedDatabase();

    // Perform initial background sync with official Agmarknet source
    console.log('📡 Performing initial official market data sync with data.gov.in...');
    MarketService.syncOfficialMarketPrices({ state: 'Maharashtra' })
      .then(res => {
        console.log(`✅ Ingested ${res.ingestedCount} official market records. Status: ${res.health.status}`);
      })
      .catch(err => {
        console.warn('⚠️ Initial market sync notice:', err.message);
      });

    app.listen(CONFIG.PORT, () => {
      console.log(`🚀 KrishiSetu Backend Server running on http://localhost:${CONFIG.PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start KrishiSetu server:', error);
    process.exit(1);
  }
}

startServer();
