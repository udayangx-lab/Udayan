import {merge, readSetting, writeSetting} from '../content';
import {defaultAppSettings, introScenes, type AppSettings} from '@/lib/app-settings';
import {currentYears} from '@/lib/since';

export async function readAppSettings(): Promise<AppSettings> {
  const settings = currentYears(merge(defaultAppSettings, await readSetting<Partial<AppSettings>>('app-settings')));
  const slides = settings.intro.slides.filter(slide => introScenes.includes(slide.scene) && slide.title);
  return {...settings, intro: {...settings.intro, slides: slides.length ? slides : defaultAppSettings.intro.slides}};
}
export async function saveAppSettings(update: Partial<AppSettings>) {await writeSetting('app-settings', {...await readAppSettings(), ...update});}
