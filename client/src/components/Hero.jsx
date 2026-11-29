export default function Hero({ onExplore }) {
  return (
    <section className="njh-hero">
      {/* Decorative savannah landscape (inline SVG, no image file needed) */}
      <svg
        className="njh-hero-art"
        viewBox="0 0 1440 520"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6c995" />
            <stop offset="0.55" stopColor="#f0a56a" />
            <stop offset="1" stopColor="#d9744a" />
          </linearGradient>
        </defs>
        <rect width="1440" height="520" fill="url(#sky)" />
        <circle cx="1120" cy="170" r="70" fill="#fde7bd" opacity="0.9" />
        {/* granite domes */}
        <path
          d="M0 420 Q140 250 300 330 Q380 190 520 290 Q640 230 760 360 L760 520 L0 520Z"
          fill="#9c4a33"
        />
        <path
          d="M560 430 Q720 230 900 340 Q1010 250 1130 350 Q1290 280 1440 410 L1440 520 L560 520Z"
          fill="#7d3a2a"
        />
        <rect y="430" width="1440" height="90" fill="#4a2a1f" />
        {/* acacia trees */}
        <g fill="#2c1912">
          <rect x="1030" y="360" width="8" height="80" />
          <ellipse cx="1034" cy="358" rx="70" ry="16" />
          <rect x="260" y="385" width="6" height="60" />
          <ellipse cx="263" cy="384" rx="50" ry="12" />
          <rect x="1280" y="395" width="5" height="48" />
          <ellipse cx="1282" cy="394" rx="38" ry="10" />
        </g>
      </svg>
      <div className="njh-hero-overlay" />
      <div className="container position-relative text-white py-5">
        <div className="py-md-5 col-lg-7">
          <p className="njh-eyebrow">CONNECTING NAMIBIA TO OPPORTUNITY</p>
          <h1 className="njh-hero-title">
            Namibia Job Hub
            <span>Every recruitment platform. One destination.</span>
          </h1>
          <p className="lead mt-3 mb-4">
            Discover the right platforms for your next career move.
            <br />
            Job boards, agencies and career portals — all in one place.
          </p>
          <button className="btn btn-njh btn-lg" onClick={onExplore}>
            Explore
          </button>
          <p className="small mt-4 mb-0 opacity-75">
            Built for job seekers in Namibia · Free to explore
          </p>
        </div>
        <div className="njh-hero-caption">Spitzkoppe, Namibia</div>
      </div>
    </section>
  );
}
