/**
 * Editable site content for the company pages. Only add real people, real roles and quotes that the person
 * has agreed in writing to publish. Empty lists show an honest empty state instead of placeholder people.
 * Photos: put files in public/images/ named after each `photo` slot (see public/images/README.md).
 */

export type TeamMember = { name: string; role: string; photo?: string; bio?: string };
export type Position = { title: string; team: string; type: string; location: string; summary: string; applyUrl: string };
export type Testimonial = { quote: string; name: string; role?: string; photo?: string; consentOn: string };

export const TEAM: TeamMember[] = [];
export const POSITIONS: Position[] = [];
export const TESTIMONIALS: Testimonial[] = [];
