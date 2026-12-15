import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ExperienceBoundary } from "./components/experience-boundary";
import { PortalNav } from "./components/portal-nav";
import { EXPERIENCES } from "./experiences";
import { HomePage } from "./pages/home";

const EXPERIENCE_ROUTES = EXPERIENCES.flatMap((experience) => {
  if (experience.status !== "live") return [];
  return [{ ...experience, Component: lazy(experience.load) }];
});

function ExperienceFallback({ theme }: { theme: "dark" | "light" }) {
  return (
    <div className={`experience-fallback experience-fallback--${theme}`} role="status" aria-live="polite">
      <span>Loading the experiment</span>
      <i aria-hidden="true" />
    </div>
  );
}

function RouteFallback() {
  const { pathname, search, hash } = useLocation();
  if (pathname === "/experiences/turbofan" || pathname === "/experiences/turbofan.html") {
    const query = new URLSearchParams(search);
    query.set("piece", "turbofan");
    return <Navigate to={{ pathname: "/experiences/mechanical-symphony", search: query.toString(), hash }} replace />;
  }
  const entry = EXPERIENCE_ROUTES.find(({ path }) => pathname === `${path}.html`);
  return <Navigate to={entry ? { pathname: entry.path, search, hash } : "/"} replace />;
}

export function App() {
  return (
    <div className="portal-shell">
      <PortalNav />
      <main className="portal-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          {EXPERIENCE_ROUTES.map(({ id, path, chromeTheme, Component }) => (
            <Route
              key={id}
              path={path}
              element={
                <ExperienceBoundary theme={chromeTheme}>
                  <Suspense fallback={<ExperienceFallback theme={chromeTheme} />}>
                    <Component />
                  </Suspense>
                </ExperienceBoundary>
              }
            />
          ))}
          <Route path="*" element={<RouteFallback />} />
        </Routes>
      </main>
    </div>
  );
}
