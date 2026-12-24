import {Platform, type TextStyle, type ViewStyle} from 'react-native';

// The website's own colours (app/globals.css), so app and website are recognisably one brand.
export const c = {
  red: '#E3122D', redBright: '#FF2D46', redDeep: '#B00C22', wine: '#5C0714', velvet: '#2B070D', night: '#1A0508', black: '#0C0B0F',
  ink: '#121117', text: '#363442', muted: '#6B6878', line: 'rgba(18,17,23,.10)', paper: '#FFFFFF', /** Quiet surfaces: cards, then form fields. */ soft: '#F8F5F2', field: '#F8F6F4', blush: '#FFEDEF', edge: '#ECE6E0',
  sun: '#FFC81E', amber: '#FF9A1A', flame: '#F4511E', cream: '#FFF5E4',
  onDark: '#FFFFFF', onDarkSoft: 'rgba(255,255,255,.72)', onDarkLine: 'rgba(255,255,255,.14)', green: '#137A4B',
};
export const redGrad = ['#FF2D46', '#E3122D', '#B00C22'] as const;
/** The deep red of the nav bar, page headers and curtain. */
export const rubyGrad = ['#D9132D', '#B00C22', '#8F0A1C'] as const;
/** The top of a tab, under its curtain. */
export const redTop = ['#7D0A1B', '#B00C22', '#D9132D'] as const;
/** The 80th anniversary's own: deep velvet in place of ruby and red, and gold leaf. */
export const velvetGrad = ['#5E0A18', '#3A0610', '#2A0509'] as const, galaTop = ['#2A0509', '#6E0A1A', '#8E1024'] as const;
export const foilGrad = ['#A66D18', '#F3CC72', '#FFF6D6', '#E7B24A', '#C08423', '#FCE6A4', '#C48628'] as const;
/** For the one most important button on a red background. */
export const goldGrad = ['#FFE78F', '#FFC81E', '#F7A21B'] as const;
export const sunGrad = ['#FFD23F', '#FFA41B', '#F4511E', '#E3122D'] as const;
export const font = {body: 'PlusJakartaSans_500Medium', semi: 'PlusJakartaSans_600SemiBold', bold: 'PlusJakartaSans_700Bold', heavy: 'PlusJakartaSans_800ExtraBold', bengali: 'AnekBangla_700Bold', bengaliText: 'AnekBangla_500Medium'};
export const gutter = 20;
/** Room to leave under a screen that has the floating tab bar. */
export const tabBarSpace = 112;
export const radius = {sm: 12, md: 18, lg: 26, full: 999};

/** Text sizes. Everything in the app uses one of these. */
export const type = {
  hero: {fontFamily: font.heavy, fontSize: 36, lineHeight: 45, letterSpacing: -1.3},
  h1: {fontFamily: font.heavy, fontSize: 30, lineHeight: 38, letterSpacing: -1},
  h2: {fontFamily: font.heavy, fontSize: 23, lineHeight: 30, letterSpacing: -.6},
  h3: {fontFamily: font.bold, fontSize: 17, lineHeight: 22, letterSpacing: -.25},
  body: {fontFamily: font.body, fontSize: 15.5, lineHeight: 24},
  label: {fontFamily: font.bold, fontSize: 14.5, lineHeight: 20, letterSpacing: -.1},
  small: {fontFamily: font.semi, fontSize: 13, lineHeight: 18},
  time: {fontFamily: font.heavy, fontSize: 17, lineHeight: 22, letterSpacing: -.4, fontVariant: ['tabular-nums']},
} satisfies Record<string, TextStyle>;
export type TypeName = keyof typeof type;

export const lift = (strength = 1): ViewStyle => Platform.select({
  web: {boxShadow: `0 ${8 * strength}px ${26 * strength}px -8px rgba(40,8,14,${.16 * strength})`} as ViewStyle,
  default: {shadowColor: '#2B070D', shadowOpacity: .13 * strength, shadowRadius: 16 * strength, shadowOffset: {width: 0, height: 7 * strength}, elevation: 4 * strength},
});
