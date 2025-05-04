import React from 'react';
import { useThemeContext } from '@/lib/ThemeContext';
import boltContactLightImg from '../assets/icons/BoltContactLight.png';
import boltContactDarkImg from '../assets/icons/BoltContactDark.png';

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
  
  // Escolher a imagem com base no tema atual
  const defaultAvatarSrc = theme === 'dark' ? boltContactDarkImg : boltContactLightImg;
  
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
  
  // Se for o avatar padrão (imgUser.png), usar nossa imagem personalizada
  if (isDefaultAvatar) {
    return (
      <img 
        src={defaultAvatarSrc} 
        alt={name} 
        className={baseClasses}
      />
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