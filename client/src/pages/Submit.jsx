import { Link, useNavigate } from "react-router-dom";
import ErrorAlert from "../components/ErrorAlert.jsx";
import WebsiteForm from "../components/WebsiteForm.jsx";
import { useApi } from "../hooks/useApi.js";
import { api } from "../lib/api.js";

export default function Submit() {
  const navigate = useNavigate();
  const cats = useApi("/categories");

  return (
    <section className="py-5">
      <div className="container" style={{ maxWidth: 820 }}>
        <p className="njh-eyebrow text-njh">HELP US GROW</p>
        <h1 className="njh-h2">Submit a platform</h1>
        <p className="text-muted mb-4">
          Know a recruitment platform we’re missing? Tell us about it. An administrator will review it, and once
          approved it appears in the public directory. You can follow its status in{" "}
          <Link to="/my-submissions" className="njh-link">My submissions</Link>.
        </p>
        <ErrorAlert error={cats.error} />
        {cats.data && (
          <WebsiteForm
            categories={cats.data.categories}
            submitLabel="Submit for review"
            onSubmit={async (payload) => {
              await api.post("/submissions", payload);
              navigate("/my-submissions", { state: { submitted: true } });
            }}
          />
        )}
      </div>
    </section>
  );
}
