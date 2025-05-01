/// <reference types="vite/client" />

// Declaração para permitir importação de SVG
declare module '*.svg' {
  import React = require('react');
  export const ReactComponent: React.FC<React.SVGProps<SVGSVGElement>>;
  const src: string;
  export default src;
}