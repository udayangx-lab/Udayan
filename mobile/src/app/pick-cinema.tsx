import {router} from 'expo-router';
import {LocateFixed} from 'lucide-react-native';
import {useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {CinemaCard, distanceText, kilometres, whereAmI} from '@/components/cinemas';
import {Banner, Button, cheer, T} from '@/components/ui';
import {useApp} from '@/lib/app-state';
import {c, gutter} from '@/lib/theme';

export default function PickCinema() {
  const {start, prefs, chooseCinema} = useApp(), {top, bottom} = useSafeAreaInsets(), [chosen, setChosen] = useState(prefs.cinema), [busy, setBusy] = useState(false), [away, setAway] = useState<Record<string, number>>({}), [note, setNote] = useState('');
  const cinemas = start?.cinemas || [];
  const locate = async () => {
    setBusy(true); setNote('');
    const here = await whereAmI(); setBusy(false);
    if (!here) {setNote('We couldn’t find your location. Choose your cinema below.'); return;}
    const distances = Object.fromEntries(cinemas.map(cinema => [cinema.id, kilometres(here, cinema.coordinates)]));
    setAway(distances); setChosen([...cinemas].sort((a, b) => distances[a.id] - distances[b.id])[0]?.id || '');
  };
  return <View style={{flex: 1, backgroundColor: c.night}}><ScrollView contentContainerStyle={{flexGrow: 1, paddingTop: top + 34, paddingHorizontal: gutter, paddingBottom: 20, gap: 14}}>
    <T as="hero" color="#fff">Which Udayan is yours?</T><T color={c.onDarkSoft} style={{marginBottom: 8}}>We’ll open on its shows. You can switch any time.</T>
    <Button label="Find the nearest" kind="glass" icon={LocateFixed} busy={busy} onPress={() => void locate()}/>{note ? <Banner tone="plain" text={note}/> : null}
    {cinemas.map(cinema => <CinemaCard key={cinema.id} cinema={cinema} chosen={chosen === cinema.id} note={cinema.id in away ? distanceText(away[cinema.id]) : undefined} onPress={() => setChosen(cinema.id)}/>)}
  </ScrollView><View style={{paddingHorizontal: gutter, paddingBottom: bottom + 18}}><Button label="See the shows" disabled={!chosen} onPress={() => {chooseCinema(chosen); cheer(); router.replace('/');}}/></View></View>;
}
