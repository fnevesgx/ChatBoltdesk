import { useState, useEffect } from 'react';

type MobilePanel = 'contacts' | 'chat' | 'profile';

const useMobileView = () => {
  const [isMobile, setIsMobile] = useState(false);
  const [activeMobilePanel, setActiveMobilePanel] = useState<MobilePanel>('contacts');

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);

    return () => {
      window.removeEventListener('resize', checkIsMobile);
    };
  }, []);

  useEffect(() => {
    // If switching to desktop view, reset the active panel
    if (!isMobile) {
      setActiveMobilePanel('contacts');
    }
  }, [isMobile]);

  return {
    isMobile,
    activeMobilePanel,
    setActiveMobilePanel
  };
};

export default useMobileView;
