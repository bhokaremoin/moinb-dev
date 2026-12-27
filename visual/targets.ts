import { BLOG_URL, PROJECTS_URL, ROOT_URL } from "../e2e/hosts";

export type Theme = "light" | "dark";

export type ScreenSize = {
  name: "phone" | "tablet" | "laptop" | "wide";
  width: number;
  height: number;
  /** Dark mode shares the light layouts, so two sizes are enough to catch colour problems. */
  themes: readonly Theme[];
};

export type PageTarget = {
  name: string;
  url: string;
  expectedStatus: 200 | 404;
};

export const SCREEN_SIZES: readonly ScreenSize[] = [
  { name: "phone", width: 390, height: 844, themes: ["light", "dark"] },
  { name: "tablet", width: 768, height: 1024, themes: ["light"] },
  { name: "laptop", width: 1280, height: 800, themes: ["light", "dark"] },
  { name: "wide", width: 1440, height: 900, themes: ["light"] },
];

export const PAGES: readonly PageTarget[] = [
  { name: "home", url: `${ROOT_URL}/`, expectedStatus: 200 },
  { name: "now", url: `${ROOT_URL}/now`, expectedStatus: 200 },
  { name: "uses", url: `${ROOT_URL}/uses`, expectedStatus: 200 },
  { name: "projects", url: `${PROJECTS_URL}/`, expectedStatus: 200 },
  {
    name: "case-study",
    url: `${PROJECTS_URL}/devutility`,
    expectedStatus: 200,
  },
  { name: "blog", url: `${BLOG_URL}/`, expectedStatus: 200 },
  { name: "post", url: `${BLOG_URL}/rest-to-trpc`, expectedStatus: 200 },
  {
    name: "not-found",
    url: `${BLOG_URL}/missing-visual-review`,
    expectedStatus: 404,
  },
];
