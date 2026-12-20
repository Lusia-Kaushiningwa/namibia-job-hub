import { Link } from "react-router-dom";

export default function Brand() {
  return (
    <Link to="/" className="brand">
      <span className="mark">NIOC</span>
      <span>Namibia Industry<small>Opportunity Connect</small></span>
    </Link>
  );
}
