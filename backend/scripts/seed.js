// Adds demonstration data: categories, a few approved platforms and sample vacancies.
// Safe to run more than once (existing entries are skipped).
// Usage: npm run db:seed
import "dotenv/config";
import { pool, query } from "../src/db.js";

const CATEGORIES = ["Job websites", "Government", "Private sector", "Recruitment agencies", "Industry-specific", "International"];

// DEMO DATA: check every URL and description before launching publicly.
const PLATFORMS = [
  { hub: "tenders", name: "e-Government Procurement Portal", url: "https://egp1.gov.na", cat: "Government", coverage: "Nationwide",
    tags: ["Tenders"], desc: "Government of Namibia portal for public tenders and bid documents." },
  { hub: "tenders", name: "Namibia Qualifications Authority", url: "https://namqa.org/procurement/", cat: "Public enterprises", coverage: "Nationwide",
    tags: ["Tenders"], desc: "The authority’s page of open and current bids." },
  { hub: "tenders", name: "Electoral Commission of Namibia", url: "https://www.ecn.na/procurement/", cat: "Public enterprises", coverage: "Nationwide",
    tags: ["Tenders"], desc: "Procurement page of the Electoral Commission." },
  { hub: "tenders", name: "UN Global Marketplace", url: "https://www.ungm.org/Public/Notice", cat: "International", coverage: "Worldwide",
    tags: ["Tenders"], desc: "United Nations tender notices, including notices for Namibia." },
  { hub: "tenders", name: "EU Delegation to Namibia", url: "https://eeas.europa.eu/delegations/namibia_en", cat: "International", coverage: "Namibia",
    tags: ["Tenders"], desc: "European Union delegation site, which publishes its own calls for tenders." },
  { hub: "tenders", name: "GlobalTenders", url: "https://www.globaltenders.com", cat: "Aggregators", coverage: "Worldwide",
    tags: ["Tenders"], desc: "Collects tender notices, including Namibian ones. Full access may require payment." },
  { hub: "tenders", name: "DevelopmentAid", url: "https://www.developmentaid.org", cat: "Aggregators", coverage: "Worldwide",
    tags: ["Tenders"], desc: "Collects development-sector tenders. Full access may require payment." },
  { name: "Namijob", url: "https://www.namijob.com", cat: "Job websites", coverage: "Nationwide",
    tags: ["Job board", "CV search", "All industries"], desc: "Namibian job board listing vacancies across industries, with CV search for employers and job seekers." },
  { name: "Pnet Namibia", url: "https://www.pnet.co.za/results/in-namibia", cat: "International", coverage: "Namibia & Southern Africa",
    tags: ["Job board", "Job alerts", "Southern Africa"], desc: "South African job platform with a section for Namibian vacancies, searchable by location and sector." },
  { name: "The Namibian: Vacancies & Tenders", url: "https://www.namibian.com.na/vacancies-and-tenders/", cat: "Private sector", coverage: "Nationwide",
    tags: ["Newspaper", "Vacancies", "Tenders"], desc: "Vacancies and tenders section of The Namibian newspaper website, covering employers across Namibia." },
  { name: "NAMCOR E-Recruitment", url: "https://www.namcor.com.na", cat: "Government", coverage: "Windhoek & Coast",
    tags: ["Energy", "Oil & Gas", "Engineering"], desc: "National Petroleum Corporation of Namibia career portal for energy, geoscience, engineering, and commercial roles.",
    vacancies: [] },
  { name: "Ministry of Industries, Mines & Energy", url: "https://www.mme.gov.na", cat: "Government", coverage: "Windhoek",
    tags: ["Government", "Mining", "Energy"], desc: "Official ministerial vacancy listings and public enterprise board opportunities in mining, energy, and industry." },
  { name: "Bank Windhoek Careers", url: "https://www.bankwindhoek.com.na", cat: "Private sector", coverage: "Nationwide",
    tags: ["Banking", "Finance", "Customer Service"], desc: "Direct career portal for Namibia’s flagship commercial bank with branch, specialist, and head office roles countrywide.",
    vacancies: ["Sample vacancy: Branch Consultant"] },
  { name: "LinkedIn Jobs", url: "https://www.linkedin.com/jobs/", cat: "International", coverage: "Worldwide",
    tags: ["Professional", "Networking", "Corporate"], desc: "Global professional network with job listings for corporate, managerial and specialist roles in Namibia." },
  { name: "Indeed (Namibia search)", url: "https://za.indeed.com/q-namibia-jobs.html", cat: "International", coverage: "Namibia & Southern Africa",
    tags: ["Job board", "Remote", "Company reviews"], desc: "International job search engine with a wide range of Namibia-based and remote vacancies.",
    vacancies: ["Sample vacancy: Customer Support Agent (remote)"] },
];

try {
  await query("INSERT INTO categories (name) SELECT unnest($1::text[]) ON CONFLICT (hub, name) DO NOTHING", [CATEGORIES]);
  let added = 0;
  for (const p of PLATFORMS) {
    const cat = await query("SELECT id FROM categories WHERE name = $1 AND hub = $2", [p.cat, p.hub || "jobs"]);
    const { rows } = await query(
      `INSERT INTO platforms (category_id, name, url, description, coverage, tags, status, approved_at)
       VALUES ($1,$2,$3,$4,$5,$6,'approved', now())
       ON CONFLICT (lower(url)) DO NOTHING RETURNING id`,
      [cat.rows[0].id, p.name, p.url, p.desc, p.coverage, p.tags]
    );
    if (!rows[0]) continue;
    added++;
    for (const title of p.vacancies || []) {
      await query("INSERT INTO vacancies (platform_id, title) VALUES ($1,$2)", [rows[0].id, title]);
    }
  }
  console.log(`Categories ready. ${added} demo platform(s) added.`);
} catch (err) {
  console.error(err.code === "42P01" ? "Tables are missing. Run: npm run db:init" : err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
