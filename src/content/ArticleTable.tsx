/** A Markdown table, in a box of its own so a wide one scrolls without moving the page. */
export function ArticleTable({ children }: { children: React.ReactNode }) {
  return (
    <div className="article-table">
      <table>{children}</table>
    </div>
  );
}
