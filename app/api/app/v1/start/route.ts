import {handle, ok, preflight} from '@/lib/server/app/http';
import {readAppSettings} from '@/lib/server/app/settings';
import {emailConfigured} from '@/lib/server/email';
import {getSiteContent} from '@/lib/server/content';
import {fieldOptions, formDefinitions} from '@/lib/forms';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

/** Everything but films and posts: the app's own settings, and the website's cinemas, café, gallery, story and forms. */
export const GET = handle(async () => {
  const [settings, content, resets] = await Promise.all([readAppSettings(), getSiteContent(), emailConfigured()]);
  const {home, experience, about, contact, cafe, gallery, career, advertising, pages} = content;
  return ok({
    settings: {...settings, accounts: {...settings.accounts, resets}},
    contactEmail: content.contactEmail, facebook: content.facebook, cinemas: content.cinemas,
    experience: {...experience, heading: home.featureHeading, text: home.featureText, note: home.featureNote},
    heritage: {year: home.heritageYear, heading: home.heritageHeading, text: home.heritageText},
    about, faq: contact.faq, cafe, gallery: gallery.photos,
    career: {image: career.image, heading: career.heading, text: career.text}, advertising: {heading: advertising.heading, text: advertising.text, image: advertising.image, formats: advertising.formats},
    copy: Object.fromEntries(Object.entries(pages).map(([slug, page]) => [slug, {title: page.title, heading: page.heading, description: page.description}])),
    forms: Object.values(formDefinitions).map(form => ({type: form.type, noun: form.noun, submitLabel: form.submitLabel, successTitle: form.successTitle, successMessage: form.successMessage,
      fields: form.fields.map(({name, label, type, required, placeholder, hint, allCinemas, min, max, ...field}) => ({name, label, type, required: Boolean(required), placeholder, hint, allCinemas, min, max,
        options: type === 'select' || type === 'checkboxes' ? fieldOptions({name, label, type, ...field}, content.formOptions) : undefined}))})),
  });
});
