import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { posts, projects } from "#site/content";

import { MdxContent } from "./MdxContent";

const restToTrpc = posts.find((post) => post.slug === "rest-to-trpc")!;
const devutility = projects.find((project) => project.slug === "devutility")!;

describe("MdxContent", () => {
  it("renders compiled MDX with anchored headings", () => {
    render(<MdxContent code={restToTrpc.content} />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "The problem with my REST setup",
      }),
    ).toHaveAttribute("id", "the-problem-with-my-rest-setup");
  });

  it("renders the shared callout component", () => {
    render(<MdxContent code={restToTrpc.content} />);

    expect(screen.getByRole("note")).toHaveTextContent("Short version:");
  });

  it("renders an image with its caption and size", () => {
    render(<MdxContent code={restToTrpc.content} />);

    const image = screen.getByRole("img", { name: /An editor window/ });
    expect(image).toHaveAttribute("width", "1200");
    expect(image).toHaveAttribute("height", "640");
    expect(image.closest("figure")).toHaveTextContent(
      "The routes left after the first week",
    );
    expect(image.closest("p")).toBeNull();
  });

  it("renders a mermaid block as a labelled drawing", () => {
    render(<MdxContent code={restToTrpc.content} />);

    const diagram = screen.getByRole("img", {
      name: "How a request reached the API during the migration",
    });
    expect(diagram.querySelector("svg")).toHaveTextContent("tRPC router");
  });

  it("renders components supplied by the page in place of MDX tags", () => {
    render(
      <MdxContent
        code={devutility.content}
        components={{
          ArchitectureDiagram: () => <p>diagram here</p>,
          MetricCards: () => <p>metrics here</p>,
        }}
      />,
    );

    expect(screen.getByText("diagram here")).toBeInTheDocument();
    expect(screen.getByText("metrics here")).toBeInTheDocument();
  });
});
