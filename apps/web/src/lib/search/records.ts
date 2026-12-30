/**
 * Content → search records. Pure: the build (pages/search-index.json.ts) and
 * the check script both call it, so it imports no `astro:*` module.
 */
import type {
  Article,
  Bookmark,
  EducationEntry,
  ExperienceEntry,
  Experiment,
  Project,
  SkillCategory,
  Testimonial,
} from "../sanity/types.ts";
import { nav } from "../nav.ts";
import { educationAnchor, roleAnchor, skillsAnchor, testimonialAnchor } from "./anchor.ts";

/** Each type, its group heading and its row icon. */
export const searchTypes = {
  page: { label: "Pages", icon: "house" },
  article: { label: "Articles", icon: "newspaper" },
  experiment: { label: "Experiments", icon: "code-xml" },
  project: { label: "Projects", icon: "folder-git-2" },
  role: { label: "Experience", icon: "briefcase" },
  education: { label: "Education", icon: "graduation-cap" },
  skill: { label: "Skills", icon: "sparkles" },
  testimonial: { label: "Testimonials", icon: "quote" },
  course: { label: "Golf courses", icon: "flag" },
  bookmark: { label: "Bookmarks", icon: "bookmark" },
} as const;

export type SearchType = keyof typeof searchTypes;

export interface SearchRecord {
  id: number;
  type: SearchType;
  title: string;
  /** Shown on the right of the row: a topic, a company, a domain. */
  meta: string;
  href: string;
  /** Leaves the site, in a new tab. */
  external?: true;
  /** Overrides the type's icon (the pages each have their own). */
  icon?: string;
  /** Searched, never shown. */
  keywords?: string;
}

const pages = [
  { title: "Home", href: "/", icon: "house", meta: "chat", keywords: "ask agent badger" },
  ...nav.map((entry) => ({ title: entry.label, href: entry.href, icon: entry.icon, meta: "page", keywords: entry.id })),
  { title: "Contact", href: "/contact", icon: "mail", meta: "page", keywords: "email message hire" },
];

/** Every icon a row can ask for; the dialog renders one of each. */
export const searchIcons = [
  ...new Set([...Object.values(searchTypes).map((type) => type.icon), ...pages.map((page) => page.icon)]),
];

/**
 * The words of some texts, each once. An article body shrinks to its
 * vocabulary, which is all a search needs. Split as MiniSearch splits.
 */
export function words(...texts: (string | null | undefined)[]): string {
  const found = texts
    .join(" ")
    .toLowerCase()
    .split(/[\n\r\p{Z}\p{P}]+/u)
    .filter((word) => word.length > 1 && word.length <= 40);
  return [...new Set(found)].join(" ");
}

/** An http(s) URL's host without `www.`; anything else is not linked. */
const hostOf = (url: string | null | undefined): string | undefined => {
  try {
    const parsed = new URL(url ?? "");
    return /^https?:$/.test(parsed.protocol) ? parsed.hostname.replace(/^www\./, "") : undefined;
  } catch {
    return undefined;
  }
};

export interface SearchContent {
  articles: Article[];
  experiments: Experiment[];
  projects: Project[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skills: SkillCategory[];
  testimonials: Testimonial[];
  bookmarks: Bookmark[];
  /** The courses the golf page has a drawer for. */
  courses: { slug: string; name: string; location?: string }[];
  /** Body text by document id (`searchTextQuery`). */
  text: { id: string; text: string | null }[];
}

export function buildRecords(content: SearchContent): SearchRecord[] {
  const bodies = new Map(content.text.map((row) => [row.id, row.text]));
  const records: Omit<SearchRecord, "id">[] = pages.map((page) => ({ type: "page", ...page }));

  for (const article of content.articles) {
    if (!article.slug) continue;
    records.push({
      type: "article",
      title: article.title ?? "Untitled",
      meta: article.topic ?? "article",
      href: `/articles/${article.slug}`,
      keywords: words(article.excerpt, bodies.get(article.id)),
    });
  }

  for (const pen of content.experiments) {
    if (!pen.slug) continue;
    records.push({
      type: "experiment",
      title: pen.title ?? "Untitled",
      meta: pen.topic ?? "experiment",
      href: `/codepen/${pen.slug}`,
      keywords: words(pen.excerpt, bodies.get(pen.id)),
    });
  }

  // Projects have no page of their own: no URL, nothing to open.
  for (const project of content.projects) {
    const host = hostOf(project.webUrl);
    if (!host) continue;
    records.push({
      type: "project",
      title: project.title ?? "Untitled",
      meta: project.topic ?? host,
      href: project.webUrl!,
      external: true,
      keywords: words(project.excerpt, project.tech?.join(" "), bodies.get(project.id)),
    });
  }

  for (const entry of content.experience) {
    records.push({
      type: "role",
      title: entry.title,
      meta: entry.company ?? "",
      href: `/experience#${roleAnchor(entry)}`,
      keywords: words(entry.location, entry.description),
    });
  }

  for (const entry of content.education) {
    records.push({
      type: "education",
      title: entry.degree,
      meta: entry.institution ?? "",
      href: `/experience#${educationAnchor(entry)}`,
      keywords: words(entry.location, entry.description),
    });
  }

  for (const category of content.skills) {
    for (const skill of category.skills ?? []) {
      records.push({
        type: "skill",
        title: skill.name,
        meta: category.name,
        href: `/skills#${skillsAnchor(category.name)}`,
      });
    }
  }

  for (const testimonial of content.testimonials) {
    records.push({
      type: "testimonial",
      title: testimonial.name,
      meta: testimonial.company ?? testimonial.role ?? "",
      href: `/testimonials#${testimonialAnchor(testimonial)}`,
      keywords: words(testimonial.role, testimonial.content),
    });
  }

  for (const course of content.courses) {
    records.push({
      type: "course",
      title: course.name,
      meta: course.location ?? "golf",
      href: `/golf?course=${encodeURIComponent(course.slug)}`,
      keywords: "golf course rounds",
    });
  }

  for (const bookmark of content.bookmarks) {
    const host = hostOf(bookmark.url);
    if (!host) continue;
    records.push({
      type: "bookmark",
      title: bookmark.title ?? host,
      meta: host,
      href: bookmark.url,
      external: true,
      keywords: words(bookmark.folder),
    });
  }

  return records.map((record, id) => ({ id, ...record }));
}
