// Shows an API error, including field-level validation messages.
export default function ErrorAlert({ error }) {
  if (!error) return null;
  const details = Array.isArray(error.details) ? error.details : [];
  return (
    <div className="alert alert-danger" role="alert">
      <div>{error.message || String(error)}</div>
      {details.length > 0 && (
        <ul className="mb-0 mt-1 small">
          {details.map((d, i) => (
            <li key={i}>
              {d.field ? <strong>{d.field}: </strong> : null}
              {d.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
