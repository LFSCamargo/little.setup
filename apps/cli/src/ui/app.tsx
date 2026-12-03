import { Box, useApp } from 'ink';
import { useCallback, useEffect, useState } from 'react';
import {
  fetchCatalog,
  fetchHello,
  type Action,
  type Group,
  type ItemInfo,
} from '../modules/engine/index.js';
import { Loader } from './components/index.js';
import { GroupScreen, Home, RunScreen, Splash, type HomeChoice } from './screens/index.js';

type Route =
  | { name: 'splash' }
  | { name: 'home' }
  | { name: 'group'; group: Group }
  | { name: 'loading-all'; action: Action }
  | { name: 'run'; action: Action; items: ItemInfo[]; dryRun: boolean; back: Route };

const NO_ENGINE = 'engine unavailable — run: bun run build:engine';

export function App() {
  const { exit } = useApp();
  const [route, setRoute] = useState<Route>({ name: 'splash' });
  const [info, setInfo] = useState('…');

  useEffect(() => {
    let cancelled = false;
    fetchHello()
      .then((h) => {
        if (!cancelled) setInfo(h ? `engine v${h.version} · ${h.os} ${h.arch}` : NO_ENGINE);
      })
      .catch(() => {
        if (!cancelled) setInfo(NO_ENGINE);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (route.name !== 'loading-all') return;
    let cancelled = false;
    fetchCatalog()
      .then((items) => {
        if (cancelled) return;
        const picked = items.filter(
          (i) => i.supported && (route.action === 'check' || i.installed),
        );
        setRoute({
          name: 'run',
          action: route.action,
          items: picked,
          dryRun: false,
          back: { name: 'home' },
        });
      })
      .catch(() => {
        if (!cancelled) setRoute({ name: 'home' });
      });
    return () => {
      cancelled = true;
    };
  }, [route]);

  const toHome = useCallback(() => setRoute({ name: 'home' }), []);
  const choose = useCallback(
    (c: HomeChoice) => {
      if (c.kind === 'quit') exit();
      else if (c.kind === 'group') setRoute({ name: 'group', group: c.group });
      else setRoute({ name: 'loading-all', action: c.action });
    },
    [exit],
  );

  switch (route.name) {
    case 'splash':
      return <Splash onDone={toHome} />;
    case 'home':
      return <Home info={info} onChoose={choose} />;
    case 'group':
      return (
        <GroupScreen
          key={route.group}
          group={route.group}
          onBack={toHome}
          onRun={(r) => setRoute({ name: 'run', ...r, back: route })}
        />
      );
    case 'loading-all':
      return (
        <Box paddingX={2} paddingY={1}>
          <Loader label="scanning everything" />
        </Box>
      );
    case 'run':
      return (
        <RunScreen
          key={Date.now()}
          action={route.action}
          items={route.items}
          dryRun={route.dryRun}
          onExit={() => setRoute(route.back)}
        />
      );
  }
}
