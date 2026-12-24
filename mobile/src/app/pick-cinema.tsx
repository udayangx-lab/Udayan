import {router} from 'expo-router';
import {LocateFixed} from 'lucide-react-native';
import {useEffect, useRef, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {CinemaCard, distanceText, kilometres, placeAllowed, whereAmI} from '@/components/cinemas';
import {Banner, Button, cheer, T} from '@/components/ui';
import {useApp} from '@/lib/app-state';
import {c, gutter} from '@/lib/theme';

export default function PickCinema() {
  const {start, prefs, chooseCinema} = useApp(), {top, bottom} = useSafeAreaInsets(), [chosen, setChosen] = useState(prefs.cinema), [busy, setBusy] = useState(false), [away, setAway] = useState<Record<string, number>>({}), [note, setNote] = useState(''), touched = useRef(false);
  const cinemas = start?.cinemas || [];
  const locate = async (quiet = false) => {
    setBusy(true); setNote('');
    const here = await whereAmI(quiet); setBusy(false);
    if (!here) {if (!quiet) setNote('We couldn’t find your location. Choose your cinema below.'); return;}
    const distances = Object.fromEntries(cinemas.map(cinema => [cinema.id, kilometres(here, cinema.coordinates)]));
    setAway(distances); if (!touched.current) setChosen([...cinemas].sort((a, b) => distances[a.id] - distances[b.id])[0]?.id || '');
  };
  // With location allowed, the nearest cinema is already picked; the person only has to agree.
  useEffect(() => {if (!prefs.cinema) void placeAllowed().then(ok => {if (ok) void locate(true);});
  // Once, when the screen opens.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <View style={{flex: 1, backgroundColor: c.night}}><ScrollView contentContainerStyle={{flexGrow: 1, paddingTop: top + 34, paddingHorizontal: gutter, paddingBottom: 20, gap: 14}}>
    <T as="hero" color="#fff">Which Udayan is yours?</T><T color={c.onDarkSoft} style={{marginBottom: 8}}>We’ll open on its shows. You can switch any time.</T>
    <Button label="Find the nearest" kind="glass" icon={LocateFixed} busy={busy} onPress={() => {touched.current = false; void locate();}}/>{note ? <Banner tone="plain" text={note}/> : null}
    {cinemas.map(cinema => <CinemaCard key={cinema.id} cinema={cinema} chosen={chosen === cinema.id} note={cinema.id in away ? distanceText(away[cinema.id]) : undefined} onPress={() => {touched.current = true; setChosen(cinema.id);}}/>)}
  </ScrollView><View style={{paddingHorizontal: gutter, paddingBottom: bottom + 18}}><Button label="See the shows" disabled={!chosen} onPress={() => {chooseCinema(chosen); cheer(); router.replace('/');}}/></View></View>;
}
