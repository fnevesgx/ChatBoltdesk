import React from 'react';
import { useThemeContext } from '@/lib/ThemeContext';

interface ContactAvatarProps {
  avatar?: string | null;
  name: string;
  size?: 'small' | 'medium' | 'large';
  showBorder?: boolean;
  className?: string;
}

/**
 * Componente reutilizável para avatares de contato
 * Se o avatar terminar com "imgUser.png", usa uma imagem padrão do Boltdesk
 * Suporte para diversos tamanhos e personalização via className
 */
const ContactAvatar: React.FC<ContactAvatarProps> = ({
  avatar,
  name,
  size = 'medium',
  showBorder = false,
  className = '',
}) => {
  const { theme } = useThemeContext();
  
  // Dimensões de acordo com o tamanho
  const dimensions = {
    small: 'w-10 h-10',
    medium: 'w-12 h-12',
    large: 'w-24 h-24'
  };
  
  // Tamanho do texto para fallback
  const textSize = {
    small: 'text-base',
    medium: 'text-lg',
    large: 'text-2xl'
  };
  
  // Borda, se solicitada
  const border = showBorder ? 'border-4 border-white shadow-md' : '';
  
  // Classes base
  const baseClasses = `${dimensions[size]} rounded-full object-cover ${border} ${className}`;
  
  // Verificar se o avatar termina com imgUser.png ou imguser.png (case insensitive)
  const isDefaultAvatar = avatar?.toLowerCase().endsWith('imguser.png');
  
  // Usar gradiente baseado no tema para o avatar padrão do BoltDesk
  const gradient = theme === 'dark'
    ? 'linear-gradient(135deg, #4f46e5 0%, #7e3af2 100%)'
    : 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)';
  
  // Se tiver avatar e não for o padrão, mostrar o avatar
  if (avatar && !isDefaultAvatar) {
    return (
      <img 
        src={avatar} 
        alt={name} 
        className={baseClasses}
      />
    );
  }
  
  // Se for o avatar padrão (imgUser.png), usar um avatar gerado com a letra B de BoltDesk
  if (isDefaultAvatar) {
    return (
      <div 
        className={`${baseClasses} flex items-center justify-center text-white font-bold ${textSize[size]} shadow-inner`}
        style={{ background: gradient, boxShadow: 'inset 0 2px 4px 0 rgba(255, 255, 255, 0.1)' }}>
        B
      </div>
    );
  }
  
  // Sem avatar, mostrar iniciais
  return (
    <div className={`${baseClasses} bg-gradient-to-r from-blue-400 to-violet-500 flex items-center justify-center text-white font-bold ${textSize[size]}`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
};

export default ContactAvatar;