/**
 * The `id` of a section a search result jumps to. The page that renders the
 * section and the index that links to it both call these, so they can't drift.
 */
const slug = (parts: (string | null | undefined)[]): string =>
  parts
    .filter(Boolean)
    .join(" ")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");

export const roleAnchor = (entry: { title?: string | null; company?: string | null; startDate?: string | null }) =>
  `role-${slug([entry.title, entry.company, entry.startDate])}`;

export const educationAnchor = (entry: {
  degree?: string | null;
  institution?: string | null;
  startDate?: string | null;
}) => `education-${slug([entry.degree, entry.institution, entry.startDate])}`;

export const skillsAnchor = (category: string | null | undefined) => `skills-${slug([category])}`;

export const testimonialAnchor = (testimonial: { name?: string | null; company?: string | null }) =>
  `testimonial-${slug([testimonial.name, testimonial.company])}`;
