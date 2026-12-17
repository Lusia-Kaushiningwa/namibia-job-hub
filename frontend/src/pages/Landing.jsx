import { Link } from "react-router-dom";
import industry from "../assets/industry.jpg";
import talent from "../assets/talent.svg";
import companies from "../assets/companies.svg";

export default function Landing() {
  return (
    <>
      <section className="band">
        <div className="wrap split">
          <div>
            <h1>Local potential.<br /><em>Industrial growth.</em></h1>
            <p>One place for Namibian talent and businesses to find work and the opportunities shaping our industrial future.</p>
            <Link className="btn lime" to="/jobs">Find your next role →</Link>
            <Link className="btn ghost" to="/tenders">Explore tenders ↗</Link>
          </div>
          <img className="shot" src={industry} alt="Illustration of wind, solar, shipping and road transport linked in one network" />
        </div>
      </section>

      <section className="why">
        <div className="wrap">
          <h2>One platform. Two connected markets.</h2>
          <div className="duo">
            <article><img src={talent} alt="Illustration of a graduate and a job seeker with a laptop" /><h3>Talent</h3><p>People looking for jobs, skills and a route into growing industries.</p><Link to="/jobs">See job platforms →</Link></article>
            <article><img src={companies} alt="Illustration of a project team in hard hats with site plans" /><h3>Companies</h3><p>Employers, buyers and project developers looking for local capability.</p><Link to="/tenders">See tender platforms →</Link></article>
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="cta">
          <div><h2>Opportunity should be easier to find.</h2><p>Discover what Namibia’s industries need and connect your talent or business to it.</p></div>
          <Link className="btn primary" to="/tenders">Explore the tender hub →</Link>
        </section>
      </div>
    </>
  );
}
