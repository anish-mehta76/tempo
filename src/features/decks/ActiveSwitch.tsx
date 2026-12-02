/** Accessible on/off switch for "use this deck in sessions". Styled in decks.css. */
export function ActiveSwitch({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="decks__switch"
      onClick={onChange}
    />
  );
}
