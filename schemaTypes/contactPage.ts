import { defineField, defineType } from 'sanity';

import { CONTACT_DEFAULTS } from '../src/lib/contactCopy';

/* The Start a project page (/contact). Every field has a default (see
   src/lib/contactCopy.ts), so the form reads well before anything's
   filled in here. */

const str = (name: keyof typeof CONTACT_DEFAULTS, title: string, fieldset: string, description?: string) =>
  defineField({ name, title, type: 'string', fieldset, description, initialValue: CONTACT_DEFAULTS[name] as string });

const options = (name: 'services' | 'budgets' | 'timelines', title: string) =>
  defineField({
    name,
    title,
    type: 'array',
    of: [{ type: 'string' }],
    fieldset: 'project',
    description: 'The tags to pick from, in order.',
    initialValue: CONTACT_DEFAULTS[name],
    validation: (rule) => rule.min(1),
  });

export default defineType({
  name: 'contactPage',
  title: 'Contact Page',
  type: 'document',
  fieldsets: [
    { name: 'intro', title: 'Heading' },
    { name: 'step1', title: 'About you' },
    { name: 'project', title: 'The project' },
    { name: 'step3', title: 'Message and sending' },
    { name: 'thanks', title: 'After sending' },
  ],
  fields: [
    str('title', 'Heading', 'intro'),
    str('copyEmailText', 'Copy-email line', 'step3', 'Sits under the Send button. Clicking it copies hello@friendhood.co.uk. The words "click here" are underlined.'),
    str('copiedText', 'Once copied', 'step3', 'Shows for a moment after clicking.'),
    str('firstNameLabel', 'First name label', 'step1'),
    str('lastNameLabel', 'Last name label', 'step1'),
    str('emailLabel', 'Email label', 'step1'),
    str('companyLabel', 'Company label', 'step1'),

    str('servicesLabel', 'Services question', 'project'),
    options('services', 'Services'),
    str('budgetLabel', 'Budget question', 'project'),
    options('budgets', 'Budget ranges'),
    str('timelineLabel', 'Timeline question', 'project'),
    options('timelines', 'Timelines'),

    str('messageLabel', 'Message label', 'step3'),
    defineField({
      name: 'consentText',
      title: 'Privacy tick-box text',
      type: 'text',
      rows: 2,
      fieldset: 'step3',
      description: 'The words "privacy policy" link to the privacy page automatically.',
      initialValue: CONTACT_DEFAULTS.consentText,
    }),

    str('sendLabel', 'Send button', 'step3'),

    str('thanksKicker', 'Small heading', 'thanks'),
    str('thanksTitle', 'Heading', 'thanks'),
    defineField({
      name: 'thanksText',
      title: 'Text',
      type: 'text',
      rows: 3,
      fieldset: 'thanks',
      description: 'The words "our work" link to the Work page automatically.',
      initialValue: CONTACT_DEFAULTS.thanksText,
    }),
  ],
  preview: { prepare: () => ({ title: 'Contact Page' }) },
});
