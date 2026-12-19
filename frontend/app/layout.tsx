import "@fontsource-variable/manrope";
import "./style.css";
import "./navigation.css";
import { Header } from "./ui";

export const metadata = {
  title: "CineGestor — On Air",
  description: "Tune into the month's and year's top-rated films and watch official trailers.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
        <footer>
          <div>
            <b>Credits</b> · CineGestor by VUELA · Based on the{" "}
            <a href="https://github.com/Grupo-progra-2/tpFinal">UTN project</a>{" "}
            by Regui9, Micaela612, Magurno-prog and lauti1138.
          </div>
          <div>
            <a href="https://www.themoviedb.org/">
              <img src="/tmdb.svg" width="78" alt="TMDB" />
            </a>{" "}
            This product uses the TMDB API but is not endorsed or certified by
            TMDB.
          </div>
        </footer>
      </body>
    </html>
  );
}
