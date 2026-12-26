import React from 'react';
import { MapPin } from 'lucide-react';
import { MAHARASHTRA_DISTRICTS } from '../../data/maharashtraLocations.js';
import { useLanguage } from '../../contexts/LanguageContext.js';

interface LocationSelectProps {
  value: string;
  onChange: (districtName: string, lat: number, lon: number) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  includeAllOption?: boolean;
  allOptionLabel?: string;
}

export const LocationSelect: React.FC<LocationSelectProps> = ({
  value,
  onChange,
  label,
  placeholder,
  required = false,
  className = '',
  includeAllOption = false,
  allOptionLabel = 'All Maharashtra Districts'
}) => {
  const { language } = useLanguage();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value;
    if (selected === 'All') {
      onChange('All', 19.7515, 75.7139);
      return;
    }
    const found = MAHARASHTRA_DISTRICTS.find(d => d.name === selected || d.id === selected);
    if (found) {
      onChange(found.name, found.latitude, found.longitude);
    } else {
      onChange(selected, 19.9975, 73.7898);
    }
  };

  // Group by division for clean organization
  const divisions = ['Nashik', 'Pune', 'Marathwada', 'Vidarbha', 'Nagpur', 'Konkan'];

  return (
    <div className={className}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-agri-700" />
          <span>{label}</span>
        </label>
      )}
      <div className="relative">
        <select
          value={value}
          onChange={handleChange}
          required={required}
          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-agri-600 transition-all appearance-none pr-8 cursor-pointer"
        >
          {placeholder && <option value="" disabled>{placeholder}</option>}
          {includeAllOption && (
            <option value="All">{allOptionLabel}</option>
          )}

          {divisions.map(div => {
            const items = MAHARASHTRA_DISTRICTS.filter(d => d.division === div);
            return (
              <optgroup key={div} label={`${div} Division`}>
                {items.map(d => (
                  <option key={d.id} value={d.name}>
                    {language === 'mr' || language === 'hi' ? `${d.marathiName} (${d.name})` : `${d.name} (${d.marathiName})`}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    </div>
  );
};
