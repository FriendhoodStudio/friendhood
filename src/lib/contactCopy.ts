/* The Start a project page's copy, used until (and wherever) it's left
   blank in Studio's Contact Page. Shared with the Studio schema, which
   starts a new Contact Page off with these same words. */
export const CONTACT_DEFAULTS = {
  step1Kicker: 'Start a project',
  step1Title: "Let's talk about what's next.",
  step2Kicker: 'The project',
  step2Title: 'What do you need?',
  step3Kicker: 'Nearly there',
  step3Title: 'Anything else we should know?',
  firstNameLabel: 'First name',
  lastNameLabel: 'Last name',
  emailLabel: 'Email',
  companyLabel: 'Company / organisation',
  servicesLabel: 'What can we help with?',
  services: ['Strategy', 'Brand', 'Digital', 'Engagement', 'Campaigns', 'Production', 'Other'],
  budgetLabel: 'Budget',
  budgets: ['Under £10k', '£10–25k', '£25–50k', '£50k+', 'Not sure'],
  timelineLabel: 'Timeline',
  timelines: ['0–3 months', '3–6 months', '6–12 months', '12+ months', 'Not sure'],
  messageLabel: 'Tell us more (optional)',
  consentText: "I've read the privacy policy and I'm happy for Friendhood to use these details to reply.",
  nextLabel: 'Next',
  sendLabel: 'Send enquiry',
  thanksKicker: 'Sent',
  thanksTitle: "Thanks, that's with us.",
  thanksText: "We'll be in touch within a couple of working days. In the meantime, have a look at our work.",
};

export type ContactCopy = typeof CONTACT_DEFAULTS;
