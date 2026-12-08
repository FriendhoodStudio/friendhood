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
    { name: 'step1', title: 'Step 1: about you' },
    { name: 'project', title: 'Step 2: the project' },
    { name: 'step3', title: 'Step 3: anything else' },
    { name: 'buttons', title: 'Buttons', options: { collapsible: true, collapsed: true } },
    { name: 'thanks', title: 'After sending' },
  ],
  fields: [
    str('step1Kicker', 'Small heading', 'step1'),
    str('step1Title', 'Heading', 'step1'),
    str('firstNameLabel', 'First name label', 'step1'),
    str('lastNameLabel', 'Last name label', 'step1'),
    str('emailLabel', 'Email label', 'step1'),
    str('companyLabel', 'Company label', 'step1'),

    str('step2Kicker', 'Small heading', 'project'),
    str('step2Title', 'Heading', 'project'),
    str('servicesLabel', 'Services question', 'project'),
    options('services', 'Services'),
    str('budgetLabel', 'Budget question', 'project'),
    options('budgets', 'Budget ranges'),
    str('timelineLabel', 'Timeline question', 'project'),
    options('timelines', 'Timelines'),

    str('step3Kicker', 'Small heading', 'step3'),
    str('step3Title', 'Heading', 'step3'),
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

    str('nextLabel', 'Next button', 'buttons'),
    str('sendLabel', 'Send button', 'buttons'),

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
