import type { StationKind } from "@/home/background/station-kinds";

export type ExperienceEntry = {
  period: string;
  role: string;
  company: string;
  impact: string;
  tags: string[];
  /** The small 3D scene beside this job on the home page. */
  station: StationKind;
};

export type SiteProfile = {
  name: string;
  status: string;
  location: string;
  headline: { before: string; emphasis: string; after: string };
  intro: string;
  greeting: string;
  email: string;
  resumeUrl: string;
  socials: { github: string; linkedin: string };
  experience: ExperienceEntry[];
  contact: { heading: string; body: string };
  builtWith: string;
};

export const site: SiteProfile = {
  name: "Moin Bhokare",
  status: "Open to full-stack roles",
  location: "Pune, India",
  headline: {
    before: "I build web products end to end, from ",
    emphasis: "database",
    after: " to pixel.",
  },
  intro:
    "Senior full-stack engineer at BrowserStack, working on Percy, its visual testing suite. Before that I built billing, search and AI code generation features at SuperAGI. IIIT Pune graduate and Smart India Hackathon 2023 winner.",
  greeting: "Hi, I'm Jarvis, Moin's AI agent 👋",
  email: "bhokaremoin@gmail.com",
  // Linked rather than kept in public/: the PDF has a phone number, and this repo is public.
  resumeUrl:
    "https://drive.google.com/file/d/13wB-jFjIge6XmtPjEkWAg6OXRDXbkEDP/view",
  socials: {
    github: "https://github.com/bhokaremoin",
    linkedin: "https://www.linkedin.com/in/moinbhokare",
  },
  experience: [
    {
      period: "Dec 2024 — Now",
      role: "Senior Fullstack Engineer",
      company: "BrowserStack",
      impact:
        "Work on Percy, BrowserStack's visual testing suite. Joined as a Full Stack Developer and was promoted to senior in October 2026.",
      tags: ["Visual testing"],
      station: "visual-testing",
    },
    {
      period: "Jul — Nov 2024",
      role: "Software Development Engineer",
      company: "SuperAGI",
      impact:
        "Cut web socket costs by 40% by moving from Pusher to MQTT on EMQX Cloud. Engineered the SuperCoder code generation pipeline with the research team, and built the filter and search service for the sales CRM.",
      tags: [
        "Go",
        "FastAPI",
        "Ruby on Rails",
        "PostgreSQL",
        "OpenSearch",
        "Kubernetes",
      ],
      station: "servers",
    },
    {
      period: "Jan — Jun 2024",
      role: "Software Development Engineer Intern",
      company: "SuperAGI",
      impact:
        "Owned the Stripe card integration for prepaid billing, automated the billing jobs and raised test coverage from 45% to 93%. Built an A/B testing framework from scratch, used in the launch of 4 key features.",
      tags: ["FastAPI", "Celery", "PostgreSQL", "Redis", "Next.js", "Vue.js"],
      station: "graphics-card",
    },
  ],
  contact: {
    heading: "Let's work together",
    body: "I'm open to full-stack roles. Email is the best way to reach me.",
  },
  builtWith: "Built with Next.js, Tailwind & MDX",
};
