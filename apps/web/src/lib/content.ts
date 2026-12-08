import { BRAND } from './config';

/** Platform FAQ. Statements describe how the software works — no unverifiable guarantees. */
export const FAQ: [string, string][] = [
  [`What can I do on ${BRAND}?`, 'Raise money for a cause, publish an innovation and find mentors, plan and fund development projects, discover grants and programmes, and find service providers or partners through facilitators — all with one account.'],
  ['How do I know a campaign or organization is genuine?', 'Look for the “Verified” badge. It appears only after a reviewer has checked submitted evidence. Everything else is labelled “Not verified”, and content marked “Demo” is fictional sample data. You can report anything suspicious from its page.'],
  ['When does my donation count?', 'Only when the payment provider confirms it. Until then it is shown as pending. You receive a receipt with a reference number once the payment succeeds.'],
  ['Are there fees?', 'Any platform fee is configured by the operator and shown before you pay. Donors can optionally add a tip. Payment providers may charge their own processing fees.'],
  [`Can I invest in startups on ${BRAND}?`, `No. Investment-related listings are informational only. ${BRAND} does not sell securities or take investments; any investment happens outside the platform under the relevant regulations.`],
  ['Are funding opportunities real?', 'Opportunities come from the organizations that publish them or from moderators, with a link to the original source and the date it was last checked. Always confirm details with the provider before applying.'],
  ['Who can see my confidential documents?', 'Innovation and project documents marked private are only visible to you and your team. Verification evidence is only visible to the reviewers assigned to it.'],
];
