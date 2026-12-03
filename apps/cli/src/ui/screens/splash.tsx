import { Text, useInput } from 'ink';
import { useEffect } from 'react';
import { Welcome } from '../components/index.js';
import { gruvbox } from '../../modules/theme/index.js';

export function Splash({ onDone }: { onDone: () => void }) {
  useInput(() => onDone());
  useEffect(() => {
    const id = setTimeout(onDone, 2200);
    return () => clearTimeout(id);
  }, [onDone]);
  return (
    <Welcome stacked>
      <Text color={gruvbox.gray}>press any key</Text>
    </Welcome>
  );
}
