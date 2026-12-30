import { describe, expect, it } from "vitest";

import { postStaticParams } from "./post-static-params";

describe("postStaticParams", () => {
  it("lists the slug of every post", () => {
    expect(
      postStaticParams([{ slug: "first-post" }, { slug: "second-post" }]),
    ).toEqual([{ slug: "first-post" }, { slug: "second-post" }]);
  });

  it("still returns one entry when there are no posts, because the build requires it", () => {
    expect(postStaticParams([])).toHaveLength(1);
  });
});
