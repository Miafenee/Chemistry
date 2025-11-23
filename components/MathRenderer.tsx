
import React from 'react';
import katex from 'katex';

interface MathRendererProps {
  text: string;
  className?: string;
}

const MathRenderer: React.FC<MathRendererProps> = ({ text, className = '' }) => {
  // Regex splits text into parts:
  // 1. $$...$$ OR \[...\] for block math
  // 2. $...$ OR \(...\) for inline math
  // 3. Normal text
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$(?:\\.|[^$])+\$|\\\((?:\\.|[^)])+\\\))/g);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        // Check for Block Math: $$...$$ or \[...\]
        if ((part.startsWith('$$') && part.endsWith('$$')) || (part.startsWith('\\[') && part.endsWith('\\]'))) {
          try {
            const math = part.startsWith('$$') ? part.slice(2, -2) : part.slice(2, -2);
            const html = katex.renderToString(math, { 
              displayMode: true, 
              throwOnError: false,
              strict: false // Allow unicode (Hungarian chars) without warnings
            });
            return (
              <div 
                key={index} 
                className="my-4 px-2 py-4 overflow-x-auto overflow-y-hidden text-center scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-600"
                dangerouslySetInnerHTML={{ __html: html }} 
              />
            );
          } catch (e) {
            return <span key={index} className="text-red-500 text-xs">{part}</span>;
          }
        } 
        // Check for Inline Math: $...$ or \(...\)
        else if ((part.startsWith('$') && part.endsWith('$')) || (part.startsWith('\\(') && part.endsWith('\\)'))) {
          try {
            const math = part.startsWith('$') ? part.slice(1, -1) : part.slice(2, -2);
            const html = katex.renderToString(math, { 
              displayMode: false, 
              throwOnError: false,
              strict: false // Allow unicode (Hungarian chars) without warnings
            });
            return <span key={index} dangerouslySetInnerHTML={{ __html: html }} />;
          } catch (e) {
            return <span key={index} className="text-red-500 text-xs">{part}</span>;
          }
        } else {
          return <span key={index}>{part}</span>;
        }
      })}
    </span>
  );
};

export default MathRenderer;
