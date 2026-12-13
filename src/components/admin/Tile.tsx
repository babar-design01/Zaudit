/** One number with its name, in the row at the top of a page. */
export function Tile({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className="admin-card admin-tile">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}
