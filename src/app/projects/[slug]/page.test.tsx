import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import CaseStudyPage, { generateMetadata, generateStaticParams } from "./page";

// Needs WebGL, which jsdom lacks; it has its own tests.
vi.mock("@/background/PageBackground", () => ({
  PageBackground: ({ children }: { children: React.ReactNode }) => children,
}));

async function renderCaseStudy(slug: string) {
  render(
    await CaseStudyPage({
      params: Promise.resolve({ slug }),
      searchParams: Promise.resolve({}),
    }),
  );
}

describe("CaseStudyPage", () => {
  it("prerenders every case study but not archive-only projects", async () => {
    const slugs = (await generateStaticParams()).map((params) => params.slug);

    expect(slugs).toEqual(
      expect.arrayContaining([
        "devutility",
        "moinb-dev",
        "gpt-for-video",
        "adaptive-traffic-signal",
      ]),
    );
    expect(slugs).not.toContain("qr-code-generator");
  });

  it("opens with a back link, the title and the summary", async () => {
    await renderCaseStudy("devutility");

    expect(
      screen.getByRole("link", { name: "← All projects" }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "DevUtility: clipboard history and snippets, one shortcut away",
    );
  });

  it("shows the project's own station", async () => {
    await renderCaseStudy("adaptive-traffic-signal");

    const stations = document.querySelectorAll("[data-station]");
    expect(
      [...stations].map((spot) => spot.getAttribute("data-station")),
    ).toEqual(["traffic"]);
  });

  it("offers live and source links only when they exist", async () => {
    await renderCaseStudy("moinb-dev");
    expect(
      screen.getByRole("link", { name: "Live site ↗" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Source code ↗" }),
    ).toBeInTheDocument();
  });

  it("hides the live link for a project without a live site", async () => {
    await renderCaseStudy("gpt-for-video");

    expect(
      screen.queryByRole("link", { name: "Live site ↗" }),
    ).not.toBeInTheDocument();
  });

  it("lists role, timeline, stack and users as facts", async () => {
    await renderCaseStudy("devutility");

    const facts = screen.getByText("Role").closest("dl")!;
    expect(
      within(facts)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["Role", "Timeline", "Stack", "Users"]);
    expect(facts).toHaveTextContent("React Native, Swift, TypeScript");
  });

  it("follows the case-study template", async () => {
    await renderCaseStudy("devutility");

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual([
      "The problem",
      "Constraints",
      "Architecture",
      "Key decisions",
      "Results",
      "What I'd do differently",
    ]);
  });

  it("draws the architecture and the result metrics", async () => {
    await renderCaseStudy("devutility");

    expect(
      screen.getByRole("list", { name: "Architecture" }),
    ).toHaveTextContent("Swift panels");
    expect(screen.getByText("15")).toBeInTheDocument();
    expect(screen.getByText("recent copies kept")).toBeInTheDocument();
  });

  it("links to the neighbouring case studies", async () => {
    await renderCaseStudy("moinb-dev");

    expect(
      screen.getByRole("link", { name: "Previous DevUtility" }),
    ).toHaveAttribute("href", "/devutility");
    expect(
      screen.getByRole("link", { name: "Next GPTForVideo" }),
    ).toHaveAttribute("href", "/gpt-for-video");
  });

  it("is not found for an unknown slug", async () => {
    await expect(renderCaseStudy("missing")).rejects.toThrow();
  });
});

describe("case study metadata", () => {
  it("is canonical on the projects host with its own share image", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "devutility" }),
      searchParams: Promise.resolve({}),
    });

    expect(metadata.title).toBe("DevUtility");
    expect(metadata.alternates?.canonical).toBe(
      "https://projects.moinb.dev/devutility",
    );
    expect(metadata.openGraph).toMatchObject({
      images: [{ url: "https://projects.moinb.dev/devutility/og.png" }],
    });
  });
});
