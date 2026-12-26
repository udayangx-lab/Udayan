'use client';

import {useEffect, useState} from 'react';
import {useFormStatus} from 'react-dom';
import {CalendarClock, Power, Sparkles} from 'lucide-react';
import {setAnniversaryMode} from '@/app/admin/anniversary-actions';
import {anniversaryState, indiaTime, type AnniversaryMode, type AnniversaryPlan} from '@/lib/anniversary';
import AnniversaryMark from '@/components/anniversary-mark';

const choices: {mode: AnniversaryMode; label: string; hint: string; icon: typeof Power}[] = [
  {mode: 'off', label: 'Off', hint: 'Nobody sees it, even during the scheduled days.', icon: Power},
  {mode: 'schedule', label: 'On schedule', hint: 'Starts and ends by itself at the times below.', icon: CalendarClock},
  {mode: 'on', label: 'On now', hint: 'Everyone sees it until you change this.', icon: Sparkles},
];
function Choices({mode}: {mode: AnniversaryMode}) {
  const {pending, data} = useFormStatus(), chosen = pending ? data?.get('mode') : mode;
  return <div className="party-switch" role="group" aria-label="Anniversary theme">{choices.map(({mode: value, label, hint, icon: Icon}) =>
    <button key={value} type="submit" name="mode" value={value} aria-pressed={chosen === value} disabled={pending}
      onClick={event => {if (value === mode || (value === 'on' && !window.confirm('Show the anniversary to every visitor now? It stays on until you choose Off or On schedule.'))) event.preventDefault();}}>
      <Icon size={19} aria-hidden="true"/><span><b>{label}</b><small>{hint}</small></span></button>)}</div>;
}

/** The countdown and the switch. The clock follows the server, so it agrees with the website whatever this computer's clock says. */
export default function AnniversaryPanel({plan, now}: {plan: AnniversaryPlan; now: number}) {
  const [time, setTime] = useState(now);
  useEffect(() => {const gap = now - Date.now(), timer = setInterval(() => setTime(Date.now() + gap), 500); return () => clearInterval(timer);}, [now]);
  const {on, stage, next} = anniversaryState(plan, time), ahead = anniversaryState({...plan, mode: 'schedule'}, time).stage === 'before';
  const seconds = next === null ? 0 : Math.max(0, Math.ceil((next - time) / 1000));
  const parts = [[Math.floor(seconds / 86400), 'days'], [Math.floor(seconds / 3600) % 24, 'hours'], [Math.floor(seconds / 60) % 60, 'min'], [seconds % 60, 'sec']] as const;
  const title = {before: 'Starts in', live: 'Live now. Ends in', always: 'On now, for everyone', off: 'Switched off', after: 'The schedule has finished'}[stage];
  const detail = {
    before: `Opens by itself on ${indiaTime(plan.startsAt)}.`, live: `Closes by itself on ${indiaTime(plan.endsAt)}.`,
    always: ahead ? `It will stay on until you change it. To go back to the timer for ${indiaTime(plan.startsAt)}, choose On schedule.` : 'It will stay on until you choose Off.',
    off: ahead ? `The timer for ${indiaTime(plan.startsAt)} is saved, but it will not run while this is Off.` : 'Choose On now, or set new times below.',
    after: 'Your usual design is back. Set new times below, or choose On now, to use it again.',
  }[stage];
  return <section className="admin-panel party-panel">
    <div className="party-stage"><AnniversaryMark className="party-mark"/>
      <div className="party-clock"><p className="party-title">{title}</p>
        {next !== null && <div className="party-digits" role="timer" aria-label={parts.map(([value, unit]) => `${value} ${unit}`).join(' ')}>{parts.map(([value, unit]) => <span key={unit} aria-hidden="true"><b>{String(value).padStart(2, '0')}</b>{unit}</span>)}</div>}
        <p>{detail}</p><p className="party-now"><i className={on ? 'on' : undefined}/>Visitors see {on ? 'the anniversary look' : 'the usual website and app'} right now.</p></div></div>
    <form action={setAnniversaryMode}><Choices mode={plan.mode}/></form>
  </section>;
}
