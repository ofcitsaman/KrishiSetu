export interface LocationItem {
  id: string;
  name: string;
  marathiName: string;
  division: string;
  latitude: number;
  longitude: number;
  type: 'DISTRICT' | 'APMC';
}

export const MAHARASHTRA_DISTRICTS: LocationItem[] = [
  // Nashik Division
  { id: 'nashik', name: 'Nashik', marathiName: 'नाशिक', division: 'Nashik', latitude: 19.9975, longitude: 73.7898, type: 'DISTRICT' },
  { id: 'ahmednagar', name: 'Ahmednagar (Ahilyanagar)', marathiName: 'अहिल्यानगर (अहमदनगर)', division: 'Nashik', latitude: 19.0948, longitude: 74.7480, type: 'DISTRICT' },
  { id: 'jalgaon', name: 'Jalgaon', marathiName: 'जळगाव', division: 'Nashik', latitude: 21.0077, longitude: 75.5626, type: 'DISTRICT' },
  { id: 'dhule', name: 'Dhule', marathiName: 'धुळे', division: 'Nashik', latitude: 20.9042, longitude: 74.7749, type: 'DISTRICT' },
  { id: 'nandurbar', name: 'Nandurbar', marathiName: 'नंदुरबार', division: 'Nashik', latitude: 21.3716, longitude: 74.2415, type: 'DISTRICT' },

  // Pune Division
  { id: 'pune', name: 'Pune', marathiName: 'पुणे', division: 'Pune', latitude: 18.5204, longitude: 73.8567, type: 'DISTRICT' },
  { id: 'solapur', name: 'Solapur', marathiName: 'सोलापूर', division: 'Pune', latitude: 17.6599, longitude: 75.9064, type: 'DISTRICT' },
  { id: 'satara', name: 'Satara', marathiName: 'सातारा', division: 'Pune', latitude: 17.6805, longitude: 74.0183, type: 'DISTRICT' },
  { id: 'kolhapur', name: 'Kolhapur', marathiName: 'कोल्हापूर', division: 'Pune', latitude: 16.7050, longitude: 74.2433, type: 'DISTRICT' },
  { id: 'sangli', name: 'Sangli', marathiName: 'सांगली', division: 'Pune', latitude: 16.8524, longitude: 74.5815, type: 'DISTRICT' },

  // Chhatrapati Sambhajinagar (Marathwada) Division
  { id: 'chhatrapati_sambhajinagar', name: 'Chhatrapati Sambhajinagar (Aurangabad)', marathiName: 'छत्रपती संभाजीनगर', division: 'Marathwada', latitude: 19.8762, longitude: 75.3433, type: 'DISTRICT' },
  { id: 'jalna', name: 'Jalna', marathiName: 'जालना', division: 'Marathwada', latitude: 19.8347, longitude: 75.8816, type: 'DISTRICT' },
  { id: 'beed', name: 'Beed', marathiName: 'बीड', division: 'Marathwada', latitude: 18.9891, longitude: 75.7601, type: 'DISTRICT' },
  { id: 'latur', name: 'Latur', marathiName: 'लातूर', division: 'Marathwada', latitude: 18.4088, longitude: 76.5604, type: 'DISTRICT' },
  { id: 'dharashiv', name: 'Dharashiv (Osmanabad)', marathiName: 'धाराशिव (उस्मानाबाद)', division: 'Marathwada', latitude: 18.1861, longitude: 76.0419, type: 'DISTRICT' },
  { id: 'nanded', name: 'Nanded', marathiName: 'नांदेड', division: 'Marathwada', latitude: 19.1383, longitude: 77.3210, type: 'DISTRICT' },
  { id: 'parbhani', name: 'Parbhani', marathiName: 'परभणी', division: 'Marathwada', latitude: 19.2644, longitude: 76.7749, type: 'DISTRICT' },
  { id: 'hingoli', name: 'Hingoli', marathiName: 'हिंगोली', division: 'Marathwada', latitude: 19.7197, longitude: 77.1477, type: 'DISTRICT' },

  // Amravati (Vidarbha) Division
  { id: 'amravati', name: 'Amravati', marathiName: 'अमरावती', division: 'Vidarbha', latitude: 20.9374, longitude: 77.7796, type: 'DISTRICT' },
  { id: 'akola', name: 'Akola', marathiName: 'अकोला', division: 'Vidarbha', latitude: 20.7002, longitude: 77.0082, type: 'DISTRICT' },
  { id: 'yavatmal', name: 'Yavatmal', marathiName: 'यवतमाळ', division: 'Vidarbha', latitude: 20.3888, longitude: 78.1204, type: 'DISTRICT' },
  { id: 'buldhana', name: 'Buldhana', marathiName: 'बुलढाणा', division: 'Vidarbha', latitude: 20.5292, longitude: 76.1843, type: 'DISTRICT' },
  { id: 'washim', name: 'Washim', marathiName: 'वाशीम', division: 'Vidarbha', latitude: 20.1110, longitude: 77.1340, type: 'DISTRICT' },

  // Nagpur Division
  { id: 'nagpur', name: 'Nagpur', marathiName: 'नागपूर', division: 'Nagpur', latitude: 21.1458, longitude: 79.0882, type: 'DISTRICT' },
  { id: 'wardha', name: 'Wardha', marathiName: 'वर्धा', division: 'Nagpur', latitude: 20.7453, longitude: 78.6022, type: 'DISTRICT' },
  { id: 'chandrapur', name: 'Chandrapur', marathiName: 'चंद्रपूर', division: 'Nagpur', latitude: 19.9615, longitude: 79.2961, type: 'DISTRICT' },
  { id: 'gadchiroli', name: 'Gadchiroli', marathiName: 'गडचिरोली', division: 'Nagpur', latitude: 20.1809, longitude: 79.9961, type: 'DISTRICT' },
  { id: 'bhandara', name: 'Bhandara', marathiName: 'भंडारा', division: 'Nagpur', latitude: 21.1685, longitude: 79.6542, type: 'DISTRICT' },
  { id: 'gondia', name: 'Gondia', marathiName: 'गोंदिया', division: 'Nagpur', latitude: 21.4556, longitude: 80.1961, type: 'DISTRICT' },

  // Konkan Division
  { id: 'thane', name: 'Thane', marathiName: 'ठाणे', division: 'Konkan', latitude: 19.2183, longitude: 72.9781, type: 'DISTRICT' },
  { id: 'palghar', name: 'Palghar', marathiName: 'पालघर', division: 'Konkan', latitude: 19.6967, longitude: 72.7699, type: 'DISTRICT' },
  { id: 'raigad', name: 'Raigad', marathiName: 'रायगड', division: 'Konkan', latitude: 18.5158, longitude: 73.1822, type: 'DISTRICT' },
  { id: 'ratnagiri', name: 'Ratnagiri', marathiName: 'रत्नागिरी', division: 'Konkan', latitude: 16.9902, longitude: 73.3120, type: 'DISTRICT' },
  { id: 'sindhudurg', name: 'Sindhudurg', marathiName: 'सिंधुदुर्ग', division: 'Konkan', latitude: 16.1158, longitude: 73.6934, type: 'DISTRICT' },
  { id: 'mumbai_suburban', name: 'Mumbai Suburban', marathiName: 'मुंबई उपनगर', division: 'Konkan', latitude: 19.0760, longitude: 72.8777, type: 'DISTRICT' },
  { id: 'mumbai_city', name: 'Mumbai City', marathiName: 'मुंबई शहर', division: 'Konkan', latitude: 18.9220, longitude: 72.8347, type: 'DISTRICT' }
];

export const MAJOR_APMC_HUBS: LocationItem[] = [
  { id: 'apmc_lasalgaon', name: 'Lasalgaon APMC (Asia\'s Largest Onion Mandi)', marathiName: 'लासलगाव एपीएमसी (कांदा बाजार)', division: 'Nashik', latitude: 20.1472, longitude: 74.2267, type: 'APMC' },
  { id: 'apmc_pimpalgaon', name: 'Pimpalgaon Baswant APMC', marathiName: 'पिंपळगाव बसवंत एपीएमसी', division: 'Nashik', latitude: 20.1685, longitude: 73.9856, type: 'APMC' },
  { id: 'apmc_nashik', name: 'Nashik APMC (Panchavati)', marathiName: 'नाशिक एपीएमसी (पंचवटी)', division: 'Nashik', latitude: 19.9975, longitude: 73.7898, type: 'APMC' },
  { id: 'apmc_pune_market_yard', name: 'Pune APMC (Gultekdi Market Yard)', marathiName: 'पुणे एपीएमसी (गुलटेकडी मार्केट यार्ड)', division: 'Pune', latitude: 18.4967, longitude: 73.8682, type: 'APMC' },
  { id: 'apmc_ahmednagar', name: 'Ahmednagar APMC (Nepti)', marathiName: 'अहिल्यानगर एपीएमसी (नेप्ती)', division: 'Nashik', latitude: 19.0948, longitude: 74.7480, type: 'APMC' },
  { id: 'apmc_solapur', name: 'Solapur APMC (Siddheshwar Mandi)', marathiName: 'सोलापूर एपीएमसी (सिद्धेश्वर मंडी)', division: 'Pune', latitude: 17.6599, longitude: 75.9064, type: 'APMC' },
  { id: 'apmc_kolhapur', name: 'Kolhapur APMC (Shahu Market Yard)', marathiName: 'कोल्हापूर एपीएमसी (शाहू मार्केट यार्ड)', division: 'Pune', latitude: 16.7050, longitude: 74.2433, type: 'APMC' },
  { id: 'apmc_nagpur', name: 'Nagpur APMC (Kalamna)', marathiName: 'नागपूर एपीएमसी (कळमना)', division: 'Nagpur', latitude: 21.1667, longitude: 79.1333, type: 'APMC' },
  { id: 'apmc_jalgaon', name: 'Jalgaon APMC', marathiName: 'जळगाव एपीएमसी', division: 'Nashik', latitude: 21.0077, longitude: 75.5626, type: 'APMC' },
  { id: 'apmc_amravati', name: 'Amravati APMC', marathiName: 'अमरावती एपीएमसी', division: 'Vidarbha', latitude: 20.9374, longitude: 77.7796, type: 'APMC' },
  { id: 'apmc_sangli', name: 'Sangli APMC (Turmeric & Raisin Hub)', marathiName: 'सांगली एपीएमसी (हळद व बेदाणा हब)', division: 'Pune', latitude: 16.8524, longitude: 74.5815, type: 'APMC' },
  { id: 'apmc_latur', name: 'Latur APMC (Pulses & Oilseeds)', marathiName: 'लातूर एपीएमसी (डाळी व तेलबिया)', division: 'Marathwada', latitude: 18.4088, longitude: 76.5604, type: 'APMC' },
  { id: 'apmc_chhatrapati_sambhajinagar', name: 'Chhatrapati Sambhajinagar APMC (Jadhavwadi)', marathiName: 'छत्रपती संभाजीनगर एपीएमसी (जाधववाडी)', division: 'Marathwada', latitude: 19.8762, longitude: 75.3433, type: 'APMC' }
];

export function getDistrictCoordinates(districtName: string): { latitude: number; longitude: number } {
  const norm = districtName.toLowerCase().trim();
  const match = MAHARASHTRA_DISTRICTS.find(d => 
    d.name.toLowerCase().includes(norm) || 
    norm.includes(d.id) || 
    d.marathiName.includes(norm)
  );
  if (match) return { latitude: match.latitude, longitude: match.longitude };
  // Default to central Maharashtra (Pune/Nashik)
  return { latitude: 19.9975, longitude: 73.7898 };
}
