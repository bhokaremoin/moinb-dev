import { posts } from "#site/content";
import { PostList } from "@/blog/PostList";
import { latestPosts } from "@/blog/post-queries";
import { sectionHref } from "@/routing/site-urls";
import { MoreLink } from "@/ui/MoreLink";
import { PageSection } from "@/ui/PageSection";

import { StationSpot } from "./background/StationSpot";

export function LatestPosts() {
  if (posts.length === 0) {
    return null;
  }

  return (
    <PageSection
      id="latest-writing"
      title="Latest writing"
      className="mt-36"
      isProminent
    >
      <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_200px] sm:gap-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16">
        <StationSpot kind="language-model" className="h-44 w-full sm:order-2" />
        <PostList
          posts={latestPosts(posts).map((post) => ({
            ...post,
            href: sectionHref("blog", "home", `/${post.slug}`),
          }))}
        />
      </div>
      <MoreLink href={sectionHref("blog", "home")}>
        All posts on blogs.moinb.dev →
      </MoreLink>
    </PageSection>
  );
}
