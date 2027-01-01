// schemas/siteSettings.js
export default {
  name: "settings",
  title: "Settings",
  type: "document",
  // Studio tabs. Every field names one; `profile` opens first.
  groups: [
    {name: "profile", title: "Profile", default: true},
    {name: "availability",
      group: "availability", title: "Availability"},
    {name: "social", title: "Social links"},
    {name: "linkPage", title: "Link page"},
    {name: "share", title: "Share images"},
  ],
  fields: [
    {
      title: "Label",
      name: "label",
      group: "profile",
      type: "string",
    },
    {
      title: "Site Title",
      name: "title",
      group: "profile",
      type: "string",
    },
    {
      title: "Location",
      name: "location",
      group: "profile",
      type: "string",
    },
    {
      title: "Name",
      name: "name",
      group: "profile",
      type: "string",
    },
    {
      title: "Occupation",
      name: "occupation",
      group: "profile",
      type: "string",
    },
    {
      title: "Site Description",
      name: "description",
      group: "profile",
      type: "text",
    },
    {
      // pen `uvJOs` (Availability — States): the pill on /contact.
      title: "Availability",
      name: "availability",
      type: "object",
      options: {collapsible: true, collapsed: false},
      fields: [
        {
          title: "Status",
          name: "status",
          type: "string",
          description: "Sets the dot colour: green, coral or grey.",
          options: {
            list: [
              {title: "Available", value: "available"},
              {title: "Limited", value: "limited"},
              {title: "Not available", value: "closed"},
            ],
            layout: "radio",
          },
          initialValue: "available",
          validation: (rule) => rule.required(),
        },
        {
          title: "Label",
          name: "label",
          type: "string",
          description: 'The pill text, e.g. "Open to work · Oct 2026". Leave empty to hide the pill.',
        },
      ],
    },
    {
      title: "Social Links",
      name: "links",
      group: "social",
      type: "array",
      of: [{type: "reference", to: [{type: "socialLinks"}]}],
    },
    {
      // pen `r5REQ` (Mobile — Links): the /links page for social profiles.
      title: "Link page",
      name: "linkPage",
      type: "object",
      group: "linkPage",
      description: "The /links page you put in social bios. Its social row is the Social links tab plus Email.",
      options: {collapsible: false},
      fields: [
        {
          title: "Handle",
          name: "handle",
          type: "string",
          description: 'The chip at the top, e.g. "@badger3000".',
        },
        {
          title: "Short bio",
          name: "bio",
          type: "text",
          rows: 3,
          description: "Under your name. Leave empty to use the built-in short bio.",
          validation: (rule) => rule.max(180).warning("Keep it to two or three lines on a phone."),
        },
        {
          title: "Show latest experiment",
          name: "showLatestExperiment",
          type: "boolean",
          description: "The card with your newest CodePen experiment, above the links.",
          initialValue: true,
        },
        {
          title: "Links",
          name: "links",
          type: "array",
          description: "In this order. Leave empty to use the built-in list (Ask Badger3000, Articles, Experiments, Experience, Work with me).",
          of: [{type: "linkPageLink"}],
        },
      ],
    },
    {
      title: "Avatar",
      name: "avatar_image",
      group: "profile",
      type: "image",
      options: {
        hotspot: false, // <-- Defaults to false
      },
      fields: [
        {
          // Editing this field will be hidden behind an "Edit"-button
          name: "attribution",
          type: "string",
          title: "Attribution",
        },
      ],
    },
    {
      title: "Share Image",
      name: "share_image",
      group: "share",
      type: "image",
      description: "Default 1200×630 Open Graph share image for the main site (falls back to /og/default.webp).",
      options: {
        hotspot: false, // <-- Defaults to false
      },
      fields: [
        {
          name: "alt",
          type: "string",
          title: "Alt text",
        },
        {
          // Editing this field will be hidden behind an "Edit"-button
          name: "attribution",
          type: "string",
          title: "Attribution",
        },
      ],
    },
    {
      title: "Page Share Images",
      name: "page_share_images",
      group: "share",
      type: "object",
      description: "Optional 1200×630 Open Graph share image overrides per route. Leave blank to use the built-in static card.",
      options: {collapsible: true, collapsed: true},
      fields: [
        {title: "Articles", name: "articles", type: "image", fields: [{name: "alt", type: "string", title: "Alt text"}]},
        {title: "Experiments (CodePen)", name: "experiments", type: "image", fields: [{name: "alt", type: "string", title: "Alt text"}]},
        {title: "Experience", name: "experience", type: "image", fields: [{name: "alt", type: "string", title: "Alt text"}]},
        {title: "Skills", name: "skills", type: "image", fields: [{name: "alt", type: "string", title: "Alt text"}]},
        {title: "Testimonials", name: "testimonials", type: "image", fields: [{name: "alt", type: "string", title: "Alt text"}]},
        {title: "Bookmarks", name: "bookmarks", type: "image", fields: [{name: "alt", type: "string", title: "Alt text"}]},
        {title: "Golf scores", name: "golf", type: "image", fields: [{name: "alt", type: "string", title: "Alt text"}]},
        {title: "Contact", name: "contact", type: "image", fields: [{name: "alt", type: "string", title: "Alt text"}]},
        {title: "Link page", name: "links", type: "image", fields: [{name: "alt", type: "string", title: "Alt text"}]},
      ],
    },
  ],
  preview: {
    select: {
      title: "label",
      disabled: "disabled",
    },
    prepare: (selection, viewOptions) => {
      const {title, disabled} = selection;
      return {
        title: `Settings: ${disabled ? "DISABLED" : title}`,
      };
    },
  },
};
