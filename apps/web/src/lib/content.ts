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

/** Help Center / FAQ sections (questions grouped by topic). */
export const FAQ_SECTIONS: { id: string; title: string; items: [string, string][] }[] = [
  { id: 'getting-started', title: 'Getting started', items: FAQ },
  { id: 'giving', title: 'Giving', items: [
    ['How do I donate?', 'Open a fundraiser, choose “Donate”, enter an amount and continue to the payment page. Your card details are entered with the payment provider, not on our site.'],
    ['Where is my receipt?', 'After the payment provider confirms your donation you are shown a receipt. Signed-in donors also find every receipt under Dashboard → My giving.'],
    ['Can I get a refund?', 'Contact support with your receipt number. Refunds are reviewed by finance staff and processed through the payment provider. A refund appears as complete only after the provider confirms it.'],
    ['Is my donation tax-deductible?', 'That depends on the recipient and on the law where you pay tax. Receipts confirm the payment; they are not tax certificates.'],
  ] },
  { id: 'fundraising', title: 'Fundraising', items: [
    ['How long does review take?', 'A moderator reviews each fundraiser before it goes live. If changes are needed, you receive a note explaining what to fix.'],
    ['How do I withdraw funds?', 'From Dashboard → Fundraising → Finance, request a withdrawal to a payout destination. Funds are released only for verified fundraisers, and every request is reviewed by finance staff.'],
    ['What fees apply?', 'Any platform fee is shown before a donor pays. Payment providers may also charge processing fees.'],
    ['Can I edit my fundraiser after it is live?', 'Yes — update the story and post updates from your dashboard. Supporters who follow it are notified of new updates.'],
  ] },
  { id: 'ideas-projects', title: 'Ideas, projects and partners', items: [
    ['Who can see my idea?', 'You choose: private (only you and your team), summary only, or public. Documents marked private are never shown to visitors.'],
    ['How is project funding status calculated?', 'From funding sources recorded as received (and money raised through a linked fundraiser), compared with the total budget. Pledges are shown separately.'],
    ['What does a facilitator do?', 'Facilitators review partner requests, suggest suitable providers and make introductions. An introduction is not an agreement — you decide whether to work together.'],
  ] },
  { id: 'account', title: 'My account', items: [
    ['How do I change my profile or account types?', 'Go to Dashboard → Settings. Account types (individual, founder, NGO, business, mentor, provider, investor) change what your dashboard shows; they do not give staff permissions.'],
    ['How do I get verified?', 'From Dashboard → Verification, submit evidence such as a registration number, website and document links. A reviewer checks it and records a decision; you are notified either way.'],
    ['I forgot my password. What do I do?', 'Self-service password reset is not available yet. Contact support from the email address on your account and we will help you regain access.'],
    ['How do I close my account?', 'Contact support with the request from the email address on your account. Donation records are kept as financial records where required.'],
  ] },
  { id: 'membership', title: 'Plans and membership', items: [
    ['Do supporters pay to use the platform?', 'No. Giving, following and messaging are free. Organizations and providers can choose a plan for extra tools.'],
    ['How do I start a paid plan?', 'Paid plans are arranged with our team — online plan checkout is not available yet. Contact us from the Membership page.'],
  ] },
];
