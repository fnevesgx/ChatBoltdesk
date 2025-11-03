import React, { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';

// Lista de países com bandeiras e códigos DDI
export const countries = [
  { code: 'BR', name: 'Brasil', flag: '🇧🇷', dial: '+55' },
  { code: 'US', name: 'Estados Unidos', flag: '🇺🇸', dial: '+1' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹', dial: '+351' },
  { code: 'ES', name: 'Espanha', flag: '🇪🇸', dial: '+34' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', dial: '+54' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱', dial: '+56' },
  { code: 'CO', name: 'Colômbia', flag: '🇨🇴', dial: '+57' },
  { code: 'MX', name: 'México', flag: '🇲🇽', dial: '+52' },
  { code: 'IT', name: 'Itália', flag: '🇮🇹', dial: '+39' },
  { code: 'FR', name: 'França', flag: '🇫🇷', dial: '+33' },
  { code: 'DE', name: 'Alemanha', flag: '🇩🇪', dial: '+49' },
  { code: 'GB', name: 'Reino Unido', flag: '🇬🇧', dial: '+44' },
  { code: 'JP', name: 'Japão', flag: '🇯🇵', dial: '+81' },
  { code: 'CN', name: 'China', flag: '🇨🇳', dial: '+86' },
  { code: 'AU', name: 'Austrália', flag: '🇦🇺', dial: '+61' },
  { code: 'CA', name: 'Canadá', flag: '🇨🇦', dial: '+1' },
  { code: 'IN', name: 'Índia', flag: '🇮🇳', dial: '+91' },
  { code: 'RU', name: 'Rússia', flag: '🇷🇺', dial: '+7' },
  { code: 'ZA', name: 'África do Sul', flag: '🇿🇦', dial: '+27' },
];

interface SimpleCountrySelectProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function SimpleCountrySelect({ value, onChange, className = '' }: SimpleCountrySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Encontrar o país pelo código de discagem
  const selectedCountry = countries.find(country => country.dial === value) || countries[0];
  
  // Fechar o dropdown quando clicar fora dele
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [dropdownRef]);
  
  return (
    <div 
      className={`relative ${className}`} 
      ref={dropdownRef}
      onMouseDownCapture={(e) => e.stopPropagation()}
      onPointerDownCapture={(e) => e.stopPropagation()}
      onKeyDownCapture={(e) => {
        // Evitar que a tecla Escape pressione o Dialog pai
        if (e.key === 'Escape' && isOpen) {
          e.stopPropagation();
        }
      }}
    >
      <button
        type="button"
        className="flex items-center justify-between w-full px-3 py-2 text-sm border rounded-md shadow-sm"
        onClick={() => setIsOpen(!isOpen)}
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center">
          <span className="mr-2 text-lg">{selectedCountry.flag}</span>
          <span>{selectedCountry.dial}</span>
        </div>
        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      
      {isOpen && (
        <div 
          className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto"
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {countries.map((country) => (
            <div
              key={country.code}
              className="flex items-center px-3 py-2 cursor-pointer hover:bg-gray-100"
              onClick={() => {
                onChange(country.dial);
                setIsOpen(false);
              }}
            >
              <span className="mr-2 text-lg">{country.flag}</span>
              <span className="mr-2">{country.dial}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SimpleCountrySelect;