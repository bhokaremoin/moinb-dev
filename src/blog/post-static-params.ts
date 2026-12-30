// Next fails the build when a dynamic route has no params to prerender, so an empty blog lists one
// slug that matches no post and renders as not found. See
// node_modules/next/dist/docs/messages/empty-generate-static-params.md
const NO_POSTS_SLUG = "__no-posts__";

export function postStaticParams(posts: { slug: string }[]) {
  if (posts.length === 0) {
    return [{ slug: NO_POSTS_SLUG }];
  }
  return posts.map((post) => ({ slug: post.slug }));
}
