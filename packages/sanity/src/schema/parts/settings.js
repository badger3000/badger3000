// schemas/siteSettings.js
export default {
  name: "settings",
  title: "Settings",
  type: "document",
  fields: [
    {
      title: "Label",
      name: "label",
      type: "string",
    },
    {
      title: "Site Title",
      name: "title",
      type: "string",
    },
    {
      title: "Location",
      name: "location",
      type: "string",
    },
    {
      title: "Name",
      name: "name",
      type: "string",
    },
    {
      title: "Occupation",
      name: "occupation",
      type: "string",
    },
    {
      title: "Site Description",
      name: "description",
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
      type: "array",
      of: [{type: "reference", to: [{type: "socialLinks"}]}],
    },
    {
      title: "Avatar",
      name: "avatar_image",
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
