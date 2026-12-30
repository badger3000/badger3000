/**
 * GET /search-index.json — every searchable thing on the site, one record each,
 * written at build time. The search dialog fetches it on first use
 * (lib/search/dialog.ts); ADR 0016.
 */
import type { APIRoute } from "astro";
import { buildGolfView } from "../lib/golf-view.ts";
import { buildRecords } from "../lib/search/records.ts";
import {
  getArticles,
  getBookmarks,
  getEducation,
  getExperience,
  getExperiments,
  getGolfPage,
  getProjects,
  getSearchText,
  getSkills,
  getTestimonials,
} from "../lib/sanity/index.ts";

export const prerender = true;

export const GET: APIRoute = async () => {
  const [articles, experiments, projects, experience, education, skills, testimonials, bookmarks, golf, text] =
    await Promise.all([
      getArticles(),
      getExperiments(),
      getProjects(),
      getExperience(),
      getEducation(),
      getSkills(),
      getTestimonials(),
      getBookmarks(),
      getGolfPage(),
      getSearchText(),
    ]);

  const records = buildRecords({
    articles,
    experiments,
    projects,
    experience,
    education,
    skills,
    testimonials,
    bookmarks,
    courses: buildGolfView(golf).drawerCourses,
    text,
  });

  return new Response(JSON.stringify(records), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
};
