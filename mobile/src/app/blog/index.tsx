import {useCallback, useEffect, useState} from 'react';
import {FlatList, RefreshControl, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ScreenLoader} from '@/components/opening';
import {LeadStory, StoryRow} from '@/components/stories';
import {Empty, Header} from '@/components/ui';
import {api, type PostCard} from '@/lib/api';
import {load, save} from '@/lib/storage';
import {c, gutter} from '@/lib/theme';

export default function Blog() {
  const {bottom} = useSafeAreaInsets(), [posts, setPosts] = useState<PostCard[]>([]), [page, setPage] = useState(1), [more, setMore] = useState(true), [busy, setBusy] = useState(true), [error, setError] = useState('');
  const get = useCallback(async (next: number) => {
    setBusy(true); setError('');
    try {const result = await api<{posts: PostCard[]; more: boolean}>(`/posts?page=${next}`); setPosts(list => next === 1 ? result.posts : [...list, ...result.posts]); setMore(result.more); setPage(next); if (next === 1) void save('posts', result.posts);}
    catch (reason) {const kept = next === 1 ? await load<PostCard[]>('posts') : null; if (kept) setPosts(kept); else setError((reason as Error).message); setMore(false);} finally {setBusy(false);}
  }, []);
  useEffect(() => {void get(1);}, [get]);
  return <View style={{flex: 1, backgroundColor: '#fff'}}><Header title="Film stories"/><FlatList data={posts} keyExtractor={post => post.slug} contentContainerStyle={{padding: gutter, paddingBottom: bottom + 30, gap: 14}} refreshControl={<RefreshControl refreshing={busy && page === 1 && posts.length > 0} onRefresh={() => void get(1)} tintColor={c.red} colors={[c.red]}/>}
    onEndReached={() => {if (more && !busy) void get(page + 1);}} ListEmptyComponent={busy ? undefined : <Empty title="No stories yet" text={error || 'New posts will appear here.'} action="Try again" onPress={() => void get(1)}/>}
    renderItem={({item: post, index}) => index % 5 === 0 ? <LeadStory post={post}/> : <StoryRow post={post}/>}/>{busy && !posts.length && <ScreenLoader/>}</View>;
}
