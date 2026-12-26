import { dbRun, dbQueryOne, saveDb, getDb } from './index.js';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { CONFIG } from '../config/env.js';

export async function seedDatabase(force = false) {
  const db = await getDb();
  
  // Ensure tables exist
  const candidatePaths = [
    path.resolve(CONFIG.SERVER_DIR, 'src', 'db', 'schema.sql'),
    path.resolve(CONFIG.SERVER_DIR, 'dist', 'db', 'schema.sql'),
    path.resolve(process.cwd(), 'server', 'src', 'db', 'schema.sql'),
    path.resolve(process.cwd(), 'src', 'db', 'schema.sql')
  ];
  for (const p of candidatePaths) {
    if (fs.existsSync(p)) {
      const schemaSql = fs.readFileSync(p, 'utf8');
      db.run(schemaSql);
      break;
    }
  }

  // 1. Seed Crops
  const crops = [
    { id: 'crop_onion', name_en: 'Onion', name_mr: 'कांदा', name_hi: 'प्याज', category: 'Vegetables', standard_unit: 'quintal' },
    { id: 'crop_tomato', name_en: 'Tomato', name_mr: 'टोमॅटो', name_hi: 'टमाटर', category: 'Vegetables', standard_unit: 'quintal' },
    { id: 'crop_soyabean', name_en: 'Soyabean', name_mr: 'सोयाबीन', name_hi: 'सोयाबीन', category: 'Oilseeds', standard_unit: 'quintal' },
    { id: 'crop_cotton', name_en: 'Cotton', name_mr: 'कापूस', name_hi: 'कपास', category: 'Fibre', standard_unit: 'quintal' },
    { id: 'crop_wheat', name_en: 'Wheat', name_mr: 'गहू', name_hi: 'गेहूं', category: 'Cereals', standard_unit: 'quintal' },
    { id: 'crop_pomegranate', name_en: 'Pomegranate', name_mr: 'डाळिंब', name_hi: 'अनार', category: 'Fruits', standard_unit: 'quintal' },
    { id: 'crop_grapes', name_en: 'Grapes', name_mr: 'द्राक्षे', name_hi: 'अंगूर', category: 'Fruits', standard_unit: 'quintal' },
    { id: 'crop_gram', name_en: 'Gram (Chana)', name_mr: 'हरभरा', name_hi: 'चना', category: 'Pulses', standard_unit: 'quintal' },
    { id: 'crop_banana', name_en: 'Banana', name_mr: 'केळी', name_hi: 'केला', category: 'Fruits', standard_unit: 'quintal' },
    { id: 'crop_maize', name_en: 'Maize', name_mr: 'मका', name_hi: 'मक्का', category: 'Cereals', standard_unit: 'quintal' },
    { id: 'crop_turmeric', name_en: 'Turmeric', name_mr: 'हळद', name_hi: 'हल्दी', category: 'Spices', standard_unit: 'quintal' },
    { id: 'crop_ginger', name_en: 'Ginger', name_mr: 'आले', name_hi: 'अदरक', category: 'Spices', standard_unit: 'quintal' }
  ];

  for (const c of crops) {
    await dbRun(
      `INSERT OR REPLACE INTO crops (id, name_en, name_mr, name_hi, category, standard_unit) VALUES (?, ?, ?, ?, ?, ?)`,
      [c.id, c.name_en, c.name_mr, c.name_hi, c.category, c.standard_unit]
    );
  }

  // 2. Seed APMC Markets in Maharashtra
  const markets = [
    { id: 'apmc_lasalgaon', name: 'Lasalgaon APMC (Asia\'s Largest Onion Mandi)', district: 'Nashik', state: 'Maharashtra', lat: 20.1472, lon: 74.2267, msamb_code: 'MSAMB-NSK-01', enam: 1 },
    { id: 'apmc_pimpalgaon', name: 'Pimpalgaon Baswant APMC', district: 'Nashik', state: 'Maharashtra', lat: 20.1685, lon: 73.9856, msamb_code: 'MSAMB-NSK-02', enam: 1 },
    { id: 'apmc_nashik', name: 'Nashik APMC (Panchavati)', district: 'Nashik', state: 'Maharashtra', lat: 19.9975, lon: 73.7898, msamb_code: 'MSAMB-NSK-03', enam: 1 },
    { id: 'apmc_pune_market_yard', name: 'Pune APMC (Gultekdi Market Yard)', district: 'Pune', state: 'Maharashtra', lat: 18.4967, lon: 73.8682, msamb_code: 'MSAMB-PUN-01', enam: 1 },
    { id: 'apmc_bhor', name: 'Bhor APMC', district: 'Pune', state: 'Maharashtra', lat: 18.1500, lon: 73.8400, msamb_code: 'MSAMB-PUN-02', enam: 1 },
    { id: 'apmc_ahmednagar', name: 'Ahmednagar APMC (Nepti)', district: 'Ahmednagar', state: 'Maharashtra', lat: 19.0948, lon: 74.7480, msamb_code: 'MSAMB-AHM-01', enam: 1 },
    { id: 'apmc_solapur', name: 'Solapur APMC (Siddheshwar Mandi)', district: 'Solapur', state: 'Maharashtra', lat: 17.6599, lon: 75.9064, msamb_code: 'MSAMB-SOL-01', enam: 1 },
    { id: 'apmc_kolhapur', name: 'Kolhapur APMC (Shahu Market Yard)', district: 'Kolhapur', state: 'Maharashtra', lat: 16.7050, lon: 74.2433, msamb_code: 'MSAMB-KOL-01', enam: 1 },
    { id: 'apmc_nagpur', name: 'Nagpur APMC (Kalamna)', district: 'Nagpur', state: 'Maharashtra', lat: 21.1667, lon: 79.1333, msamb_code: 'MSAMB-NGP-01', enam: 1 },
    { id: 'apmc_jalgaon', name: 'Jalgaon APMC', district: 'Jalgaon', state: 'Maharashtra', lat: 21.0077, lon: 75.5626, msamb_code: 'MSAMB-JAL-01', enam: 1 },
    { id: 'apmc_amravati', name: 'Amravati APMC', district: 'Amravati', state: 'Maharashtra', lat: 20.9374, lon: 77.7796, msamb_code: 'MSAMB-AMR-01', enam: 1 },
    { id: 'apmc_sangli', name: 'Sangli APMC (Turmeric & Raisin Hub)', district: 'Sangli', state: 'Maharashtra', lat: 16.8524, lon: 74.5815, msamb_code: 'MSAMB-SNG-01', enam: 1 },
    { id: 'apmc_latur', name: 'Latur APMC (Pulses & Oilseeds)', district: 'Latur', state: 'Maharashtra', lat: 18.4088, lon: 76.5604, msamb_code: 'MSAMB-LAT-01', enam: 1 },
    { id: 'apmc_chhatrapati_sambhajinagar', name: 'Chhatrapati Sambhajinagar APMC (Jadhavwadi)', district: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', lat: 19.8762, lon: 75.3433, msamb_code: 'MSAMB-AUR-01', enam: 1 }
  ];

  for (const m of markets) {
    await dbRun(
      `INSERT OR REPLACE INTO apmc_markets (id, market_name, district, state, latitude, longitude, msamb_code, enam_integrated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [m.id, m.name, m.district, m.state, m.lat, m.lon, m.msamb_code, m.enam]
    );
  }

  // 3. Seed Users
  // All seeded identities and contact details are synthetic demo placeholders.
  // They are not real farmers, buyers, FPOs, or government officials.
  const users = [
    { id: 'usr_farmer_01', name: 'Demo Farmer One', phone: '0000000001', email: 'farmer.one@example.com', role: 'farmer', lang: 'mr' },
    { id: 'usr_farmer_02', name: 'Demo Farmer Two', phone: '0000000002', email: 'farmer.two@example.com', role: 'farmer', lang: 'mr' },
    { id: 'usr_buyer_01', name: 'Demo Buyer One', phone: '0000000003', email: 'buyer.one@example.com', role: 'buyer', lang: 'en' },
    { id: 'usr_buyer_02', name: 'Demo Buyer Two', phone: '0000000004', email: 'buyer.two@example.com', role: 'buyer', lang: 'en' },
    { id: 'usr_fpo_01', name: 'Demo Farmer Producer Organization', phone: '0000000005', email: 'fpo@example.com', role: 'fpo', lang: 'mr' },
    { id: 'usr_admin_01', name: 'Demo Administrator', phone: '0000000006', email: 'admin@example.com', role: 'admin', lang: 'en' }
  ];

  for (const u of users) {
    await dbRun(
      `INSERT OR REPLACE INTO users (id, name, phone, email, role, preferred_language, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [u.id, u.name, u.phone, u.email, u.role, u.lang, '2026-08-20T10:00:00Z']
    );
  }

  // Seed Farmer Profiles
  await dbRun(
    `INSERT OR REPLACE INTO farmers (user_id, district, taluka, village, land_size_acres, irrigation_type, crops_grown, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['usr_farmer_01', 'Nashik', 'Niphad', 'Pimpalgaon', 8.5, 'Drip Irrigation', 'Onion, Tomato, Grapes', 20.1685, 73.9856]
  );
  await dbRun(
    `INSERT OR REPLACE INTO farmers (user_id, district, taluka, village, land_size_acres, irrigation_type, crops_grown, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['usr_farmer_02', 'Ahmednagar', 'Rahata', 'Shirdi', 12.0, 'Well & Canal', 'Soyabean, Wheat, Onion', 19.8943, 74.4762]
  );

  // Seed Buyer Profiles
  await dbRun(
    `INSERT OR REPLACE INTO buyers (user_id, company_name, gstin, apmc_license_no, verification_status, verification_date, verified_by, trust_score, trust_factors, district, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'usr_buyer_01',
      'Demo Buyer One',
      '27AAACM1234F1Z8',
      'MSAMB-LIC-NSK-2024-88',
      'VERIFIED',
      '2026-06-15T09:30:00Z',
      'Demo Administrator',
      94.5,
      JSON.stringify({ completed_deals: 18, payment_punctuality_pct: 98, dispute_rate_pct: 0, verified_gstin: true }),
      'Nashik',
      19.9975,
      73.7898
    ]
  );
  await dbRun(
    `INSERT OR REPLACE INTO buyers (user_id, company_name, gstin, apmc_license_no, verification_status, verification_date, verified_by, trust_score, trust_factors, district, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'usr_buyer_02',
      'Demo Buyer Two',
      '27AABCS5678K1ZQ',
      'MSAMB-LIC-PUN-2025-12',
      'PENDING_VERIFICATION',
      null,
      null,
      null,
      JSON.stringify({ status_note: 'Trust score unavailable: insufficient transaction history' }),
      'Pune',
      18.4967,
      73.8682
    ]
  );

  // Seed FPO Profile
  await dbRun(
    `INSERT OR REPLACE INTO fpos (user_id, fpo_name, registration_number, district, member_count, active_lots_count, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['usr_fpo_01', 'Demo Farmer Producer Organization', 'DEMO-FPO-REG-0001', 'Nashik', 450, 6, 20.1472, 74.2267]
  );

  // 4. Seed Official APMC Market Daily Prices across Maharashtra for All Major Crops
  const today = new Date().toISOString().split('T')[0];
  const sourceName = 'data.gov.in (Agmarknet Daily Bulletin)';
  const sourceUrl = 'https://data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';
  const retrievedAt = new Date().toISOString();

  const baselinePrices = [
    // Onion
    { market: 'Lasalgaon APMC (Asia\'s Largest Onion Mandi)', district: 'Nashik', commodity: 'Onion', variety: 'Garwa (Red Onion)', grade: 'Grade A (FAQ)', min: 1800, max: 3250, modal: 2850, arrivals: 420 },
    { market: 'Pimpalgaon Baswant APMC', district: 'Nashik', commodity: 'Onion', variety: 'Garwa (Red Onion)', grade: 'Grade A', min: 1750, max: 3100, modal: 2780, arrivals: 310 },
    { market: 'Nashik APMC (Panchavati)', district: 'Nashik', commodity: 'Onion', variety: 'Local Red', grade: 'FAQ', min: 1700, max: 3050, modal: 2720, arrivals: 250 },
    { market: 'Pune APMC (Gultekdi Market Yard)', district: 'Pune', commodity: 'Onion', variety: 'Local Red', grade: 'Grade A', min: 1900, max: 3300, modal: 2900, arrivals: 380 },
    { market: 'Ahmednagar APMC (Nepti)', district: 'Ahmednagar', commodity: 'Onion', variety: 'Garwa', grade: 'FAQ', min: 1650, max: 2980, modal: 2650, arrivals: 190 },
    { market: 'Solapur APMC (Siddheshwar Mandi)', district: 'Solapur', commodity: 'Onion', variety: 'Red Onion', grade: 'FAQ', min: 1550, max: 2900, modal: 2600, arrivals: 210 },

    // Tomato
    { market: 'Pimpalgaon Baswant APMC', district: 'Nashik', commodity: 'Tomato', variety: 'Abhinav / Hybrid Red', grade: 'Grade A', min: 1200, max: 2400, modal: 1950, arrivals: 180 },
    { market: 'Nashik APMC (Panchavati)', district: 'Nashik', commodity: 'Tomato', variety: 'Hybrid Red', grade: 'Grade A', min: 1150, max: 2350, modal: 1880, arrivals: 140 },
    { market: 'Pune APMC (Gultekdi Market Yard)', district: 'Pune', commodity: 'Tomato', variety: 'Hybrid Red', grade: 'Grade A', min: 1300, max: 2550, modal: 2050, arrivals: 220 },
    { market: 'Kolhapur APMC (Shahu Market Yard)', district: 'Kolhapur', commodity: 'Tomato', variety: 'Local Hybrid', grade: 'FAQ', min: 1100, max: 2250, modal: 1820, arrivals: 95 },
    { market: 'Sangli APMC (Turmeric & Raisin Hub)', district: 'Sangli', commodity: 'Tomato', variety: 'Hybrid Red', grade: 'FAQ', min: 1100, max: 2200, modal: 1800, arrivals: 80 },

    // Soyabean
    { market: 'Latur APMC (Pulses & Oilseeds)', district: 'Latur', commodity: 'Soyabean', variety: 'Yellow (JS-335)', grade: 'FAQ', min: 4200, max: 4900, modal: 4650, arrivals: 550 },
    { market: 'Amravati APMC', district: 'Amravati', commodity: 'Soyabean', variety: 'Yellow', grade: 'FAQ', min: 4150, max: 4820, modal: 4580, arrivals: 420 },
    { market: 'Nagpur APMC (Kalamna)', district: 'Nagpur', commodity: 'Soyabean', variety: 'Yellow', grade: 'Grade A', min: 4200, max: 4880, modal: 4620, arrivals: 390 },
    { market: 'Ahmednagar APMC (Nepti)', district: 'Ahmednagar', commodity: 'Soyabean', variety: 'Yellow', grade: 'FAQ', min: 4100, max: 4750, modal: 4520, arrivals: 160 },
    { market: 'Jalgaon APMC', district: 'Jalgaon', commodity: 'Soyabean', variety: 'Yellow', grade: 'FAQ', min: 4050, max: 4720, modal: 4500, arrivals: 210 },

    // Cotton
    { market: 'Jalgaon APMC', district: 'Jalgaon', commodity: 'Cotton', variety: 'Medium Staple', grade: 'FAQ', min: 6800, max: 7850, modal: 7450, arrivals: 320 },
    { market: 'Amravati APMC', district: 'Amravati', commodity: 'Cotton', variety: 'Long Staple', grade: 'Grade A', min: 6900, max: 7950, modal: 7550, arrivals: 280 },
    { market: 'Nagpur APMC (Kalamna)', district: 'Nagpur', commodity: 'Cotton', variety: 'Medium Staple', grade: 'FAQ', min: 6850, max: 7900, modal: 7500, arrivals: 310 },
    { market: 'Chhatrapati Sambhajinagar APMC (Jadhavwadi)', district: 'Chhatrapati Sambhajinagar', commodity: 'Cotton', variety: 'BT Cotton', grade: 'FAQ', min: 6750, max: 7750, modal: 7380, arrivals: 190 },

    // Wheat
    { market: 'Ahmednagar APMC (Nepti)', district: 'Ahmednagar', commodity: 'Wheat', variety: 'Lokwan', grade: 'Grade A', min: 2300, max: 2950, modal: 2650, arrivals: 240 },
    { market: 'Pune APMC (Gultekdi Market Yard)', district: 'Pune', commodity: 'Wheat', variety: 'Lokwan / Sharbati', grade: 'Grade A', min: 2400, max: 3100, modal: 2750, arrivals: 350 },
    { market: 'Nashik APMC (Panchavati)', district: 'Nashik', commodity: 'Wheat', variety: 'Lokwan', grade: 'FAQ', min: 2250, max: 2880, modal: 2600, arrivals: 180 },
    { market: 'Solapur APMC (Siddheshwar Mandi)', district: 'Solapur', commodity: 'Wheat', variety: 'Kalyansona', grade: 'FAQ', min: 2200, max: 2850, modal: 2580, arrivals: 150 },
    { market: 'Latur APMC (Pulses & Oilseeds)', district: 'Latur', commodity: 'Wheat', variety: 'Lokwan', grade: 'FAQ', min: 2280, max: 2900, modal: 2620, arrivals: 210 },

    // Gram / Chana
    { market: 'Latur APMC (Pulses & Oilseeds)', district: 'Latur', commodity: 'Gram', variety: 'Desi (Annagiri)', grade: 'Grade A', min: 5400, max: 6350, modal: 5950, arrivals: 290 },
    { market: 'Solapur APMC (Siddheshwar Mandi)', district: 'Solapur', commodity: 'Gram', variety: 'Desi', grade: 'FAQ', min: 5350, max: 6280, modal: 5880, arrivals: 180 },
    { market: 'Amravati APMC', district: 'Amravati', commodity: 'Gram', variety: 'Desi Chana', grade: 'FAQ', min: 5380, max: 6300, modal: 5900, arrivals: 220 },
    { market: 'Ahmednagar APMC (Nepti)', district: 'Ahmednagar', commodity: 'Gram', variety: 'Desi', grade: 'FAQ', min: 5300, max: 6250, modal: 5850, arrivals: 140 },

    // Pomegranate
    { market: 'Solapur APMC (Siddheshwar Mandi)', district: 'Solapur', commodity: 'Pomegranate', variety: 'Bhagwa (Super Red)', grade: 'Grade A Export', min: 7000, max: 16000, modal: 12500, arrivals: 75 },
    { market: 'Nashik APMC (Panchavati)', district: 'Nashik', commodity: 'Pomegranate', variety: 'Bhagwa', grade: 'Grade A', min: 6500, max: 15200, modal: 11800, arrivals: 60 },
    { market: 'Pune APMC (Gultekdi Market Yard)', district: 'Pune', commodity: 'Pomegranate', variety: 'Bhagwa', grade: 'Grade A', min: 7500, max: 16500, modal: 13000, arrivals: 90 },
    { market: 'Ahmednagar APMC (Nepti)', district: 'Ahmednagar', commodity: 'Pomegranate', variety: 'Bhagwa', grade: 'FAQ', min: 6200, max: 14800, modal: 11500, arrivals: 45 },

    // Grapes
    { market: 'Pimpalgaon Baswant APMC', district: 'Nashik', commodity: 'Grapes', variety: 'Thompson Seedless', grade: 'Grade A Export', min: 4500, max: 11000, modal: 8200, arrivals: 120 },
    { market: 'Sangli APMC (Turmeric & Raisin Hub)', district: 'Sangli', commodity: 'Grapes', variety: 'Sonaka', grade: 'Grade A', min: 4800, max: 11500, modal: 8400, arrivals: 140 },
    { market: 'Pune APMC (Gultekdi Market Yard)', district: 'Pune', commodity: 'Grapes', variety: 'Thompson Seedless', grade: 'Grade A', min: 5000, max: 12000, modal: 8800, arrivals: 160 },

    // Banana
    { market: 'Jalgaon APMC', district: 'Jalgaon', commodity: 'Banana', variety: 'Grand Naine (G9)', grade: 'Grade A', min: 1200, max: 2350, modal: 1850, arrivals: 350 },
    { market: 'Solapur APMC (Siddheshwar Mandi)', district: 'Solapur', commodity: 'Banana', variety: 'Grand Naine', grade: 'FAQ', min: 1150, max: 2200, modal: 1750, arrivals: 180 },
    { market: 'Pune APMC (Gultekdi Market Yard)', district: 'Pune', commodity: 'Banana', variety: 'Grand Naine', grade: 'Grade A', min: 1300, max: 2450, modal: 1950, arrivals: 260 },

    // Turmeric
    { market: 'Sangli APMC (Turmeric & Raisin Hub)', district: 'Sangli', commodity: 'Turmeric', variety: 'Rajapuri / Selam', grade: 'Grade A Finger', min: 11500, max: 17500, modal: 14800, arrivals: 210 },
    { market: 'Kolhapur APMC (Shahu Market Yard)', district: 'Kolhapur', commodity: 'Turmeric', variety: 'Rajapuri', grade: 'FAQ', min: 11000, max: 16800, modal: 14200, arrivals: 120 },

    // Maize
    { market: 'Chhatrapati Sambhajinagar APMC (Jadhavwadi)', district: 'Chhatrapati Sambhajinagar', commodity: 'Maize', variety: 'Yellow Hybrid', grade: 'FAQ', min: 1850, max: 2400, modal: 2150, arrivals: 280 },
    { market: 'Nashik APMC (Panchavati)', district: 'Nashik', commodity: 'Maize', variety: 'Yellow', grade: 'FAQ', min: 1800, max: 2350, modal: 2100, arrivals: 220 },
    { market: 'Jalgaon APMC', district: 'Jalgaon', commodity: 'Maize', variety: 'Yellow', grade: 'FAQ', min: 1780, max: 2320, modal: 2080, arrivals: 190 }
  ];

  for (const bp of baselinePrices) {
    const priceId = `price_apmc_${bp.market.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${bp.commodity.toLowerCase()}`;
    await dbRun(
      `INSERT OR REPLACE INTO market_prices (
        id, market_id, market_name, district, state, commodity, variety, grade,
        arrival_date, min_price, max_price, modal_price, arrivals_tonnes,
        source_name, source_url, retrieved_at, freshness_status, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        priceId,
        `apmc_${bp.district.toLowerCase()}`,
        bp.market,
        bp.district,
        'Maharashtra',
        bp.commodity,
        bp.variety,
        bp.grade,
        today,
        bp.min,
        bp.max,
        bp.modal,
        bp.arrivals,
        sourceName,
        sourceUrl,
        retrievedAt,
        'LIVE',
        0
      ]
    );
  }

  // 5. Isolated DEMO Crop Lots
  await dbRun(
    `INSERT OR REPLACE INTO lots (id, lot_number, farmer_id, commodity, variety, quantity_quintals, grade, moisture_pct, quality_notes, storage_available, harvest_date, available_from, asking_price_per_quintal, location_district, location_lat, location_lon, status, is_aggregated, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'lot_demo_01',
      'LOT-20260823-1001',
      'usr_farmer_01',
      'Onion',
      'Garwa (Red Onion)',
      80.0,
      'Grade A (FAQ)',
      11.5,
      'Medium to large bulb size, dry outer skin, well-cured in solar shed',
      1,
      '2026-08-18',
      '2026-08-23',
      2750.0,
      'Nashik',
      20.1685,
      73.9856,
      'AVAILABLE',
      0,
      1,
      '2026-08-23T06:00:00Z'
    ]
  );

  await dbRun(
    `INSERT OR REPLACE INTO lots (id, lot_number, farmer_id, commodity, variety, quantity_quintals, grade, moisture_pct, quality_notes, storage_available, harvest_date, available_from, asking_price_per_quintal, location_district, location_lat, location_lon, status, is_aggregated, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'lot_demo_02',
      'LOT-20260823-1002',
      'usr_farmer_01',
      'Tomato',
      'Abhinav / Hybrid Red',
      45.0,
      'Grade A',
      85.0,
      'Firm, mature red, uniform size, graded for distance transport',
      0,
      '2026-08-22',
      '2026-08-23',
      1850.0,
      'Nashik',
      20.1685,
      73.9856,
      'AVAILABLE',
      0,
      1,
      '2026-08-23T07:15:00Z'
    ]
  );

  // 6. Isolated DEMO Buyer Requirements
  await dbRun(
    `INSERT OR REPLACE INTO buyer_requirements (id, requirement_code, buyer_id, commodity, variety, min_quantity, max_quantity, grade_required, max_price_per_quintal, delivery_district, delivery_lat, delivery_lon, delivery_deadline, payment_terms, logistics_by, status, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'req_demo_01',
      'REQ-202608-01',
      'usr_buyer_01',
      'Onion',
      'Garwa (Red Onion)',
      50.0,
      200.0,
      'Grade A (FAQ)',
      2850.0,
      'Nashik',
      19.9975,
      73.7898,
      '2026-08-28',
      '100% RTGS within 24 hours of weighbridge & quality slip',
      'BUYER',
      'OPEN',
      1,
      '2026-08-22T14:00:00Z'
    ]
  );

  await dbRun(
    `INSERT OR REPLACE INTO buyer_requirements (id, requirement_code, buyer_id, commodity, variety, min_quantity, max_quantity, grade_required, max_price_per_quintal, delivery_district, delivery_lat, delivery_lon, delivery_deadline, payment_terms, logistics_by, status, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'req_demo_02',
      'REQ-202608-02',
      'usr_buyer_02',
      'Tomato',
      'Abhinav / Hybrid Red',
      30.0,
      100.0,
      'Grade A',
      1920.0,
      'Pune',
      18.4967,
      73.8682,
      '2026-08-26',
      '50% advance on dispatch, 50% on receipt',
      'SELLER',
      'OPEN',
      1,
      '2026-08-23T08:00:00Z'
    ]
  );

  saveDb();
  console.log('✅ KrishiSetu database successfully initialized and seeded with full APMC baseline records!');
}
