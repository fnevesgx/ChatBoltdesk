import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { User } from '@shared/schema';
import { Button } from './ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { Switch } from './ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './ui/command';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useLanguageContext } from '@/lib/LanguageContext';
import { TranslationKey } from '@/lib/translations';
import { React19Dialog } from './ui/react19-dialog';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

// Lista completa de países com WhatsApp
const countryCodesRaw = [
  { code: '+93', name: 'Afeganistão', flag: '🇦🇫', mask: '99 999 9999' },
  { code: '+355', name: 'Albânia', flag: '🇦🇱', mask: '99 999 9999' },
  { code: '+49', name: 'Alemanha', flag: '🇩🇪', mask: '999 99999999' },
  { code: '+376', name: 'Andorra', flag: '🇦🇩', mask: '999 999' },
  { code: '+244', name: 'Angola', flag: '🇦🇴', mask: '999 999 999' },
  { code: '+1', name: 'Antígua e Barbuda', flag: '🇦🇬', mask: '(268) 999-9999' },
  { code: '+966', name: 'Arábia Saudita', flag: '🇸🇦', mask: '99 999 9999' },
  { code: '+213', name: 'Argélia', flag: '🇩🇿', mask: '999 99 99 99' },
  { code: '+54', name: 'Argentina', flag: '🇦🇷', mask: '9 99 9999-9999' },
  { code: '+374', name: 'Armênia', flag: '🇦🇲', mask: '99 999999' },
  { code: '+297', name: 'Aruba', flag: '🇦🇼', mask: '999 9999' },
  { code: '+61', name: 'Austrália', flag: '🇦🇺', mask: '999 999 999' },
  { code: '+43', name: 'Áustria', flag: '🇦🇹', mask: '999 9999999' },
  { code: '+994', name: 'Azerbaijão', flag: '🇦🇿', mask: '99 999 99 99' },
  { code: '+1', name: 'Bahamas', flag: '🇧🇸', mask: '(242) 999-9999' },
  { code: '+880', name: 'Bangladesh', flag: '🇧🇩', mask: '99999-999999' },
  { code: '+1', name: 'Barbados', flag: '🇧🇧', mask: '(246) 999-9999' },
  { code: '+973', name: 'Bahrein', flag: '🇧🇭', mask: '9999 9999' },
  { code: '+32', name: 'Bélgica', flag: '🇧🇪', mask: '999 99 99 99' },
  { code: '+501', name: 'Belize', flag: '🇧🇿', mask: '999-9999' },
  { code: '+229', name: 'Benin', flag: '🇧🇯', mask: '99 99 99 99' },
  { code: '+375', name: 'Bielorrússia', flag: '🇧🇾', mask: '99 999-99-99' },
  { code: '+591', name: 'Bolívia', flag: '🇧🇴', mask: '9 999 9999' },
  { code: '+387', name: 'Bósnia e Herzegovina', flag: '🇧🇦', mask: '99 999 999' },
  { code: '+267', name: 'Botswana', flag: '🇧🇼', mask: '99 999 999' },
  { code: '+55', name: 'Brasil', flag: '🇧🇷', mask: '(99) 99999-9999' },
  { code: '+673', name: 'Brunei', flag: '🇧🇳', mask: '999 9999' },
  { code: '+359', name: 'Bulgária', flag: '🇧🇬', mask: '99 999 9999' },
  { code: '+226', name: 'Burkina Faso', flag: '🇧🇫', mask: '99 99 99 99' },
  { code: '+257', name: 'Burundi', flag: '🇧🇮', mask: '99 99 99 99' },
  { code: '+975', name: 'Butão', flag: '🇧🇹', mask: '99 999 999' },
  { code: '+238', name: 'Cabo Verde', flag: '🇨🇻', mask: '999 99 99' },
  { code: '+237', name: 'Camarões', flag: '🇨🇲', mask: '9 99 99 99 99' },
  { code: '+855', name: 'Camboja', flag: '🇰🇭', mask: '99 999 999' },
  { code: '+1', name: 'Canadá', flag: '🇨🇦', mask: '(999) 999-9999' },
  { code: '+974', name: 'Catar', flag: '🇶🇦', mask: '9999 9999' },
  { code: '+7', name: 'Cazaquistão', flag: '🇰🇿', mask: '999 999-99-99' },
  { code: '+235', name: 'Chade', flag: '🇹🇩', mask: '99 99 99 99' },
  { code: '+56', name: 'Chile', flag: '🇨🇱', mask: '9 9999 9999' },
  { code: '+86', name: 'China', flag: '🇨🇳', mask: '999 9999 9999' },
  { code: '+357', name: 'Chipre', flag: '🇨🇾', mask: '99 999999' },
  { code: '+65', name: 'Cingapura', flag: '🇸🇬', mask: '9999 9999' },
  { code: '+57', name: 'Colômbia', flag: '🇨🇴', mask: '999 999 9999' },
  { code: '+269', name: 'Comores', flag: '🇰🇲', mask: '999 99 99' },
  { code: '+242', name: 'Congo', flag: '🇨🇬', mask: '99 999 9999' },
  { code: '+850', name: 'Coreia do Norte', flag: '🇰🇵', mask: '999 999 9999' },
  { code: '+82', name: 'Coreia do Sul', flag: '🇰🇷', mask: '99 9999 9999' },
  { code: '+225', name: 'Costa do Marfim', flag: '🇨🇮', mask: '99 99 99 99' },
  { code: '+506', name: 'Costa Rica', flag: '🇨🇷', mask: '9999 9999' },
  { code: '+385', name: 'Croácia', flag: '🇭🇷', mask: '99 999 9999' },
  { code: '+53', name: 'Cuba', flag: '🇨🇺', mask: '9 999 9999' },
  { code: '+45', name: 'Dinamarca', flag: '🇩🇰', mask: '99 99 99 99' },
  { code: '+253', name: 'Djibuti', flag: '🇩🇯', mask: '99 99 99 99' },
  { code: '+1', name: 'Dominica', flag: '🇩🇲', mask: '(767) 999-9999' },
  { code: '+20', name: 'Egito', flag: '🇪🇬', mask: '999 999 9999' },
  { code: '+971', name: 'Emirados Árabes Unidos', flag: '🇦🇪', mask: '99 999 9999' },
  { code: '+593', name: 'Equador', flag: '🇪🇨', mask: '99 999 9999' },
  { code: '+291', name: 'Eritreia', flag: '🇪🇷', mask: '9 999 999' },
  { code: '+421', name: 'Eslováquia', flag: '🇸🇰', mask: '999 999 999' },
  { code: '+386', name: 'Eslovênia', flag: '🇸🇮', mask: '99 999 999' },
  { code: '+34', name: 'Espanha', flag: '🇪🇸', mask: '999 999 999' },
  { code: '+1', name: 'Estados Unidos', flag: '🇺🇸', mask: '(999) 999-9999' },
  { code: '+372', name: 'Estônia', flag: '🇪🇪', mask: '9999 9999' },
  { code: '+268', name: 'Eswatini', flag: '🇸🇿', mask: '9999 9999' },
  { code: '+251', name: 'Etiópia', flag: '🇪🇹', mask: '99 999 9999' },
  { code: '+679', name: 'Fiji', flag: '🇫🇯', mask: '999 9999' },
  { code: '+63', name: 'Filipinas', flag: '🇵🇭', mask: '999 999 9999' },
  { code: '+358', name: 'Finlândia', flag: '🇫🇮', mask: '99 999 9999' },
  { code: '+33', name: 'França', flag: '🇫🇷', mask: '9 99 99 99 99' },
  { code: '+241', name: 'Gabão', flag: '🇬🇦', mask: '9 99 99 99' },
  { code: '+220', name: 'Gâmbia', flag: '🇬🇲', mask: '999 9999' },
  { code: '+233', name: 'Gana', flag: '🇬🇭', mask: '99 999 9999' },
  { code: '+995', name: 'Geórgia', flag: '🇬🇪', mask: '999 99 99 99' },
  { code: '+350', name: 'Gibraltar', flag: '🇬🇮', mask: '99999999' },
  { code: '+1', name: 'Granada', flag: '🇬🇩', mask: '(473) 999-9999' },
  { code: '+30', name: 'Grécia', flag: '🇬🇷', mask: '999 999 9999' },
  { code: '+299', name: 'Groenlândia', flag: '🇬🇱', mask: '99 99 99' },
  { code: '+590', name: 'Guadalupe', flag: '🇬🇵', mask: '999 99 99 99' },
  { code: '+1', name: 'Guam', flag: '🇬🇺', mask: '(671) 999-9999' },
  { code: '+502', name: 'Guatemala', flag: '🇬🇹', mask: '9999 9999' },
  { code: '+224', name: 'Guiné', flag: '🇬🇳', mask: '99 99 99 99' },
  { code: '+245', name: 'Guiné-Bissau', flag: '🇬🇼', mask: '9 999999' },
  { code: '+240', name: 'Guiné Equatorial', flag: '🇬🇶', mask: '999 999 999' },
  { code: '+592', name: 'Guiana', flag: '🇬🇾', mask: '999 9999' },
  { code: '+594', name: 'Guiana Francesa', flag: '🇬🇫', mask: '999 99 99 99' },
  { code: '+509', name: 'Haiti', flag: '🇭🇹', mask: '99 99 9999' },
  { code: '+504', name: 'Honduras', flag: '🇭🇳', mask: '9999-9999' },
  { code: '+852', name: 'Hong Kong', flag: '🇭🇰', mask: '9999 9999' },
  { code: '+36', name: 'Hungria', flag: '🇭🇺', mask: '99 999 9999' },
  { code: '+967', name: 'Iêmen', flag: '🇾🇪', mask: '999 999 999' },
  { code: '+91', name: 'Índia', flag: '🇮🇳', mask: '99999 99999' },
  { code: '+62', name: 'Indonésia', flag: '🇮🇩', mask: '999-999-9999' },
  { code: '+98', name: 'Irã', flag: '🇮🇷', mask: '999 999 9999' },
  { code: '+964', name: 'Iraque', flag: '🇮🇶', mask: '999 999 9999' },
  { code: '+353', name: 'Irlanda', flag: '🇮🇪', mask: '99 999 9999' },
  { code: '+354', name: 'Islândia', flag: '🇮🇸', mask: '999 9999' },
  { code: '+972', name: 'Israel', flag: '🇮🇱', mask: '99-999-9999' },
  { code: '+39', name: 'Itália', flag: '🇮🇹', mask: '999 999 9999' },
  { code: '+1', name: 'Jamaica', flag: '🇯🇲', mask: '(876) 999-9999' },
  { code: '+81', name: 'Japão', flag: '🇯🇵', mask: '99-9999-9999' },
  { code: '+962', name: 'Jordânia', flag: '🇯🇴', mask: '9 9999 9999' },
  { code: '+965', name: 'Kuwait', flag: '🇰🇼', mask: '9999 9999' },
  { code: '+856', name: 'Laos', flag: '🇱🇦', mask: '99 99 999 999' },
  { code: '+266', name: 'Lesoto', flag: '🇱🇸', mask: '9 999 9999' },
  { code: '+371', name: 'Letônia', flag: '🇱🇻', mask: '99 999 999' },
  { code: '+961', name: 'Líbano', flag: '🇱🇧', mask: '99 999 999' },
  { code: '+231', name: 'Libéria', flag: '🇱🇷', mask: '99 999 9999' },
  { code: '+218', name: 'Líbia', flag: '🇱🇾', mask: '99-999-9999' },
  { code: '+423', name: 'Liechtenstein', flag: '🇱🇮', mask: '999 9999' },
  { code: '+370', name: 'Lituânia', flag: '🇱🇹', mask: '(9-999) 99999' },
  { code: '+352', name: 'Luxemburgo', flag: '🇱🇺', mask: '999 999 999' },
  { code: '+853', name: 'Macau', flag: '🇲🇴', mask: '9999 9999' },
  { code: '+389', name: 'Macedônia do Norte', flag: '🇲🇰', mask: '99 999 999' },
  { code: '+261', name: 'Madagascar', flag: '🇲🇬', mask: '99 99 999 99' },
  { code: '+60', name: 'Malásia', flag: '🇲🇾', mask: '99-999 9999' },
  { code: '+265', name: 'Malawi', flag: '🇲🇼', mask: '9 9999 9999' },
  { code: '+960', name: 'Maldivas', flag: '🇲🇻', mask: '999-9999' },
  { code: '+223', name: 'Mali', flag: '🇲🇱', mask: '99 99 99 99' },
  { code: '+356', name: 'Malta', flag: '🇲🇹', mask: '9999 9999' },
  { code: '+212', name: 'Marrocos', flag: '🇲🇦', mask: '99-9999-999' },
  { code: '+596', name: 'Martinica', flag: '🇲🇶', mask: '999 99 99 99' },
  { code: '+230', name: 'Maurício', flag: '🇲🇺', mask: '9999 9999' },
  { code: '+222', name: 'Mauritânia', flag: '🇲🇷', mask: '99 99 99 99' },
  { code: '+262', name: 'Mayotte', flag: '🇾🇹', mask: '999 99 99 99' },
  { code: '+52', name: 'México', flag: '🇲🇽', mask: '999 999 9999' },
  { code: '+95', name: 'Myanmar', flag: '🇲🇲', mask: '99 999 999' },
  { code: '+691', name: 'Micronésia', flag: '🇫🇲', mask: '999 9999' },
  { code: '+258', name: 'Moçambique', flag: '🇲🇿', mask: '99 999 9999' },
  { code: '+373', name: 'Moldávia', flag: '🇲🇩', mask: '9999 9999' },
  { code: '+377', name: 'Mônaco', flag: '🇲🇨', mask: '99 99 99 99' },
  { code: '+976', name: 'Mongólia', flag: '🇲🇳', mask: '99 99 9999' },
  { code: '+382', name: 'Montenegro', flag: '🇲🇪', mask: '99 999 999' },
  { code: '+1', name: 'Montserrat', flag: '🇲🇸', mask: '(664) 999-9999' },
  { code: '+264', name: 'Namíbia', flag: '🇳🇦', mask: '99 999 9999' },
  { code: '+674', name: 'Nauru', flag: '🇳🇷', mask: '999 9999' },
  { code: '+977', name: 'Nepal', flag: '🇳🇵', mask: '99-999-9999' },
  { code: '+505', name: 'Nicarágua', flag: '🇳🇮', mask: '9999 9999' },
  { code: '+227', name: 'Níger', flag: '🇳🇪', mask: '99 99 99 99' },
  { code: '+234', name: 'Nigéria', flag: '🇳🇬', mask: '999 999 9999' },
  { code: '+47', name: 'Noruega', flag: '🇳🇴', mask: '999 99 999' },
  { code: '+687', name: 'Nova Caledônia', flag: '🇳🇨', mask: '99.99.99' },
  { code: '+64', name: 'Nova Zelândia', flag: '🇳🇿', mask: '99 999 9999' },
  { code: '+968', name: 'Omã', flag: '🇴🇲', mask: '9999 9999' },
  { code: '+31', name: 'Países Baixos', flag: '🇳🇱', mask: '99 99999999' },
  { code: '+680', name: 'Palau', flag: '🇵🇼', mask: '999 9999' },
  { code: '+507', name: 'Panamá', flag: '🇵🇦', mask: '9999-9999' },
  { code: '+675', name: 'Papua-Nova Guiné', flag: '🇵🇬', mask: '999 9999' },
  { code: '+92', name: 'Paquistão', flag: '🇵🇰', mask: '999 9999999' },
  { code: '+595', name: 'Paraguai', flag: '🇵🇾', mask: '999 999999' },
  { code: '+51', name: 'Peru', flag: '🇵🇪', mask: '999 999 999' },
  { code: '+48', name: 'Polônia', flag: '🇵🇱', mask: '999 999 999' },
  { code: '+351', name: 'Portugal', flag: '🇵🇹', mask: '999 999 999' },
  { code: '+1', name: 'Porto Rico', flag: '🇵🇷', mask: '(787) 999-9999' },
  { code: '+254', name: 'Quênia', flag: '🇰🇪', mask: '999 999999' },
  { code: '+996', name: 'Quirguistão', flag: '🇰🇬', mask: '999 999 999' },
  { code: '+44', name: 'Reino Unido', flag: '🇬🇧', mask: '99999 999999' },
  { code: '+236', name: 'República Centro-Africana', flag: '🇨🇫', mask: '99 99 99 99' },
  { code: '+243', name: 'República Democrática do Congo', flag: '🇨🇩', mask: '999 999 999' },
  { code: '+1', name: 'República Dominicana', flag: '🇩🇴', mask: '(809) 999-9999' },
  { code: '+420', name: 'República Tcheca', flag: '🇨🇿', mask: '999 999 999' },
  { code: '+262', name: 'Reunião', flag: '🇷🇪', mask: '999 99 99 99' },
  { code: '+40', name: 'Romênia', flag: '🇷🇴', mask: '999 999 999' },
  { code: '+250', name: 'Ruanda', flag: '🇷🇼', mask: '999 999 999' },
  { code: '+7', name: 'Rússia', flag: '🇷🇺', mask: '999 999-99-99' },
  { code: '+685', name: 'Samoa', flag: '🇼🇸', mask: '99 9999' },
  { code: '+378', name: 'San Marino', flag: '🇸🇲', mask: '9999 999999' },
  { code: '+1', name: 'Santa Lúcia', flag: '🇱🇨', mask: '(758) 999-9999' },
  { code: '+239', name: 'São Tomé e Príncipe', flag: '🇸🇹', mask: '99 99999' },
  { code: '+221', name: 'Senegal', flag: '🇸🇳', mask: '99 999 99 99' },
  { code: '+232', name: 'Serra Leoa', flag: '🇸🇱', mask: '99 999999' },
  { code: '+381', name: 'Sérvia', flag: '🇷🇸', mask: '99 999 9999' },
  { code: '+248', name: 'Seychelles', flag: '🇸🇨', mask: '9 999 999' },
  { code: '+963', name: 'Síria', flag: '🇸🇾', mask: '99 9999 999' },
  { code: '+252', name: 'Somália', flag: '🇸🇴', mask: '9 999 999' },
  { code: '+94', name: 'Sri Lanka', flag: '🇱🇰', mask: '99 999 9999' },
  { code: '+27', name: 'África do Sul', flag: '🇿🇦', mask: '99 999 9999' },
  { code: '+249', name: 'Sudão', flag: '🇸🇩', mask: '99 999 9999' },
  { code: '+211', name: 'Sudão do Sul', flag: '🇸🇸', mask: '99 999 9999' },
  { code: '+46', name: 'Suécia', flag: '🇸🇪', mask: '99-999 99 99' },
  { code: '+41', name: 'Suíça', flag: '🇨🇭', mask: '99 999 99 99' },
  { code: '+597', name: 'Suriname', flag: '🇸🇷', mask: '999-9999' },
  { code: '+992', name: 'Tajiquistão', flag: '🇹🇯', mask: '99 999 9999' },
  { code: '+66', name: 'Tailândia', flag: '🇹🇭', mask: '99 999 9999' },
  { code: '+255', name: 'Tanzânia', flag: '🇹🇿', mask: '99 999 9999' },
  { code: '+670', name: 'Timor-Leste', flag: '🇹🇱', mask: '999 9999' },
  { code: '+228', name: 'Togo', flag: '🇹🇬', mask: '99 99 99 99' },
  { code: '+676', name: 'Tonga', flag: '🇹🇴', mask: '999 9999' },
  { code: '+1', name: 'Trinidad e Tobago', flag: '🇹🇹', mask: '(868) 999-9999' },
  { code: '+216', name: 'Tunísia', flag: '🇹🇳', mask: '99 999 999' },
  { code: '+993', name: 'Turcomenistão', flag: '🇹🇲', mask: '9 999 9999' },
  { code: '+90', name: 'Turquia', flag: '🇹🇷', mask: '999 999 9999' },
  { code: '+688', name: 'Tuvalu', flag: '🇹🇻', mask: '999999' },
  { code: '+380', name: 'Ucrânia', flag: '🇺🇦', mask: '99 999 9999' },
  { code: '+256', name: 'Uganda', flag: '🇺🇬', mask: '999 999999' },
  { code: '+598', name: 'Uruguai', flag: '🇺🇾', mask: '9 999 9999' },
  { code: '+998', name: 'Uzbequistão', flag: '🇺🇿', mask: '99 999 99 99' },
  { code: '+678', name: 'Vanuatu', flag: '🇻🇺', mask: '99 99999' },
  { code: '+58', name: 'Venezuela', flag: '🇻🇪', mask: '999-9999999' },
  { code: '+84', name: 'Vietnã', flag: '🇻🇳', mask: '99 9999 9999' },
  { code: '+681', name: 'Wallis e Futuna', flag: '🇼🇫', mask: '99 99 99' },
  { code: '+260', name: 'Zâmbia', flag: '🇿🇲', mask: '99 999 9999' },
  { code: '+263', name: 'Zimbábue', flag: '🇿🇼', mask: '99 999 9999' },
];

// Adicionar ID único para cada país baseado no índice
const countryCodes = countryCodesRaw.map((country, index) => ({
  ...country,
  id: index.toString(),
}));

// Função para aplicar máscara ao telefone
const applyPhoneMask = (value: string, mask: string) => {
  if (!value) return '';
  const numbers = value.replace(/\D/g, '');
  let result = '';
  let numberIndex = 0;
  
  for (let i = 0; i < mask.length && numberIndex < numbers.length; i++) {
    if (mask[i] === '9') {
      result += numbers[numberIndex];
      numberIndex++;
    } else {
      result += mask[i];
    }
  }
  
  return result;
};

// Valores considerados como "true" para o campo Administrator (strings)
const ADMIN_TRUTHY_VALUES = new Set([
  's', 'sim', 'yes', 'y', 'true', 't', '1', '2', 'on', 'ativo', 'active'
]);

// Função para verificar se o usuário é administrador
// Aceita boolean, string, number ou undefined/null
const isAdministrator = (value: string | boolean | number | null | undefined): boolean => {
  if (value === null || value === undefined) return false;
  
  // Se for boolean, retorna direto
  if (typeof value === 'boolean') return value;
  
  // Se for number, considera 1 ou 2 como true
  if (typeof value === 'number') return value === 1 || value === 2;
  
  // Se for string, normaliza e verifica no Set
  const normalized = value.toString().toLowerCase().trim();
  return ADMIN_TRUTHY_VALUES.has(normalized);
};

// Esquema de validação para edição de perfil
const createProfileSchema = (t: (key: TranslationKey) => string) => z.object({
  fullName: z.string().min(3, { message: t('fullNameRequired') }),
  nickname: z.string().optional().nullable(),
  email: z.string().email({ message: t('invalidEmail') }).optional().nullable(),
  countryId: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  avatar: z.string().optional().nullable(),
});

type EditProfileFormValues = {
  fullName: string;
  nickname: string | null;
  email: string | null;
  countryId: string | null;
  phone: string | null;
  avatar: string | null;
};

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export default function EditProfileDialogReact19({ open, onOpenChange, user }: EditProfileDialogProps) {
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user.avatar || null);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [countryCodeOpen, setCountryCodeOpen] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [rubotData, setRubotData] = useState<{
    administrator?: string | boolean | number;
    department?: string;
    profileName?: string;
    userIdOld?: string;
  } | null>(null);

  // Criando o schema de validação
  const editProfileSchema = createProfileSchema(t);

  // Encontrar o país pelo código do usuário
  const defaultCountry = countryCodes.find(c => c.code === '+55')!; // Brasil como fallback
  const userCountry = countryCodes.find(c => c.code === user.countryCode) || defaultCountry;

  // Inicialização do formulário com dados do usuário
  const form = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      fullName: user.fullName || '',
      nickname: user.nickname || '',
      email: user.email || '',
      countryId: userCountry.id,
      phone: user.phone || '',
      avatar: user.avatar || '',
    },
  });

  // Resetar o formulário quando o dialog for aberto ou quando os dados do usuário mudarem
  useEffect(() => {
    if (open && user.id) {
      // Tentar buscar dados atualizados da API RuBOT
      const fetchRubotData = async () => {
        setIsLoadingData(true);
        try {
          const response = await fetch(`/api/users/${user.id}/rubot`);
          console.log('Resposta do RuBOT - Status:', response.status, 'OK:', response.ok);
          
          if (response.ok) {
            const data = await response.json();
            console.log('Dados do RuBOT carregados:', data);
            
            // Armazenar dados adicionais do RuBOT
            setRubotData({
              administrator: data.administrator,
              department: data.department,
              profileName: data.profileName,
              userIdOld: data.userIdOld,
            });
            
            // Usar dados do RuBOT se disponíveis
            const currentUserCountry = countryCodes.find(c => c.code === data.countryCode) || defaultCountry;
            
            // Aplicar máscara no telefone
            const phoneNumber = data.phone || user.phone || '';
            const maskedPhone = phoneNumber ? applyPhoneMask(phoneNumber, currentUserCountry.mask) : '';
            
            form.reset({
              fullName: data.fullName || user.fullName || '',
              nickname: data.nickname || user.nickname || '',
              email: data.email || user.email || '',
              countryId: currentUserCountry.id,
              phone: maskedPhone,
              avatar: data.avatar || user.avatar || '',
            });
            setAvatarPreview(data.avatar || user.avatar || null);
          } else if (response.status === 401) {
            // Acesso negado - token sem permissão na API RuBOT
            const errorData = await response.json().catch(() => ({}));
            console.log('Acesso negado na API (401):', errorData);
            
            toast({
              title: t('accessDenied.title') || 'Acesso Negado',
              description: t('accessDenied.description') || 'O token de acesso não tem permissão para acessar este recurso da API.',
              variant: 'destructive',
            });
            
            // Usar dados locais
            const currentUserCountry = countryCodes.find(c => c.code === user.countryCode) || defaultCountry;
            const phoneNumber = user.phone || '';
            const maskedPhone = phoneNumber ? applyPhoneMask(phoneNumber, currentUserCountry.mask) : '';
            
            form.reset({
              fullName: user.fullName || '',
              nickname: user.nickname || '',
              email: user.email || '',
              countryId: currentUserCountry.id,
              phone: maskedPhone,
              avatar: user.avatar || '',
            });
            setAvatarPreview(user.avatar || null);
          } else {
            // Se não houver integração RuBOT ou houver erro, usar dados locais
            console.log('Usando dados locais (RuBOT não disponível) - Status:', response.status);
            const currentUserCountry = countryCodes.find(c => c.code === user.countryCode) || defaultCountry;
            const phoneNumber = user.phone || '';
            const maskedPhone = phoneNumber ? applyPhoneMask(phoneNumber, currentUserCountry.mask) : '';
            
            form.reset({
              fullName: user.fullName || '',
              nickname: user.nickname || '',
              email: user.email || '',
              countryId: currentUserCountry.id,
              phone: maskedPhone,
              avatar: user.avatar || '',
            });
            setAvatarPreview(user.avatar || null);
          }
        } catch (error) {
          // Em caso de erro, usar dados locais
          console.error('Erro ao buscar dados do Usuario:', error);
          const currentUserCountry = countryCodes.find(c => c.code === user.countryCode) || defaultCountry;
          const phoneNumber = user.phone || '';
          const maskedPhone = phoneNumber ? applyPhoneMask(phoneNumber, currentUserCountry.mask) : '';
          
          form.reset({
            fullName: user.fullName || '',
            nickname: user.nickname || '',
            email: user.email || '',
            countryId: currentUserCountry.id,
            phone: maskedPhone,
            avatar: user.avatar || '',
          });
          setAvatarPreview(user.avatar || null);
        } finally {
          setIsLoadingData(false);
        }
      };

      fetchRubotData();
    } else if (!open) {
      // Reset loading state when dialog closes
      setIsLoadingData(false);
      setRubotData(null);
      setPendingAvatarFile(null);
      
      // Revogar blob URL se existir para evitar memory leak
      if (avatarPreview && avatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview);
      }
      setAvatarPreview(user.avatar || null);
    }
  }, [open, user.id, user.fullName, user.nickname, user.email, user.countryCode, user.phone, user.avatar, form, defaultCountry, toast, t]);

  const onSubmit = async (data: EditProfileFormValues) => {
    if (!user.id) return;
    
    setIsSubmitting(true);
    try {
      let avatarUrl = data.avatar;
      
      // Se há um arquivo pendente, fazer upload primeiro
      if (pendingAvatarFile) {
        const formData = new FormData();
        formData.append('avatar', pendingAvatarFile);
        
        const response = await fetch('/api/upload/avatar', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });
        
        if (!response.ok) {
          throw new Error('Erro ao fazer upload do avatar');
        }
        
        const uploadData = await response.json();
        avatarUrl = uploadData.url;
        
        // Atualizar o form com a nova URL para permitir retry se o PATCH falhar
        form.setValue('avatar', avatarUrl);
      }
      
      // Converter countryId de volta para countryCode para o backend
      const selectedCountry = countryCodes.find(c => c.id === data.countryId);
      const submitData = {
        fullName: data.fullName,
        nickname: data.nickname,
        email: data.email,
        countryCode: selectedCountry?.code || null,
        phone: data.phone,
        avatar: avatarUrl,
      };
      
      await apiRequest('PATCH', `/api/users/${user.id}`, submitData);
      
      // Limpar o arquivo pendente SOMENTE após sucesso completo
      setPendingAvatarFile(null);
      
      // Atualizar cache do usuário
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      
      toast({
        title: t('profileUpdated') || 'Perfil atualizado',
        description: t('profileUpdatedDescription') || 'Suas informações de perfil foram atualizadas com sucesso.',
      });
      
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      
      toast({
        title: t('profileUpdateError') || 'Erro ao atualizar perfil',
        description: t('profileUpdateErrorDescription') || 'Ocorreu um erro ao atualizar seu perfil. Por favor, tente novamente.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Função para lidar com a alteração do avatar
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Verificar o tamanho do arquivo (máximo 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: t('fileTooLarge') || 'Arquivo muito grande',
        description: t('fileTooLargeDescription') || 'O tamanho máximo permitido é 5MB.',
        variant: 'destructive',
      });
      return;
    }
    
    // Verificar o tipo do arquivo
    if (!['image/jpeg', 'image/png', 'image/gif'].includes(file.type)) {
      toast({
        title: t('invalidFileType') || 'Tipo de arquivo inválido',
        description: t('invalidFileTypeDescription') || 'Apenas imagens JPEG, PNG e GIF são permitidas.',
        variant: 'destructive',
      });
      return;
    }
    
    // Revogar URL anterior se existir (evitar memory leak)
    if (avatarPreview && avatarPreview.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }
    
    // Criar uma URL para previsualização local
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);
    
    // Guardar o arquivo para fazer upload ao salvar
    setPendingAvatarFile(file);
  };

  // Função para obter a primeira letra do nome para o fallback do avatar
  const getNameInitial = () => {
    const fullName = form.getValues('fullName');
    return fullName ? fullName.charAt(0).toUpperCase() : 'U';
  };

  return (
    <React19Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('editProfile')}
      className="max-w-md"
    >
      {isLoadingData ? (
        <div className="space-y-4 py-4">
          <div className="flex flex-col items-center space-y-2 mb-6">
            <div className="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse"></div>
            <div className="h-3 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
          </div>
          <div className="space-y-3">
            {/* Nome completo */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            {/* Apelido */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            {/* Email */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            {/* País (DDI) */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            {/* WhatsApp */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            {/* Administrador (Toggle) */}
            <div className="flex items-center justify-between">
              <div className="h-5 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
              <div className="h-6 w-11 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse"></div>
            </div>
            {/* Departamento */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            {/* Perfil de Acesso */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
          </div>
        </div>
      ) : (
        <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Área do Avatar */}
          <div className="flex flex-col items-center space-y-4 mb-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={avatarPreview || ''} alt={form.getValues('fullName')} />
              <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xl font-bold">
                {getNameInitial()}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex flex-col items-center gap-2">
              <label htmlFor="avatar-upload" className="cursor-pointer text-sm text-primary hover:underline">
                {t('changeAvatar') || 'Alterar avatar'}
              </label>
              <input
                id="avatar-upload"
                type="file"
                accept="image/png, image/jpeg, image/gif"
                className="hidden"
                onChange={handleAvatarChange}
              />
              <p className="text-xs text-muted-foreground text-center">
                {t('avatarUploadInfo')}
              </p>
            </div>
          </div>
          
          {/* Campo de Nome Completo */}
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('fullName')}</FormLabel>
                <FormControl>
                  <Input {...field} data-testid="input-fullname" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Campo de Apelido */}
          <FormField
            control={form.control}
            name="nickname"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('nickname') || 'Apelido'}</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value || ''} data-testid="input-nickname" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Campo de Email (Read Only) */}
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input 
                    type="email" 
                    {...field} 
                    value={field.value || ''} 
                    readOnly 
                    className="bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                    data-testid="input-email"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Campo de País (DDI) - Movido para cá */}
          <FormField
            control={form.control}
            name="countryId"
            render={({ field }) => {
              const selectedCountry = countryCodes.find(c => c.id === field.value);
              
              return (
                <FormItem className="flex flex-col">
                  <FormLabel>{t('countryCode') || 'País (DDI)'}</FormLabel>
                  <Popover open={countryCodeOpen} onOpenChange={setCountryCodeOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={countryCodeOpen}
                          className={cn(
                            "w-full justify-between",
                            !field.value && "text-muted-foreground"
                          )}
                          data-testid="select-countrycode"
                          type="button"
                        >
                          {selectedCountry ? (
                            <span>{selectedCountry.flag} {selectedCountry.name} ({selectedCountry.code})</span>
                          ) : (
                            t('selectCountry')
                          )}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent 
                      className="w-[400px] p-0" 
                      align="start"
                      onOpenAutoFocus={(e) => e.preventDefault()}
                      onCloseAutoFocus={(e) => e.preventDefault()}
                      onPointerDownOutside={(e) => e.preventDefault()}
                      onInteractOutside={(e) => e.preventDefault()}
                    >
                      <Command>
                        <CommandInput placeholder={t('searchCountryPlaceholder')} />
                        <CommandList>
                          <CommandEmpty>{t('noCountryFound')}</CommandEmpty>
                          <CommandGroup>
                            {countryCodes.map((country) => (
                              <CommandItem
                                key={country.id}
                                value={`${country.name} ${country.code}`}
                                onSelect={() => {
                                  field.onChange(country.id);
                                  setCountryCodeOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    field.value === country.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {country.flag} {country.name} ({country.code})
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
          
          {/* Campo de WhatsApp - Movido para cá */}
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => {
              const selectedCountry = countryCodes.find(
                c => c.id === form.watch('countryId')
              ) || defaultCountry;
              
              return (
                <FormItem>
                  <FormLabel>{t('whatsapp') || 'WhatsApp'}</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      value={field.value || ''} 
                      onChange={(e) => {
                        const masked = applyPhoneMask(e.target.value, selectedCountry.mask);
                        field.onChange(masked);
                      }}
                      placeholder={selectedCountry.mask}
                      data-testid="input-whatsapp"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
          
          {/* Novos campos read-only da API RuBOT */}
          {rubotData && (
            <>
              {/* Campo de Administrador (Toggle Switch) */}
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                <div className="space-y-0.5">
                  <FormLabel>{t('administrator') || 'Administrador'}</FormLabel>
                </div>
                <FormControl>
                  <Switch
                    checked={isAdministrator(rubotData.administrator)}
                    disabled
                    data-testid="switch-administrator"
                  />
                </FormControl>
              </FormItem>
              
              {/* Campo de Departamento (Read Only) */}
              <FormItem>
                <FormLabel>{t('department') || 'Departamento'}</FormLabel>
                <FormControl>
                  <Input 
                    value={rubotData.department || ''} 
                    readOnly 
                    className="bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                    data-testid="input-department"
                  />
                </FormControl>
              </FormItem>
              
              {/* Campo de Perfil de Acesso (Read Only) */}
              <FormItem>
                <FormLabel>{t('profileName') || 'Perfil de Acesso'}</FormLabel>
                <FormControl>
                  <Input 
                    value={rubotData.profileName || ''} 
                    readOnly 
                    className="bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                    data-testid="input-profilename"
                  />
                </FormControl>
              </FormItem>
              
              {/* Campo de UserIdOld (Read Only) */}
              <FormItem>
                <FormLabel className="text-xs text-gray-500">ID Antigo</FormLabel>
                <FormControl>
                  <Input 
                    value={rubotData.userIdOld || ''} 
                    readOnly 
                    className="bg-gray-100 dark:bg-gray-800 cursor-not-allowed text-xs"
                    data-testid="input-useridold"
                  />
                </FormControl>
              </FormItem>
            </>
          )}
          
          {/* Botões de ação */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (t('saving') || 'Salvando...') : (t('save') || 'Salvar')}
            </Button>
          </div>
        </form>
        </Form>
      )}
    </React19Dialog>
  );
}