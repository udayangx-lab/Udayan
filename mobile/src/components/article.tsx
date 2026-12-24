import {setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus} from 'expo-audio';
import {Pause, Play, RotateCcw, SquarePlay} from 'lucide-react-native';
import {useEffect, type ReactNode} from 'react';
import {ScrollView, StyleSheet, View, type TextStyle} from 'react-native';
import {asset, type DocNode} from '@/lib/api';
import {follow} from '@/lib/links';
import {c, font, radius} from '@/lib/theme';
import {Button, Photo, Press, RoundButton, T} from './ui';

const faces: Record<string, TextStyle> = {bold: {fontFamily: font.bold, color: c.ink}, italic: {fontStyle: 'italic'}, underline: {textDecorationLine: 'underline'}, strike: {textDecorationLine: 'line-through'}, code: {backgroundColor: c.soft}, link: {color: c.red, textDecorationLine: 'underline'}};
function inline(nodes: DocNode[] = []): ReactNode[] {
  return nodes.map((node, i) => {
    if (node.type === 'hardBreak') return '\n';
    if (node.type !== 'text') return null;
    const href = String(node.marks?.find(mark => mark.type === 'link')?.attrs?.href || '');
    if (!node.marks?.length) return node.text;
    return <T key={i} color={c.text} style={node.marks.map(mark => faces[mark.type])} {...(href ? {onPress: () => follow(href), accessibilityRole: 'link' as const} : {})}>{node.text}</T>;
  });
}
const plain = (node: DocNode): string => node.text || (node.content || []).map(plain).join(node.type === 'tableCell' ? ' ' : '');

function linkLine(node: DocNode) {
  const parts = node.type === 'paragraph' ? (node.content || []).filter(part => part.type !== 'text' || part.text?.trim()) : [], href = parts.length === 1 && parts[0].marks?.find(mark => mark.type === 'link')?.attrs?.href;
  return href ? {label: parts[0].text!.trim(), href: String(href)} : null;
}
/** Blog posts drawn with the app's own type and spacing, from the same content the website uses. */
export function Article({node}: {node: DocNode}): ReactNode {
  const kids = () => (node.content || []).map((child, i) => <Article key={i} node={child}/>);
  switch (node.type) {
    // A line that is nothing but a link is meant to be pressed, so it is drawn as a button.
    case 'doc': return <View style={{gap: 18}}>{(node.content || []).map((child, i) => {const only = linkLine(child); return only ? <Button key={i} label={only.label} onPress={() => follow(only.href)}/> : <Article key={i} node={child}/>;})}</View>;
    case 'paragraph': return node.content?.length ? <T color={c.text} style={{fontSize: 16.5, lineHeight: 27}}>{inline(node.content)}</T> : null;
    case 'heading': return <T as={Number(node.attrs?.level) <= 2 ? 'h2' : 'h3'} style={{marginTop: 10}}>{plain(node)}</T>;
    case 'bulletList': case 'orderedList': return <View style={{gap: 10}}>{(node.content || []).map((item, i) => <View key={i} style={{flexDirection: 'row', gap: 12}}>{node.type === 'orderedList' ? <T as="label" color={c.red} style={{minWidth: 20, lineHeight: 27}}>{Number(node.attrs?.start || 1) + i}</T> : <View style={{width: 7, height: 7, borderRadius: 2, marginTop: 10, backgroundColor: c.amber}}/>}<View style={{flex: 1, gap: 8}}>{(item.content || []).map((child, k) => <Article key={k} node={child}/>)}</View></View>)}</View>;
    case 'blockquote': return <View style={{backgroundColor: c.cream, borderRadius: radius.md, padding: 18, gap: 8}}>{kids()}</View>;
    case 'image': {const w = Number(node.attrs?.width) || 16, h = Number(node.attrs?.height) || 9; return <Photo src={String(node.attrs?.src || '')} alt={String(node.attrs?.alt || '')} style={{width: '100%', aspectRatio: Math.max(.6, Math.min(2.4, w / h)), borderRadius: radius.md}}/>;}
    case 'youtube': return <Press onPress={() => follow(String(node.attrs?.src))} style={{flexDirection: 'row', gap: 12, alignItems: 'center', padding: 18, borderRadius: radius.md, backgroundColor: c.ink}}><SquarePlay size={26} color={c.sun}/><T as="label" color="#fff">Watch the video</T></Press>;
    case 'cta': return <Button label={String(node.attrs?.label || 'Book tickets')} onPress={() => follow(String(node.attrs?.href || '/movies'))}/>;
    case 'horizontalRule': return <View style={{height: 1, backgroundColor: c.line}}/>;
    case 'codeBlock': return <View style={{backgroundColor: c.soft, borderRadius: radius.md, padding: 16}}><T as="small">{plain(node)}</T></View>;
    case 'table': return <ScrollView horizontal showsHorizontalScrollIndicator={false}><View style={{borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: c.line}}>{(node.content || []).map((row, i) => <View key={i} style={{flexDirection: 'row', backgroundColor: i ? '#fff' : c.soft, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: c.line}}>{(row.content || []).map((cell, k) => <View key={k} style={{width: 150, padding: 13}}><T as={cell.type === 'tableHeader' ? 'label' : 'small'} color={c.text}>{plain(cell)}</T></View>)}</View>)}</View></ScrollView>;
    default: return node.content ? <>{kids()}</> : null;
  }
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
/** The post read aloud: the same recording as on the website. */
export function Listen({src, durationMs, title}: {src: string; durationMs: number; title: string}) {
  const player = useAudioPlayer({uri: asset(src)}), status = useAudioPlayerStatus(player), total = status.duration || durationMs / 1000, done = status.didJustFinish || (total > 0 && status.currentTime >= total - .3);
  useEffect(() => {void setAudioModeAsync({playsInSilentMode: true}).catch(() => {});}, []);
  const press = () => {if (status.playing) player.pause(); else {if (done) void player.seekTo(0); player.play();}};
  return <View style={{backgroundColor: c.velvet, borderRadius: radius.lg, padding: 16, gap: 14}}><View style={{flexDirection: 'row', alignItems: 'center', gap: 14}}><Press onPress={press} scale={.9} accessibilityLabel={status.playing ? 'Pause' : `Listen to ${title}`} style={{width: 54, height: 54, borderRadius: 27, backgroundColor: c.sun, alignItems: 'center', justifyContent: 'center'}}>{status.playing ? <Pause size={24} color={c.ink} fill={c.ink}/> : <Play size={24} color={c.ink} fill={c.ink}/>}</Press>
      <View style={{flex: 1}}><T as="h3" color="#fff">Listen to this story</T><T as="small" color={c.onDarkSoft}>{status.currentTime > 0 ? `${clock(status.currentTime)} of ${clock(total)}` : `${Math.max(1, Math.round(total / 60))} minutes`}</T></View><RoundButton icon={RotateCcw} label="Back 15 seconds" dark size={42} onPress={() => void player.seekTo(Math.max(0, status.currentTime - 15))}/></View>
    <View style={{height: 5, borderRadius: 3, backgroundColor: c.onDarkLine, overflow: 'hidden'}}><View style={{height: 5, width: `${total ? Math.min(100, status.currentTime / total * 100) : 0}%`, backgroundColor: c.sun}}/></View></View>;
}
