export default function ToggleSwitch({ checked, onChange, theme, ariaLabel }) {
  const accent = theme?.accent || "#4F46E5";
  const toggleOn = !!checked;
  const toggleTrackColor = toggleOn ? accent : "rgba(0,0,0,0.18)";
  const toggleKnobStyle = toggleOn
    ? { transform: "translateX(22px)" }
    : { transform: "translateX(0px)" };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={toggleOn}
      aria-label={ariaLabel || "Toggle"}
      onClick={() => onChange?.(!toggleOn)}
      className="relative w-[52px] h-[30px] rounded-full shadow-[inset_2px_2px_6px_rgba(0,0,0,0.18)] transition-colors focus:outline-none"
      style={{ backgroundColor: toggleTrackColor }}
    >
      <span
        className="absolute top-[3px] left-[3px] w-[24px] h-[24px] rounded-full bg-white shadow-[2px_2px_6px_rgba(0,0,0,0.25)] transition-transform"
        style={toggleKnobStyle}
      />
    </button>
  );
}
