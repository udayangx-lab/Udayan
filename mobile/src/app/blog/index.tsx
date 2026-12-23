import {router} from 'expo-router';
import {useCallback, useEffect, useState} from 'react';
import {FlatList, RefreshControl, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {RollLoader} from '@/components/opening';
import {card, Empty, Header, Photo, Press, T} from '@/components/ui';
import {api, type PostCard} from '@/lib/api';
import {longDate} from '@/lib/dates';
import {load, save} from '@/lib/storage';
import {c, gutter, radius} from '@/lib/theme';

export default function Blog() {
  const {bottom} = useSafeAreaInsets(), [posts, setPosts] = useState<PostCard[]>([]), [page, setPage] = useState(1), [more, setMore] = useState(true), [busy, setBusy] = useState(true), [error, setError] = useState('');
  const get = useCallback(async (next: number) => {
    setBusy(true); setError('');
    try {const result = await api<{posts: PostCard[]; more: boolean}>(`/posts?page=${next}`); setPosts(list => next === 1 ? result.posts : [...list, ...result.posts]); setMore(result.more); setPage(next); if (next === 1) void save('posts', result.posts);}
    catch (reason) {const kept = next === 1 ? await load<PostCard[]>('posts') : null; if (kept) setPosts(kept); else setError((reason as Error).message); setMore(false);} finally {setBusy(false);}
  }, []);
  useEffect(() => {void get(1);}, [get]);
  return <View style={{flex: 1, backgroundColor: '#fff'}}><Header title="Blog"/><FlatList data={posts} keyExtractor={post => post.slug} contentContainerStyle={{padding: gutter, paddingBottom: bottom + 30, gap: 20}} refreshControl={<RefreshControl refreshing={busy && page === 1 && posts.length > 0} onRefresh={() => void get(1)} tintColor={c.red} colors={[c.red]}/>}
    onEndReached={() => {if (more && !busy) void get(page + 1);}} ListEmptyComponent={busy ? <View style={{marginTop: 70}}><RollLoader/></View> : <Empty title="No stories yet" text={error || 'New posts will appear here.'} action="Try again" onPress={() => void get(1)}/>}
    renderItem={({item: post}) => <Press onPress={() => router.push(`/blog/${post.slug}`)} scale={.985} style={card}><Photo src={post.cover} style={{aspectRatio: 1200 / 630, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg}}/><View style={{padding: 18, gap: 7}}>{post.category ? <T as="small" color={c.redDeep}>{post.category}</T> : null}<T as="h2">{post.title}</T><T color={c.muted} numberOfLines={2}>{post.excerpt}</T><T as="small" color={c.muted}>{longDate(post.at)} · {post.minutes} min read</T></View></Press>}/></View>;
}
