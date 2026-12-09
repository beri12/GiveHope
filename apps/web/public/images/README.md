# Site photos

Every photo on the marketing pages is a named **slot**. To fill one, save a file here named after the slot
(`home-hero.jpg`, `.png`, `.webp` or `.avif`), then restart `next dev` or rebuild (`next build`). The list of
files is read when the app starts or builds, so no request is made for photos that aren’t there; an empty slot
shows a neutral placeholder (with the slot name outside production).

**Sample photos.** The `*.sample.jpg` files (and `demo/*.sample.jpg`, used as covers by the seeded demo records) are
AI-generated placeholders made with `bash scripts/images/generate-samples.sh` (prompts in `scripts/images/samples.txt`).
The site marks each one “AI sample image”. A real file named `<slot>.jpg` takes priority, and `SAMPLE_PHOTOS=off` at
build time hides all samples. Delete them before launch.

Use photos you have the rights to. Don’t use stock photos in a way that presents them as real members,
beneficiaries or results. Fundraiser, project and innovation images come from their own pages, not from here.

| Page | Slots (suggested shape) |
|---|---|
| Home | `home-hero` (wide, top arched — hero option A), `home-hero-split` (portrait 4:5 — option B), `home-start` (5:4), `home-voices` (4:3), `home-partner` (landscape) |
| About | `about-hero` (wide), `about-wide` (wide), `about-story-1` … `about-story-4` (square), `about-vision` (wide), `about-team` (landscape) |
| Guide (How it works) | `guide-hero` (wide), `guide-wide` (full-width banner), `guide-cta` (landscape) |
| Help Center | `help-hero` (wide), `help-cta` (landscape) |
| FAQs | `faq-hero`, `faq-giving`, `faq-fundraising`, `faq-ideas-projects`, `faq-account`, `faq-membership` (4:3) , `faq-cta` |
| Contact | `contact-hero` (4:3) |
| Impact | `impact-hero` (4:3), `impact-wide` (wide), `impact-members` (4:3) |
| Testimonials | `testimonials-hero` (wide), `testimonials-cta` |
| Team | `team-hero` (4:3), `team-office-1` … `team-office-4`, `team-cta`; member photos `team-<name>` (4:5) or the `photo` set in `src/lib/site-content.ts` |
| Careers | `careers-hero`, `careers-themes`, `careers-wide`, `careers-cta` |
| Membership | `membership-hero` (wide banner), `membership-tools`, `membership-facilitation`, `membership-free` (4:3), `membership-change` (16:9), `membership-cta` |
| Stories | `stories-hero` (full-width banner) |
| Sign in | `auth` (16:10) |

Team members, job openings and testimonials are edited in `src/lib/site-content.ts`.
