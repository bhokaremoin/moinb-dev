import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import HomePage from "../(home)/page";
import PostPage, { generateStaticParams } from "./[slug]/page";
import BlogPage from "./page";

vi.mock("#site/content", async (importOriginal) => ({
  ...(await importOriginal<typeof import("#site/content")>()),
  posts: [],
}));

describe("before the first post is published", () => {
  it("tells blog visitors that there are no posts yet", () => {
    render(<BlogPage />);

    expect(screen.getByText("No posts yet.")).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Filter posts" }),
    ).not.toBeInTheDocument();
  });

  it("leaves the latest writing section off the home page", () => {
    render(<HomePage />);

    expect(
      screen.queryByRole("region", { name: "Latest writing" }),
    ).not.toBeInTheDocument();
  });

  it("answers the build's stand-in slug with not found", async () => {
    const [params] = generateStaticParams();

    await expect(
      PostPage({
        params: Promise.resolve(params),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });
});
