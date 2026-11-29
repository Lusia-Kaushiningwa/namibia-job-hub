import { Link } from "react-router-dom";

export default function About() {
  return (
    <section className="py-5">
      <div className="container" style={{ maxWidth: 820 }}>
        <p className="njh-eyebrow text-njh">ABOUT US</p>
        <h1 className="njh-h2">Every recruitment platform. One destination.</h1>
        <p className="lead text-muted">
          Namibia Job Hub is a centralised directory of recruitment websites and job vacancy platforms serving Namibia.
        </p>
        <p>
          Job seekers often have to visit many separate job boards, recruitment agencies, government portals and company
          career pages to find work. Namibia Job Hub brings these together in one organised place, so you can discover,
          search and filter them quickly.
        </p>
        <p>
          We don’t host vacancies or replace existing recruitment websites. We connect you to the original platforms,
          where you apply directly.
        </p>

        <h2 className="h5 mt-4">What you can do</h2>
        <ul>
          <li>Browse and search job boards, government portals, agencies and company career pages.</li>
          <li>Filter by platform type and industry.</li>
          <li>Create a free account to get personal “NEW” vacancy badges, synced across your devices.</li>
          <li>Suggest a platform we are missing. Our team reviews every submission.</li>
        </ul>

        <h2 className="h5 mt-4">How “NEW” badges work</h2>
        <p>
          When you open a platform through Namibia Job Hub we record the visit. Vacancies we detect on that platform
          afterwards are counted as new until you open it again. We can only tell that you opened the link, not that you
          read the vacancies, and not every platform supports automatic vacancy detection.
        </p>

        <Link to="/" className="btn btn-njh">Explore platforms</Link>
      </div>
    </section>
  );
}
