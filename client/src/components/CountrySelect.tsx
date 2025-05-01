import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";

// Lista de países com bandeiras e códigos DDI
export const countries = [
  { code: 'BR', name: 'Brasil', flag: '🇧🇷', dial: '+55' },
  { code: 'US', name: 'Estados Unidos', flag: '🇺🇸', dial: '+1_US' }, // Adicionamos o sufixo do país para distinguir EUA e Canadá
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
  { code: 'CA', name: 'Canadá', flag: '🇨🇦', dial: '+1_CA' }, // Adicionamos o sufixo do país para distinguir Canadá e EUA
  { code: 'IN', name: 'Índia', flag: '🇮🇳', dial: '+91' },
  { code: 'RU', name: 'Rússia', flag: '🇷🇺', dial: '+7' },
  { code: 'ZA', name: 'África do Sul', flag: '🇿🇦', dial: '+27' },
  { code: 'AE', name: 'Emirados Árabes Unidos', flag: '🇦🇪', dial: '+971' },
];

interface CountrySelectProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function CountrySelect({ value, onChange, className = '' }: CountrySelectProps) {
  // Encontrar o país pelo código, ou usar o primeiro país (Brasil) como padrão
  const selectedCountry = countries.find(country => country.dial === value) || countries[0];

  // Função para formatar o código de exibição (remover sufixos internos)
  const formatDialCode = (dialCode: string) => {
    return dialCode.split('_')[0]; // Remove sufixos como _US, _CA
  };
  
  return (
    <Select 
      value={selectedCountry.dial} 
      onValueChange={onChange}
    >
      <SelectTrigger className={`w-full ${className}`}>
        <SelectValue>
          <div className="flex items-center">
            <span className="mr-2 text-lg">{selectedCountry.flag}</span>
            <span>{formatDialCode(selectedCountry.dial)}</span>
          </div>
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-[300px]">
        {countries.map((country) => (
          <SelectItem 
            key={country.code} 
            value={country.dial}
            className="flex items-center"
          >
            <div className="flex items-center">
              <span className="mr-2 text-lg">{country.flag}</span>
              <span className="mr-2">{formatDialCode(country.dial)}</span>
              <span className="text-sm text-muted-foreground">{country.name}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default CountrySelect;