import { dbQuery } from '../db/index.js';
import { NormalizedMarketPrice } from '../providers/BaseProvider.js';

export interface AssistantResponse {
  answer: string;
  language: 'en' | 'mr' | 'hi';
  citations: Array<{
    marketName: string;
    market?: string;
    commodity: string;
    variety: string;
    modalPrice: number;
    arrivalDate: string;
    sourceName: string;
    source?: string;
    sourceUrl: string;
    url?: string;
    freshnessStatus: string;
  }>;
  calculatedData?: Record<string, any>;
  retrievalSuccess: boolean;
}

export class GroundedAssistantService {
  /**
   * Process a natural language query with strict database grounding and multilingual response
   */
  static async query(userPrompt: string, preferredLang: 'en' | 'mr' | 'hi' = 'en'): Promise<AssistantResponse> {
    const prompt = userPrompt.toLowerCase();
    
    // Detect commodity mentions in English, Marathi, Hindi
    let detectedCommodity: string | null = null;
    if (prompt.includes('onion') || prompt.includes('कांदा') || prompt.includes('कांदे') || prompt.includes('प्याज')) {
      detectedCommodity = 'Onion';
    } else if (prompt.includes('tomato') || prompt.includes('टोमॅटो') || prompt.includes('टमाटर')) {
      detectedCommodity = 'Tomato';
    } else if (prompt.includes('soyabean') || prompt.includes('सोयाबीन')) {
      detectedCommodity = 'Soyabean';
    } else if (prompt.includes('cotton') || prompt.includes('कापूस') || prompt.includes('कपास')) {
      detectedCommodity = 'Cotton';
    } else if (prompt.includes('wheat') || prompt.includes('गहू') || prompt.includes('गेहूं')) {
      detectedCommodity = 'Wheat';
    } else if (prompt.includes('pomegranate') || prompt.includes('डाळिंब') || prompt.includes('अनार')) {
      detectedCommodity = 'Pomegranate';
    } else if (prompt.includes('grapes') || prompt.includes('द्राक्षे') || prompt.includes('अंगूर')) {
      detectedCommodity = 'Grapes';
    } else if (prompt.includes('gram') || prompt.includes('हरभरा') || prompt.includes('चना')) {
      detectedCommodity = 'Gram';
    } else if (prompt.includes('banana') || prompt.includes('केळी') || prompt.includes('केला')) {
      detectedCommodity = 'Banana';
    } else if (prompt.includes('maize') || prompt.includes('मका') || prompt.includes('मक्का')) {
      detectedCommodity = 'Maize';
    } else if (prompt.includes('turmeric') || prompt.includes('हळद') || prompt.includes('हल्दी')) {
      detectedCommodity = 'Turmeric';
    } else {
      // Check for extraction of "price of <commodity>"
      const match = prompt.match(/price of\s+([a-z]+)/i) || prompt.match(/rate of\s+([a-z]+)/i) || prompt.match(/([a-z]+)\s+price/i);
      if (match && !['the', 'today', 'live', 'mandi', 'market'].includes(match[1].toLowerCase())) {
        detectedCommodity = match[1];
      }
    }

    // Detect district / market mentions
    let detectedDistrict: string | null = null;
    const districts = [
      'nashik', 'pune', 'ahmednagar', 'solapur', 'kolhapur', 'nagpur',
      'jalgaon', 'amravati', 'sangli', 'latur', 'sambhajinagar', 'aurangabad', 'bhor', 'lasalgaon'
    ];
    for (const d of districts) {
      if (prompt.includes(d)) {
        detectedDistrict = d;
        break;
      }
    }

    // If query is asking about a commodity or market prices
    if (detectedCommodity || prompt.includes('price') || prompt.includes('भाव') || prompt.includes('दर') || prompt.includes('mandi')) {
      let sql = `SELECT * FROM market_prices WHERE 1=1`;
      const params: any[] = [];

      if (detectedCommodity) {
        sql += ` AND LOWER(commodity) LIKE LOWER(?)`;
        params.push(`%${detectedCommodity}%`);
      }
      if (detectedDistrict) {
        sql += ` AND (LOWER(district) LIKE LOWER(?) OR LOWER(market_name) LIKE LOWER(?))`;
        params.push(`%${detectedDistrict}%`, `%${detectedDistrict}%`);
      }

      sql += ` ORDER BY modal_price DESC LIMIT 5`;
      const priceRecords = await dbQuery<NormalizedMarketPrice>(sql, params);

      if (priceRecords.length === 0) {
        let answer = '';
        if (preferredLang === 'mr') {
          answer = `सध्या ${detectedCommodity || 'या पिकासाठी'} जोडलेल्या अधिकृत स्रोतांकडून थेट बाजारभाव उपलब्ध नाही. कृपया काही वेळाने पुन्हा तपासा.`;
        } else if (preferredLang === 'hi') {
          answer = `वर्तमान में ${detectedCommodity || 'इस फसल के लिए'} आधिकारिक स्रोत से लाइव मंडी भाव उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।`;
        } else {
          answer = `Currently, live official market data is unavailable for ${detectedCommodity || 'the requested commodity'} from the connected official sources.`;
        }

        return {
          answer,
          language: preferredLang,
          citations: [],
          retrievalSuccess: false
        };
      }

      const top = priceRecords[0];
      const citations = priceRecords.map(p => ({
        marketName: p.market_name,
        market: p.market_name,
        commodity: p.commodity,
        variety: p.variety,
        modalPrice: p.modal_price,
        arrivalDate: p.arrival_date,
        sourceName: p.source_name,
        source: p.source_name,
        sourceUrl: p.source_url,
        url: p.source_url,
        freshnessStatus: p.freshness_status
      }));

      let answer = '';
      if (preferredLang === 'mr') {
        answer = `अधिकृत नोंदीनुसार, ${top.market_name} येथे ${top.commodity} (${top.variety}) चा सध्याचा सरासरी (Modal) भाव ₹${top.modal_price.toLocaleString('en-IN')}/क्विंटल आहे (तारीख: ${top.arrival_date}). स्रोत: ${top.source_name}.`;
      } else if (preferredLang === 'hi') {
        answer = `आधिकारिक आंकड़ों के अनुसार, ${top.market_name} में ${top.commodity} (${top.variety}) का वर्तमान मॉडल भाव ₹${top.modal_price.toLocaleString('en-IN')}/क्विंटल है (तारीख: ${top.arrival_date})। स्रोत: ${top.source_name}।`;
      } else {
        answer = `According to official records from ${top.source_name}, the current modal wholesale price for ${top.commodity} (${top.variety}) at ${top.market_name} is ₹${top.modal_price.toLocaleString('en-IN')}/quintal (Arrival Date: ${top.arrival_date}). Range: ₹${top.min_price} - ₹${top.max_price}.`;
      }

      return {
        answer,
        language: preferredLang,
        citations,
        retrievalSuccess: true
      };
    }

    // General agricultural workflow guidance
    let generalAnswer = '';
    if (preferredLang === 'mr') {
      generalAnswer = 'कृषीसेतूवर आपले स्वागत आहे! तुम्ही येथे कोणत्याही पिकाचे थेट एपीएमसी बाजारभाव विचारू शकता, सर्वोत्तम विक्री संधी शोधू शकता, किंवा शेतमाल लॉट तयार करून थेट खरेदीदारांशी व्यवहार करू शकता.';
    } else if (preferredLang === 'hi') {
      generalAnswer = 'कृषिसेतु में आपका स्वागत है! आप यहाँ किसी भी फसल का लाइव मंडी भाव जान सकते हैं, सर्वोत्तम बिक्री अवसर खोज सकते हैं, या सीधे खरीदारों से जुड़ सकते हैं।';
    } else {
      generalAnswer = 'Welcome to KrishiSetu! You can ask for official APMC modal prices, compare net realizations after transport deductions, or connect directly with verified buyers.';
    }

    return {
      answer: generalAnswer,
      language: preferredLang,
      citations: [],
      retrievalSuccess: true
    };
  }
}
