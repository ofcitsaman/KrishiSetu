import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverDir = path.resolve(__dirname, '..', '..');

// Load secrets from server/.env regardless of whether the process starts at the
// repository root or from the server workspace. Existing process variables win.
dotenv.config({ path: path.resolve(serverDir, '.env') });

const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const CONFIG = {
  PORT: parseInt(process.env.PORT || '4000', 10),
  CORS_ORIGINS: corsOrigins,
  DATA_GOV_IN_API_KEY: process.env.DATA_GOV_IN_API_KEY || '',
  DATA_GOV_IN_RESOURCE_ID: process.env.DATA_GOV_IN_RESOURCE_ID || '9ef84268-d588-465a-a308-a864a43d0070',
  OSRM_ROUTING_URL: process.env.OSRM_ROUTING_URL || 'http://router.project-osrm.org/route/v1/driving',
  OPEN_METEO_URL: process.env.OPEN_METEO_URL || 'https://api.open-meteo.com/v1/forecast',
  MSAMB_PORTAL_URL: 'https://www.msamb.com/ApmcDetail/APMCPriceInformation',
  ENAM_PORTAL_URL: 'https://enam.gov.in/',
  DB_PATH: process.env.DB_PATH
    ? path.resolve(serverDir, process.env.DB_PATH)
    : path.resolve(serverDir, 'krishisetu.sqlite'),
  SERVER_DIR: serverDir,
  DEMO_MODE_ALLOWED: process.env.DEMO_MODE_ALLOWED !== 'false',
};
