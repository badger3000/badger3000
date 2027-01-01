// One row on the /links page (pen `r5REQ`, `LinkRow`). Used by settings.linkPage.links.

/** lucide names the page can draw. apps/web's Icon throws on any other name, so the list is closed. */
const ICONS = [
  {title: "Chat bot", value: "bot"},
  {title: "Article", value: "file-text"},
  {title: "Newspaper", value: "newspaper"},
  {title: "Flask (experiments)", value: "flask-conical"},
  {title: "Code", value: "code-xml"},
  {title: "Briefcase", value: "briefcase"},
  {title: "Mail", value: "mail"},
  {title: "Calendar", value: "calendar"},
  {title: "Sparkles", value: "sparkles"},
  {title: "Quote", value: "quote"},
  {title: "Bookmark", value: "bookmark"},
  {title: "Flag (golf)", value: "flag"},
  {title: "Download", value: "download"},
  {title: "Video", value: "video"},
  {title: "Mic", value: "mic"},
  {title: "Link", value: "link"},
];

/** A page on this site ("/articles") or a full address (https:, mailto:). */
const validHref = (value) => {
  if (!value) return "Required";
  if (/^\/(?!\/)/.test(value) || /^https:\/\/[^\s]+$/.test(value) || /^mailto:[^\s@]+@[^\s@]+$/.test(value)) return true;
  return 'Use a site path like "/articles", or a full https:// or mailto: address.';
};

export default {
  title: "Link",
  name: "linkPageLink",
  type: "object",
  fields: [
    {title: "Title", name: "title", type: "string", validation: (rule) => rule.required()},
    {
      title: "Subtitle",
      name: "subtitle",
      type: "string",
      description: "One short line under the title.",
      validation: (rule) => rule.max(60).warning("Long subtitles wrap on a phone."),
    },
    {
      title: "Link",
      name: "href",
      type: "string",
      description: 'A site path ("/articles") opens in the same tab; a full address opens a new one.',
      validation: (rule) => rule.custom(validHref),
    },
    {
      title: "Icon",
      name: "icon",
      type: "string",
      options: {list: ICONS},
      initialValue: "link",
      validation: (rule) => rule.required(),
    },
    {
      title: "Count",
      name: "count",
      type: "string",
      description: "Show how many items the section has.",
      options: {
        list: [
          {title: "Articles", value: "articles"},
          {title: "Experiments", value: "experiments"},
        ],
      },
    },
    {
      title: "Featured",
      name: "featured",
      type: "boolean",
      description: "Draw this row dark, as the main action. Use it on one link.",
      initialValue: false,
    },
  ],
  preview: {
    select: {title: "title", subtitle: "href", featured: "featured"},
    prepare: ({title, subtitle, featured}) => ({title: featured ? `★ ${title}` : title, subtitle}),
  },
};
