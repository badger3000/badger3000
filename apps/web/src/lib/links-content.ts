/**
 * /links defaults (pen `r5REQ`). Sanity's `settings.linkPage` overrides each
 * part; these keep the page whole before it is filled in, and in a
 * credential-less build.
 */
import type { LinkPageLink } from "./sanity/types.ts";

export const handle = "@badger3000";

export const bio =
  "Frontend developer and digital experience consultant with 17+ years building scalable, responsive web apps for brands like Sony, Samsung and Headspace.";

/** The pen's rows, in order. */
export const links: Omit<LinkPageLink, "_key">[] = [
  { title: "Ask Badger3000", subtitle: "Chat with my portfolio agent", href: "/", icon: "bot", count: null, featured: true },
  { title: "Articles", subtitle: "Writing on web & design", href: "/articles", icon: "file-text", count: "articles", featured: null },
  { title: "Experiments", subtitle: "CodePen & shader sketches", href: "/codepen", icon: "flask-conical", count: "experiments", featured: null },
  { title: "Experience", subtitle: "17+ years · Sony, Samsung, Headspace", href: "/experience", icon: "briefcase", count: null, featured: null },
  { title: "Work with me", subtitle: "Tell me about your project", href: "/contact", icon: "mail", count: null, featured: null },
];
