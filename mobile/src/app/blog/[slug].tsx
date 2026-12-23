import {useLocalSearchParams} from 'expo-router';
import {Share2} from 'lucide-react-native';
import {useCallback, useEffect, useState} from 'react';
import {ScrollView, Share, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {RollLoader} from '@/components/opening';
import {Article, Listen} from '@/components/article';
import {Empty, Header, Photo, RoundButton, T} from '@/components/ui';
import {api, siteUrl, type Post} from '@/lib/api';
import {longDate} from '@/lib/dates';
import {c, gutter, radius} from '@/lib/theme';

export default function PostScreen() {
  const {slug} = useLocalSearchParams<{slug: string}>(), {bottom} = useSafeAreaInsets(), [post, setPost] = useState<Post | null>(null), [error, setError] = useState('');
  const get = useCallback(async () => {setError(''); try {setPost(await api<Post>(`/posts/${encodeURIComponent(slug)}`));} catch (reason) {setError((reason as Error).message);}}, [slug]);
  useEffect(() => {void get();}, [get]);
  return <View style={{flex: 1, backgroundColor: '#fff'}}><Header title="Blog" right={post ? <RoundButton icon={Share2} label="Share this story" glass onPress={() => void Share.share({message: `${post.title} ${siteUrl}/blog/${post.slug}`}).catch(() => {})}/> : undefined}/>
    {!post ? error ? <Empty title="We couldn’t open this story" text={error} action="Try again" onPress={() => void get()}/> : <View style={{marginTop: 90}}><RollLoader/></View> : <ScrollView contentContainerStyle={{padding: gutter, paddingBottom: bottom + 50, gap: 22}}>
      <View style={{gap: 10}}>{post.category ? <T as="label" color={c.redDeep}>{post.category}</T> : null}<T as="h1">{post.title}</T><T as="small" color={c.muted}>{[post.author, longDate(post.at), `${post.minutes} min read`].filter(Boolean).join(' · ')}</T></View>
      {post.cover ? <Photo src={post.cover} style={{width: '100%', aspectRatio: 1200 / 630, borderRadius: radius.lg}}/> : null}{post.audio && <Listen {...post.audio} title={post.title}/>}<Article node={post.body}/>
      {post.faq.length > 0 && <View style={{gap: 16, marginTop: 10}}><T as="h2">Quick questions</T>{post.faq.map(item => <View key={item.id} style={{gap: 4}}><T as="h3">{item.question}</T><T color={c.text}>{item.answer}</T></View>)}</View>}</ScrollView>}</View>;
}
