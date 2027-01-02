interface Props {
  label: string
  value: string
  change: (key: string) => void
  items: [string, string, number][]
}

export function StatusStrip({ label, value, change, items }: Props) {
  return (
    <div className="status-strip" role="group" aria-label={label}>
      {items.map(([key, name, count]) => (
        <button type="button" key={key} aria-pressed={key === value} onClick={() => change(key)}>
          {name}
          <strong>{count}</strong>
        </button>
      ))}
    </div>
  )
}
