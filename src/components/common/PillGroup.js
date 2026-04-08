/**
 * A group of pill-style toggle buttons.
 *
 * @param {Object} props
 * @param {string} props.activeValue - The currently active value.
 * @param {Function} props.onChange - Callback with the selected value.
 * @param {Array<[string, string]>} props.options - Array of [value, label] pairs.
 */
export default function PillGroup({ activeValue, onChange, options }) {
  return (
    <div className="pill-group">
      {options.map(([v, l]) => (
        <button
          key={v}
          className={`pill ${activeValue === v ? 'active' : ''}`}
          onClick={() => onChange(v)}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
