import type {Metadata} from 'next';
import {requireAdmin} from '@/lib/server/auth';
import {readAppSettings} from '@/lib/server/app/settings';
import {homeSections, introScenes, sceneLabels, sectionLabels} from '@/lib/app-settings';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import {LinkField, PhotoField} from '@/components/admin/app-fields';
import {saveAppHome, saveAppIntro} from '../../../app-actions';

export const metadata: Metadata = {title: 'App intro & home'};

export default async function AppScreens({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin('content');
  const {intro, home} = await readAppSettings();
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">APPLICATION</span><h1>Intro & home screen</h1>
      <p className="admin-subtitle">Changes reach phones the next time the app is opened. No store update is needed.</p></div></header>
    <Notice searchParams={searchParams}/>
    <form id="home" action={saveAppHome} className="admin-panel admin-form wide">
      <h2>Home screen</h2>
      <label>Announcement<input name="announcement" defaultValue={home.announcement} maxLength={140} placeholder="Shows start 15 minutes later this Sunday."/><small>A short line at the top of the home screen. Leave empty to hide it.</small></label>
      <label className="admin-check"><input type="checkbox" name="popup" defaultChecked={home.popup}/>Show the films now showing in a popup each time the app opens</label>
      <fieldset className="admin-list"><legend>Heritage card <span>The big red card with doodles</span></legend>
        <label className="admin-check"><input type="checkbox" name="legacy" defaultChecked={home.legacy.enabled}/>Show the heritage card</label>
        <div className="admin-list-fields"><label>Big number<input name="legacyNumber" defaultValue={home.legacy.number} maxLength={6}/></label><label>Heading<input name="legacyHeading" defaultValue={home.legacy.heading} maxLength={60}/></label>
          <label>Bengali line<input name="legacyText" defaultValue={home.legacy.text} maxLength={120}/></label><label>English line<input name="legacyEnglish" defaultValue={home.legacy.english} maxLength={120}/></label></div></fieldset>
      <fieldset className="admin-list"><legend>Banner <span>For an offer, event or big release</span></legend>
        <label className="admin-check"><input type="checkbox" name="banner" defaultChecked={home.banner.enabled}/>Show the banner</label>
        <PhotoField name="image" value={home.banner.image} label="Banner photo" hint="A wide photo works best. JPG, PNG or WebP, up to 3 MB."/>
        <div className="admin-list-fields"><label>Title<input name="title" defaultValue={home.banner.title} maxLength={80}/></label><label>Text<input name="text" defaultValue={home.banner.text} maxLength={160}/></label>
          <LinkField label="Opens" value={home.banner.link}/></div></fieldset>
      <fieldset className="admin-list"><legend>Sections <span>The films and showtimes always show</span></legend>
        {homeSections.map(section => <label key={section} className="admin-check"><input type="checkbox" name={`section-${section}`} defaultChecked={home.sections[section]}/>{sectionLabels[section]}</label>)}</fieldset>
      <div className="admin-actions"><SubmitButton>Save home screen</SubmitButton></div>
    </form>
    <form id="intro" action={saveAppIntro} className="admin-panel admin-form wide">
      <h2>Intro screens</h2>
      <p>Shown once, the first time someone opens the app, after the curtain animation. Each has its own moving illustration.</p>
      <label className="admin-check"><input type="checkbox" name="enabled" defaultChecked={intro.enabled}/>Show the intro to new people</label>
      {[0, 1, 2, 3].map(index => {const slide = intro.slides[index]; return <fieldset key={index} className="admin-list"><legend>Screen {index + 1} {index > 0 && <span>Clear the title to leave it out</span>}</legend>
        <div className="admin-list-fields"><label>Illustration<select name={`scene-${index}`} defaultValue={slide?.scene || introScenes[index]}>{introScenes.map(scene => <option key={scene} value={scene}>{sceneLabels[scene]}</option>)}</select></label>
          <label>Title<input name={`title-${index}`} defaultValue={slide?.title || ''} maxLength={80}/></label></div>
        <label>Text<textarea name={`text-${index}`} defaultValue={slide?.text || ''} rows={2} maxLength={180}/></label></fieldset>;})}
      <div className="admin-actions"><SubmitButton>Save intro screens</SubmitButton></div>
    </form>
  </>;
}
