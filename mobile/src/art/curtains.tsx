import Svg, {Defs, G, LinearGradient, Path, Stop} from 'react-native-svg';

/** The scalloped red pelmet with gold trim, from the curtain in Udayan's logo. It hangs along the top of the main screens. */
const swags = 4;
export function Pelmet() {
  const w = 800 / swags;
  return <Svg width="100%" height="100%" viewBox="0 0 800 340" preserveAspectRatio="none">
    <Defs><LinearGradient id="swag" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#7A0817"/><Stop offset=".55" stopColor="#D5142B"/><Stop offset="1" stopColor="#8E0A1D"/></LinearGradient></Defs>
    {Array.from({length: swags}, (_, i) => <G key={i}>
      <Path fill="url(#swag)" d={`M${i * w - 2} 0 H${(i + 1) * w + 2} V178 Q${(i + .5) * w} 352 ${i * w - 2} 178 Z`}/>
      {[.35, .6, .82].map(k => <Path key={k} fill="none" stroke="#4A040D" strokeOpacity={.42} strokeWidth={6} d={`M${i * w + 6} ${170 * k} Q${(i + .5) * w} ${330 * k} ${(i + 1) * w - 6} ${170 * k}`}/>)}
      <Path fill="none" stroke="#FFC81E" strokeWidth={11} strokeLinecap="round" d={`M${i * w} 178 Q${(i + .5) * w} 352 ${(i + 1) * w} 178`}/>
    </G>)}
  </Svg>;
}
