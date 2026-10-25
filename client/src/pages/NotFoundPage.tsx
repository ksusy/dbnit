import { Link } from "react-router";
import { Layout } from "../components/Layout";
import { usePageTitle } from "../usePageTitle";

export function NotFoundPage() {
  usePageTitle("Page not found — dbnit");
  // No sidebar: there is nothing to list on this page
  return (
    <Layout>
      <h1>Page not found</h1>
      <p>
        There is nothing at this address. Go to the <Link to="/">home page</Link> or browse the{" "}
        <Link to="/catalog">catalog</Link>.
      </p>
    </Layout>
  );
}
