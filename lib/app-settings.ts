// What Admin → Application controls, shared by the admin, the app API and (as a type) the mobile app.
// Films, showtimes, cinemas, café, gallery and blog are the website's own content and are not repeated here.
export const introScenes = ['projector', 'ticket', 'reminder', 'cinemas'] as const;
export type IntroScene = typeof introScenes[number];
export const sceneLabels: Record<IntroScene, string> = {projector: 'Projector and light beam', ticket: 'Ticket and showtimes', reminder: 'Bell and popcorn', cinemas: 'Two cinemas on the river'};
export type IntroSlide = {scene: IntroScene; title: string; text: string};
export const homeSections = ['comingSoon', 'experience', 'cafe', 'blog', 'heritage'] as const;
export type HomeSection = typeof homeSections[number];
export const sectionLabels: Record<HomeSection, string> = {comingSoon: 'Coming soon', experience: 'The Udayan experience', cafe: 'DPD Café', blog: 'From the blog', heritage: 'Entertaining since 1946'};

export type AppSettings = {
  intro: {enabled: boolean; slides: IntroSlide[]};
  home: {announcement: string; /** Films now showing, in a popup each time the app is opened. */ popup: boolean; /** The heritage card in the middle of the home screen. */ legacy: {enabled: boolean; number: string; heading: string; text: string; english: string}; banner: {enabled: boolean; image: string; title: string; text: string; link: string}; sections: Record<HomeSection, boolean>};
  accounts: {guests: boolean; signUp: boolean};
  status: {maintenance: boolean; message: string; minVersion: string; androidUrl: string; iosUrl: string};
};
export const defaultAppSettings: AppSettings = {
  intro: {enabled: true, slides: [
    {scene: 'projector', title: 'Some stories deserve a bigger screen.', text: '2K laser projection and Dolby 7.1 sound, close to home in Hooghly.'},
    {scene: 'ticket', title: 'From poster to seat in two taps.', text: 'See every show at both cinemas, then choose your seats on District.'},
    {scene: 'reminder', title: 'Never miss the first show.', text: 'Save the films you’re waiting for. We’ll remind you before the lights go down.'},
  ]},
  home: {announcement: '', popup: true, legacy: {enabled: true, number: '৮০', heading: 'আপনার সিনেমার ঠিকানা', text: '৮০ বছরের ঐতিহ্য, আধুনিক সিনেমার অভিজ্ঞতা', english: 'A legacy of 80 years. A whole new world of cinema.'}, banner: {enabled: false, image: '', title: '', text: '', link: ''}, sections: {comingSoon: true, experience: true, cafe: true, blog: true, heritage: true}},
  accounts: {guests: true, signUp: true},
  status: {maintenance: false, message: 'We’re getting the next show ready. Please check back in a little while.', minVersion: '1.0.0', androidUrl: '', iosUrl: ''},
};
export const versionPattern = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;
/** Where a banner or notification may lead: a screen in the app, or a web address. */
export const appLinks = {'': 'Nothing (just opens the app)', '/movies': 'Movies & showtimes', '/movies?tab=soon': 'Coming soon', '/cinemas': 'Cinemas', '/cafe': 'DPD Café', '/blog': 'Blog', '/gallery': 'Gallery'} as const;
export const isAppLink = (value: string) => Object.hasOwn(appLinks, value) || /^\/(film|blog)\/[\w-]{1,120}$/.test(value) || /^https:\/\/[^\s"'<>]{4,400}$/.test(value);
