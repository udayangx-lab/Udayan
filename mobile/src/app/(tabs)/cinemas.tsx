import {router} from 'expo-router';
import {LocateFixed} from 'lucide-react-native';
import {useState} from 'react';
import {ScrollView, View} from 'react-native';
import {CinemaCard, distanceText, kilometres, whereAmI} from '@/components/cinemas';
import {TabTop} from '@/components/stage';
import {Banner, Button, T} from '@/components/ui';
import {filmsAt, useApp} from '@/lib/app-state';
import {useFromTop} from '@/lib/back';
import {today} from '@/lib/dates';
import {c, gutter, tabBarSpace} from '@/lib/theme';

export default function Cinemas() {
  const view = useFromTop();
  const {start, listings, cinema} = useApp(), [away, setAway] = useState<Record<string, number>>({}), [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const locate = async () => {setBusy(true); setNote(''); const here = await whereAmI(); setBusy(false); if (here) setAway(Object.fromEntries((start?.cinemas || []).map(item => [item.id, kilometres(here, item.coordinates)]))); else setNote('Location is off for Udayan. You can allow it in your phone’s settings.');};
  const list = [...(start?.cinemas || [])].sort((a, b) => (away[a.id] ?? 0) - (away[b.id] ?? 0));
  return <ScrollView ref={view} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: tabBarSpace}}><TabTop title="Our cinemas" text="Two homes for film in Hooghly."/><View style={{paddingHorizontal: gutter, paddingTop: 10, gap: 16}}>
    {list.map(item => {const shows = filmsAt(listings, item.id).flatMap(film => film.shows).filter(show => show.date === today()).length;
      return <CinemaCard key={item.id} cinema={item} height={250} chosen={item.id === cinema?.id} note={[distanceText(away[item.id] ?? 999), shows ? `${shows} ${shows === 1 ? 'show' : 'shows'} left today` : ''].filter(Boolean).join(' · ')} onPress={() => router.push(`/cinema/${item.id}`)}/>;})}
    {note ? <Banner tone="plain" text={note}/> : null}<Button label="How far are they?" kind="ghost" icon={LocateFixed} busy={busy} onPress={() => void locate()}/><T as="small" color={c.muted} center>The gold frame marks your cinema.</T></View></ScrollView>;
}
