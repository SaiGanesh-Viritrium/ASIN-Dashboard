import { ChevronDown } from '../icons';

/**
 * A labelled dropdown (select) filter component.
 *
 * @param {Object} props
 * @param {string} props.label - Label text displayed above the select.
 * @param {string} props.value - Currently selected value.
 * @param {Function} props.onChange - Callback with the new value string.
 * @param {Array<{value: string, label: string}>} props.options - Available options.
 */
export default function Slicer({ label, value, onChange, options }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 10, fontWeight: 600, color: '#5F6D83', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        {label}
      </label>
      <div style={{ position: 'relative' }}>
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          style={{
            appearance: 'none',
            background: '#141929',
            border: '1px solid #1E2536',
            borderRadius: 8,
            padding: '7px 32px 7px 12px',
            color: '#C5D0E0',
            fontSize: 12.5,
            fontFamily: "'JetBrains Mono', monospace",
            cursor: 'pointer',
            outline: 'none',
            minWidth: 140,
          }}
        >
          {options.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <div style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#5F6D83' }}>
          <ChevronDown />
        </div>
      </div>
    </div>
  );
}
