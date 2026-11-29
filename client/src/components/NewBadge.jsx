// The personal "N NEW" indicator. Only shown for logged-in users
// (the API only sends `new_vacancies` when a valid token is sent).
export default function NewBadge({ count }) {
  if (count === undefined || count === null) return null;
  if (count > 0) {
    return (
      <span className="njh-new" title={`${count} new vacancies since your last visit`}>
        <span className="njh-new-dot" />
        {count} NEW
      </span>
    );
  }
  return <span className="njh-new njh-new-zero" title="Nothing new since your last visit">0 NEW</span>;
}
