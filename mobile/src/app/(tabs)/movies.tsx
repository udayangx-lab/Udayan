import {router, useLocalSearchParams} from 'expo-router';
import {useEffect, useMemo, useState} from 'react';
import {RefreshControl, ScrollView, useWindowDimensions, View} from 'react-native';
import {DayStrip, FilmRow, SoonCard} from '@/components/films';
import {TabTop} from '@/components/stage';
import {Chip, Empty, Press, Skeleton, T} from '@/components/ui';
import {filmsAt, soonFilms, useApp} from '@/lib/app-state';
import {useFromTop} from '@/lib/back';
import {c, gutter, radius, tabBarSpace} from '@/lib/theme';

export default function Movies() {
  const view = useFromTop();
  const {tab} = useLocalSearchParams<{tab?: string}>(), {listings, cinema, start, chooseCinema, refresh, offline} = useApp(), {width} = useWindowDimensions(), [picked, setPicked] = useState(''), [language, setLanguage] = useState(''), [pulling, setPulling] = useState(false);
  const soonOpen = tab === 'soon', films = useMemo(() => filmsAt(listings, cinema?.id), [cinema?.id, listings]), soon = useMemo(() => soonFilms(listings), [listings]);
  const dates = useMemo(() => [...new Set(films.flatMap(film => film.shows.map(show => show.date)))].sort(), [films]), date = dates.includes(picked) ? picked : dates[0] || '';
  const languages = useMemo(() => [...new Set(films.flatMap(film => film.shows.filter(show => show.date === date).map(show => show.language)))].filter(Boolean), [date, films]);
  useEffect(() => {if (language && !languages.includes(language)) setLanguage('');}, [language, languages]);
  const list = films.map(film => ({...film, shows: film.shows.filter(show => show.date === date && (!language || show.language === language))})).filter(film => film.shows.length);
  if (!cinema || !start) return null;
  const pull = async () => {setPulling(true); await refresh(); setPulling(false);}, half = (width - gutter * 2 - 16) / 2;
  return <View style={{flex: 1}}>
    <ScrollView ref={view} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: tabBarSpace}} refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void pull()} tintColor={c.red} colors={[c.red]}/>}>
      <TabTop title={soonOpen ? 'Coming soon' : 'Movies'} text={soonOpen ? 'Save a film and we’ll remind you on release day.' : `Now showing at Udayan ${cinema.name}`}><View style={{flexDirection: 'row', backgroundColor: 'rgba(43,3,9,.42)', borderRadius: radius.full, padding: 4}} accessibilityRole="tablist">{([['Now showing', false], ['Coming soon', true]] as const).map(([label, soon]) => <Press key={label} accessibilityRole="tab" accessibilityState={{selected: soonOpen === soon}} onPress={() => router.setParams({tab: soon ? 'soon' : ''})} style={{flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: soonOpen === soon ? c.sun : 'transparent'}}><T as="label" color={soonOpen === soon ? c.ink : '#fff'}>{label}</T></Press>)}</View></TabTop>
      {soonOpen ? <View style={{paddingHorizontal: gutter, paddingTop: 14, flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 26}}>{(soon).map(film => <SoonCard key={film.id} film={film} width={half}/>)}{listings && !soon.length && <View style={{width: '100%'}}><Empty title="Nothing announced yet" text="New releases appear here as soon as they’re dated."/></View>}</View>
        : <View style={{gap: 18, paddingTop: 10}}>
          <View style={{flexDirection: 'row', gap: 8, paddingHorizontal: gutter}}>{start.cinemas.map(item => <Chip key={item.id} label={item.name} active={item.id === cinema.id} onPress={() => chooseCinema(item.id)}/>)}</View>
          {dates.length > 0 && <DayStrip dates={dates} value={date} onChange={setPicked}/>}
          {languages.length > 1 && <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: gutter}}><Chip label="All languages" active={!language} onPress={() => setLanguage('')}/>{languages.map(item => <Chip key={item} label={item} active={language === item} onPress={() => setLanguage(item)}/>)}</View>}
          <View style={{paddingHorizontal: gutter, gap: 18}}>{list.map(film => <FilmRow key={film.id} film={film} date={date} cinema={cinema}/>)}
            {!listings && !offline && [0, 1].map(i => <Skeleton key={i} style={{height: 220, borderRadius: radius.lg}}/>)}
            {(listings || offline) && !films.length && <Empty title={offline && !listings ? 'You’re offline' : `No shows at ${cinema.name}`} text={offline && !listings ? 'Connect to the internet to see showtimes.' : 'New shows appear here as soon as they open for booking.'} action="Refresh" onPress={() => void pull()}/>}
            {films.length > 0 && listings?.venues[cinema.id]?.live === false && <T as="small" color={c.muted} center>These listings may be a little old. Please confirm the show on District.</T>}</View></View>}
    </ScrollView></View>;
}
