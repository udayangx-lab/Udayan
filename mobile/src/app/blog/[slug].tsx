import {router, useLocalSearchParams} from 'expo-router';
import {CalendarDays, Share2, Ticket} from 'lucide-react-native';
import {useCallback, useEffect, useState} from 'react';
import {ScrollView, Share, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ScreenLoader} from '@/components/opening';
import {Article, Listen} from '@/components/article';
import {openFilm} from '@/components/films';
import {Band} from '@/components/stage';
import {Button, Empty, Header, Heading, Photo, RoundButton, T} from '@/components/ui';
import {api, siteUrl, type Post} from '@/lib/api';
import {filmsAt, useApp} from '@/lib/app-state';
import {longDate} from '@/lib/dates';
import {c, gutter, radius} from '@/lib/theme';

/** The story without a showtimes button as its very last line, because the booking card right below says the same. */
function body({body: doc, faq}: Post) {
  const last = doc.content?.at(-1);
  return !faq.length && last?.type === 'cta' && last.attrs?.href === '/movies' ? {...doc, content: doc.content!.slice(0, -1)} : doc;
}
/** Every story ends with a way to the cinema: the film it is about when that is showing, and all showtimes. */
function BookEnd({title}: {title: string}) {
  const {listings, start} = useApp(), plain = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
  const films = (start?.cinemas || []).flatMap(cinema => filmsAt(listings, cinema.id)), film = films.filter(item => plain(title).includes(plain(item.title))).sort((a, b) => b.title.length - a.title.length)[0];
  return <Band tone="red"><View style={{gap: 18, paddingHorizontal: gutter}}>
    <View style={{flexDirection: 'row', gap: 16, alignItems: 'center'}}>{film && <Photo src={film.poster} style={{width: 74, height: 108, borderRadius: radius.md}}/>}
      <View style={{flex: 1, gap: 6}}><Heading title={film ? `Watch ${film.title} at Udayan` : 'Watch it on the big screen'} dark/><T color={c.onDarkSoft}>{film ? 'Pick a time and choose your seats.' : 'See what’s playing in Sheoraphuli and Tarakeswar.'}</T></View></View>
    <View style={{gap: 10}}><Button label={film ? 'Book tickets' : 'Book a ticket'} kind="gold" icon={Ticket} onPress={() => film ? openFilm(film.id) : router.push('/movies')}/><Button label="See all showtimes" kind="glass" icon={CalendarDays} onPress={() => router.push('/movies')}/></View></View></Band>;
}

export default function PostScreen() {
  const {slug} = useLocalSearchParams<{slug: string}>(), {bottom} = useSafeAreaInsets(), [post, setPost] = useState<Post | null>(null), [error, setError] = useState('');
  const get = useCallback(async () => {setError(''); try {setPost(await api<Post>(`/posts/${encodeURIComponent(slug)}`));} catch (reason) {setError((reason as Error).message);}}, [slug]);
  useEffect(() => {void get();}, [get]);
  return <View style={{flex: 1, backgroundColor: '#fff'}}><Header title="Film stories" right={post ? <RoundButton icon={Share2} label="Share this story" glass onPress={() => void Share.share({message: `${post.title} ${siteUrl}/blog/${post.slug}`}).catch(() => {})}/> : undefined}/>
    {!post ? error ? <Empty title="We couldn’t open this story" text={error} action="Try again" onPress={() => void get()}/> : <ScreenLoader/> : <ScrollView contentContainerStyle={{paddingBottom: bottom + 30}}><View style={{padding: gutter, paddingBottom: 34, gap: 22}}>
      <View style={{gap: 10}}>{post.category ? <T as="label" color={c.redDeep}>{post.category}</T> : null}<T as="h1">{post.title}</T><T as="small" color={c.muted}>{[post.author, longDate(post.at), `${post.minutes} min read`].filter(Boolean).join(' · ')}</T></View>
      {post.cover ? <Photo src={post.cover} style={{width: '100%', aspectRatio: 1200 / 630, borderRadius: radius.lg}}/> : null}{post.audio && <Listen {...post.audio} title={post.title}/>}<Article node={body(post)}/>
      {post.faq.length > 0 && <View style={{gap: 16, marginTop: 10}}><T as="h2">Quick questions</T>{post.faq.map(item => <View key={item.id} style={{gap: 4}}><T as="h3">{item.question}</T><T color={c.text}>{item.answer}</T></View>)}</View>}</View><BookEnd title={post.title}/></ScrollView>}</View>;
}
