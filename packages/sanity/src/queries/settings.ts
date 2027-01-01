import { defineQuery } from "groq";
import { IMAGE } from "./fragments.ts";

/** `AvatarUser ← settings.name`, and the profile card in the sidebar. */
export const settingsQuery = defineQuery(`*[_type == "settings"][0] {
  name,
  title,
  location,
  occupation,
  description,
  availability{ status, label },
  "avatarImage": avatar_image ${IMAGE},
  "shareImage": share_image ${IMAGE},
  "pageShareImages": page_share_images {
    "articles": articles ${IMAGE},
    "experiments": experiments ${IMAGE},
    "experience": experience ${IMAGE},
    "skills": skills ${IMAGE},
    "testimonials": testimonials ${IMAGE},
    "bookmarks": bookmarks ${IMAGE},
    "golf": golf ${IMAGE},
    "contact": contact ${IMAGE},
    "links": links ${IMAGE}
  },
  "links": links[]->{ siteName, webUrl },
  "linkPage": linkPage {
    handle,
    bio,
    showLatestExperiment,
    "links": links[defined(title) && defined(href)] { _key, title, subtitle, href, icon, count, featured }
  }
}`);

/** Chat — the agent's `about` intent. */
export const settingsForChatQuery = defineQuery(`*[_type == "settings"][0] {
  name, title, location, occupation, description
}`);
