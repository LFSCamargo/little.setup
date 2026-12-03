import { useEffect, useState } from 'react';

export function useTypewriter(text: string, ms = 22): string {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const id = setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          clearInterval(id);
          return v;
        }
        return v + 1;
      });
    }, ms);
    return () => clearInterval(id);
  }, [text, ms]);
  return text.slice(0, n);
}
