import { Link } from "react-router-dom";
import Brand from "./Brand.jsx";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap foot-grid">
        <div><Brand /><p>Connecting Namibian talent and local businesses to industrial opportunities.</p></div>
        <div><h4>Explore the hubs</h4><Link to="/jobs">Find jobs and internships</Link><Link to="/tenders">Browse tender platforms</Link></div>
        <div><h4>Growing industries</h4><span>Green hydrogen and renewable energy</span><span>Mining and manufacturing</span><span>Construction and infrastructure</span></div>
      </div>
      <div className="wrap copy">© {new Date().getFullYear()} Namibia Industry Opportunity Connect</div>
    </footer>
  );
}
