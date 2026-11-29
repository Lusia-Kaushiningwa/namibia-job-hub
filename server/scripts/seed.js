// Inserts the starter categories and the 9 launch platforms.
// Safe to run more than once. Usage: npm run db:seed
import { config } from "../src/config.js";
import { pool, withTransaction } from "../src/db.js";
import { urlKey, slugify } from "../src/lib/urlUtils.js";

if (!config.databaseUrl) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env and fill it in first.");
  process.exit(1);
}

const categories = [
  { name: "Banking & finance" },
  { name: "Development & NGO" },
  { name: "Mining & engineering" },
  { name: "Professional services" },
  { name: "Public sector" },
  { name: "Multiple industries", is_general: true },
];

const websites = [
  {
    name: "JobPortunities", url: "https://jobportunities.net/", type: "job_board",
    description: "Discover vacancies, internships and career opportunities from employers across Namibia.",
    category: "Multiple industries", org: "JobPortunities", sector: "private",
    registration_required: false, cv_upload_supported: false,
  },
  {
    name: "Jobs Namibia", url: "https://jobsinnamibia.info/", type: "job_board",
    description: "Explore a broad range of job opportunities from Namibian companies and organisations.",
    category: "Multiple industries", org: "Jobs Namibia", sector: "private",
  },
  {
    name: "Working.co.na", url: "https://working.co.na/", type: "job_board",
    description: "A local recruitment platform bringing Namibian talent and employers together.",
    category: "Multiple industries", org: "Working.co.na", sector: "private",
    registration_required: true, cv_upload_supported: true,
  },
  {
    name: "Namibia@Work", url: "https://nieis.namibiaatwork.gov.na/", type: "government",
    description: "Namibia's national employment information system, connecting job seekers and employers.",
    category: "Public sector", org: "Government of the Republic of Namibia", sector: "public",
    registration_required: true, cv_upload_supported: true,
  },
  {
    name: "Elite Employment", url: "https://eliteemployment.com.na/", type: "agency",
    description: "Recruitment and talent placement services for professionals and businesses in Namibia.",
    category: "Professional services", org: "Elite Employment", sector: "private",
    registration_required: true, cv_upload_supported: true,
  },
  {
    name: "Mekondjo Trading", url: "https://www.mekondjo.com/", type: "agency",
    description: "Recruitment, human resources and employment services supporting the Namibian workforce.",
    category: "Multiple industries", org: "Mekondjo Trading", sector: "private",
  },
  {
    name: "FNB Namibia", url: "https://www.fnbnamibia.com.na/", type: "company_careers",
    description: "Career opportunities in banking, financial services and technology at FNB Namibia.",
    category: "Banking & finance", org: "FNB Namibia", sector: "private",
  },
  {
    name: "Namdeb", url: "https://www.namdeb.com/", type: "company_careers",
    description: "Explore career opportunities in Namibia's diamond mining sector.",
    category: "Mining & engineering", org: "Namdeb Diamond Corporation", sector: "private",
  },
  {
    name: "UN Careers", url: "https://careers.un.org/", type: "international",
    description: "International development and humanitarian careers, including opportunities based in Namibia.",
    category: "Development & NGO", org: "United Nations", sector: "public", coverage: "international",
    geographic_coverage: "Worldwide, including Namibia", registration_required: true, cv_upload_supported: true,
  },
];

try {
  await withTransaction(async (c) => {
    const catIds = {};
    for (const cat of categories) {
      const r = await c.query(
        `INSERT INTO categories (name, slug, is_general) VALUES ($1, $2, $3)
         ON CONFLICT (name) DO UPDATE SET is_general = EXCLUDED.is_general
         RETURNING id`,
        [cat.name, slugify(cat.name), !!cat.is_general]
      );
      catIds[cat.name] = r.rows[0].id;
    }

    for (const w of websites) {
      const org = await c.query(
        `INSERT INTO organizations (name) VALUES ($1)
         ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [w.org]
      );
      const ins = await c.query(
        `INSERT INTO websites
           (organization_id, name, url, url_key, description, platform_type, sector, coverage,
            geographic_coverage, registration_required, cv_upload_supported)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (url_key) DO NOTHING
         RETURNING id`,
        [
          org.rows[0].id, w.name, w.url, urlKey(w.url), w.description, w.type, w.sector,
          w.coverage || "local", w.geographic_coverage || "Namibia",
          !!w.registration_required, !!w.cv_upload_supported,
        ]
      );
      if (ins.rows[0]) {
        await c.query(
          "INSERT INTO website_categories (website_id, category_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
          [ins.rows[0].id, catIds[w.category]]
        );
        await c.query(
          "INSERT INTO vacancy_sources (website_id, method) VALUES ($1, 'manual') ON CONFLICT DO NOTHING",
          [ins.rows[0].id]
        );
      }
    }
  });
  console.log("Seed complete: categories and starter platforms are in the database.");
} catch (err) {
  console.error("Seed failed:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
