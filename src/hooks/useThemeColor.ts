import { useEffect, useState } from 'react';

export function useThemeColor(varName: string): string {
  const [color, setColor] = useState('#0891b2');

  useEffect(() => {
    const update = () => {
      const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
      if (value) setColor(value);
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [varName]);

  return color;
}

export function useThemeColors(varNames: string[]): string[] {
  const [colors, setColors] = useState<string[]>(varNames.map(() => '#0891b2'));

  useEffect(() => {
    const update = () => {
      const vals = varNames.map((v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#0891b2');
      setColors(vals);
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [varNames.join(',')]);

  return colors;
}
