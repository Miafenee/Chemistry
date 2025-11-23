
import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';

// Declare SmiDrawer types roughly
declare global {
  interface Window {
    SmilesDrawer: {
      Drawer: new (options: any) => any;
      parse: (smiles: string, successCallback: (tree: any) => void, errorCallback: (err: any) => void) => void;
    };
  }
}

interface SmilesRendererProps {
  smiles: string;
  className?: string;
  isDarkMode: boolean;
}

const SmilesRenderer: React.FC<SmilesRendererProps> = ({ smiles, className, isDarkMode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
    if (!canvasRef.current || !window.SmilesDrawer) return;

    // Safety check: if string implies a reaction (contains >), don't even try parsing
    if (smiles.includes('>') || smiles.includes('>>')) {
        setHasError(true);
        return;
    }

    const options = {
      width: canvasRef.current.clientWidth || 600,
      height: 300,
      padding: 20,
      bondThickness: 1.5,
      fontSizeLarge: 18, 
      fontSizeSmall: 12,
      themes: {
        dark: {
          C: '#fff',
          O: '#ff5252',
          N: '#448aff',
          F: '#9ccc65',
          CL: '#9ccc65',
          BR: '#795548',
          I: '#9575cd',
          BACKGROUND: 'transparent'
        },
        light: {
          C: '#222',
          O: '#e53935',
          N: '#1e88e5',
          F: '#7cb342',
          CL: '#7cb342',
          BR: '#5d4037',
          I: '#673ab7',
          BACKGROUND: 'transparent'
        }
      }
    };

    try {
      const drawer = new window.SmilesDrawer.Drawer(options);
      
      window.SmilesDrawer.parse(smiles, (tree) => {
        if (canvasRef.current) {
          drawer.draw(tree, canvasRef.current, isDarkMode ? 'dark' : 'light');
        }
      }, (err) => {
        console.warn('SmilesDrawer Parsing Error:', err);
        setHasError(true);
      });
    } catch (e) {
      console.error('SmilesDrawer Exception:', e);
      setHasError(true);
    }

  }, [smiles, isDarkMode]);

  if (hasError) {
    return (
      <div className={`w-full p-4 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/10 rounded-lg flex flex-col items-center justify-center text-center ${className}`}>
        <AlertTriangle className="w-8 h-8 text-red-500 mb-2" />
        <p className="text-sm text-red-700 dark:text-red-400 font-medium">A molekula megjelenítése sikertelen.</p>
        <code className="mt-2 text-xs bg-red-100 dark:bg-red-900/30 px-2 py-1 rounded text-red-800 dark:text-red-300 font-mono break-all max-w-full">
          {smiles}
        </code>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className={`w-full flex justify-center ${className}`}>
      <canvas 
        ref={canvasRef} 
        width={600} 
        height={300}
        className="max-w-full h-auto"
      />
    </div>
  );
};

export default SmilesRenderer;
