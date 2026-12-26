import type {Metadata} from 'next';
import {Eye, Timer} from 'lucide-react';
import {requireAdmin} from '@/lib/server/auth';
import {readAnniversary} from '@/lib/server/anniversary';
import {anniversaryState, appRehearsal, defaultAnniversary, rehearsal, samePlan, testerPlan, toIndiaInput} from '@/lib/anniversary';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import AnniversaryPanel from '@/components/admin/anniversary-panel';
import {saveAnniversarySchedule, saveAnniversaryTesters, saveAnniversaryWords} from '../../anniversary-actions';

export const metadata: Metadata = {title: '80th anniversary'};

export default async function AnniversaryPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin('content');
  const settings = await readAnniversary(), {words, testers, trial, mode, startsAt, endsAt} = settings, now = Date.now();
  const usual = samePlan({mode, startsAt, endsAt}, defaultAnniversary), clock = (iso: string) => new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit'}).format(new Date(iso));
  const tried = testers.length ? anniversaryState(testerPlan(settings, now), now).stage : null, rehearsing = Boolean(trial.startsAt) && now < Date.parse(trial.endsAt);
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">Entertaining since 1946</span><h1>80th anniversary</h1>
      <p className="admin-subtitle">A premiere look with a welcome, for the website and the app. It is temporary: when it ends, your usual design is back exactly as it was.</p></div></header>
    <Notice searchParams={searchParams}/>
    <AnniversaryPanel key={mode + startsAt + endsAt} plan={{mode, startsAt, endsAt}} now={now}/>

    <section id="test" className="admin-panel admin-form wide">
      <h2>Test it first</h2>
      <p>Only you see these, in this browser. Visitors keep the usual website, and the timer above carries on.</p>
      <div className="party-tests">
        <a href="/admin/anniversary/preview?show=look" target="_blank" rel="noreferrer"><Eye size={21} aria-hidden="true"/><span><b>See it now</b><small>Opens the website with the welcome, as every visitor gets it.</small></span></a>
        <a href="/admin/anniversary/preview?show=rehearsal" target="_blank" rel="noreferrer"><Timer size={21} aria-hidden="true"/><span><b>Rehearse midnight</b><small>The usual website changes by itself after {rehearsal.wait} seconds, and changes back {rehearsal.length} seconds later.</small></span></a>
      </div>
      <form action={saveAnniversaryTesters} className="admin-form">
        <label>Try it in the app<input name="testers" defaultValue={testers.join(', ')} placeholder="you@example.com" maxLength={600} autoComplete="off"/><small>App accounts, by email. Only a phone signed in with one of these sees it (app version 1.0.3 or newer).</small></label>
        <fieldset className="party-pick"><legend>What they see</legend>
          <label><input type="radio" name="show" value="look" defaultChecked={!rehearsing}/><span><b>The anniversary</b><small>From the next time the app opens, with the welcome each time.</small></span></label>
          <label><input type="radio" name="show" value="rehearsal" defaultChecked={rehearsing}/><span><b>A rehearsal of midnight</b><small>Open the app after saving: it changes by itself in about {appRehearsal.wait} minutes, and back {appRehearsal.length} minutes later.</small></span></label></fieldset>
        {rehearsing ? <p className="party-trial" role="status">Rehearsal in the app: starts at <b>{clock(trial.startsAt)}</b>, ends at <b>{clock(trial.endsAt)}</b>.</p>
          : tried === 'always' && mode !== 'on' ? <p className="party-trial" role="status">On now for {testers.length === 1 ? testers[0] : `${testers.length} test accounts`}. Clear the box and save to end it.</p> : null}
        <div className="admin-actions"><SubmitButton className="admin-button">Save app test</SubmitButton></div>
      </form>
    </section>

    <form id="schedule" action={saveAnniversarySchedule} className="admin-panel admin-form wide">
      <h2>Schedule</h2>
      <p>India time. Saving also switches the theme to “On schedule”.</p>
      <div className="admin-list-fields"><label>Starts<input type="datetime-local" name="startsAt" defaultValue={toIndiaInput(startsAt)} required/></label>
        <label>Ends<input type="datetime-local" name="endsAt" defaultValue={toIndiaInput(endsAt)} required/><small>At this minute the usual design is back.</small></label></div>
      <div className="admin-actions"><SubmitButton>Save schedule</SubmitButton></div>
    </form>
    {!usual && <form action={saveAnniversarySchedule} className="party-reset"><input type="hidden" name="original" value="yes"/><SubmitButton className="admin-button small">Back to 27 December – 3 January</SubmitButton></form>}

    <form id="words" action={saveAnniversaryWords} className="admin-panel admin-form wide">
      <h2>Words</h2>
      <p>Put *stars* around words to set them in gold. A new line stays a new line.</p>
      <fieldset className="admin-list"><legend>The welcome <span>Shown once to each visitor, on the closed curtain</span></legend>
        <div className="admin-list-fields"><label>Bengali line<input name="bengali" defaultValue={words.bengali} maxLength={60} required/><small>Also above the home page’s heading.</small></label>
          <label>Button<input name="welcomeButton" defaultValue={words.welcomeButton} maxLength={32} required/></label></div>
        <label>Heading<textarea name="welcomeHeading" defaultValue={words.welcomeHeading} rows={2} maxLength={80} required/></label>
        <label>Text<textarea name="welcomeText" defaultValue={words.welcomeText} rows={2} maxLength={220}/></label></fieldset>
      <fieldset className="admin-list"><legend>On the page</legend>
        <label>Home heading<textarea name="heroHeading" defaultValue={words.heroHeading} rows={2} maxLength={70} required/></label>
        <label>Line under it<input name="heroText" defaultValue={words.heroText} maxLength={120}/></label>
        <label>Gold strip at the very top<input name="strip" defaultValue={words.strip} maxLength={90}/></label></fieldset>
      <div className="admin-actions"><SubmitButton>Save words</SubmitButton></div>
    </form>
  </>;
}
