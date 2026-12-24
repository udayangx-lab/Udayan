import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {BookOpen, ChevronRight} from 'lucide-react-native';
import {StyleSheet, View} from 'react-native';
import type {PostCard} from '@/lib/api';
import {longDate} from '@/lib/dates';
import {c, goldGrad, lift, radius} from '@/lib/theme';
import {Photo, Press, T} from './ui';

const open = (post: PostCard) => router.push(`/blog/${post.slug}`);
/** The newest story from the website's blog, told large. It opens inside the app. */
export function LeadStory({post}: {post: PostCard}) {
  return <Press onPress={() => open(post)} scale={.985} accessibilityLabel={`${post.title}. ${post.minutes} minute read`} style={[{borderRadius: radius.lg, backgroundColor: '#fff'}, lift(1.3)]}><View style={{borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#fff'}}><Photo src={post.cover} style={{width: '100%', aspectRatio: 1200 / 630}}/>
    {post.category ? <LinearGradient colors={goldGrad} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={{position: 'absolute', top: 14, right: 14, height: 30, borderRadius: 15, paddingHorizontal: 13, justifyContent: 'center'}}><T as="small">{post.category}</T></LinearGradient> : null}
    <View style={{padding: 18, gap: 8}}><T as="h2" numberOfLines={3}>{post.title}</T>{post.excerpt ? <T color={c.muted} numberOfLines={2}>{post.excerpt}</T> : null}<View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4}}><BookOpen size={17} color={c.red} strokeWidth={2.2}/><T as="label" color={c.redDeep}>Read story</T><T as="small" color={c.muted}>· {post.minutes} min · {longDate(post.at)}</T></View></View></View></Press>;
}
export function StoryRow({post}: {post: PostCard}) {
  return <Press onPress={() => open(post)} scale={.985} accessibilityLabel={`${post.title}. ${post.minutes} minute read`} style={s.row}><Photo src={post.cover} style={{width: 104, height: 84, borderRadius: 14}}/><View style={{flex: 1, gap: 4}}><T as="label" numberOfLines={3} style={{fontSize: 15, lineHeight: 20}}>{post.title}</T><T as="small" color={c.muted}>{post.minutes} min · {longDate(post.at)}</T></View><ChevronRight size={19} color={c.red}/></Press>;
}
const s = StyleSheet.create({row: {flexDirection: 'row', gap: 14, alignItems: 'center', padding: 10, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: c.edge}});
