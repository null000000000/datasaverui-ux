import React from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  accent?: 'cyan' | 'emerald' | 'violet';
  disabled?: boolean;
  label?: string;
  id?: string;
}

const ACCENT_TRACK: Record<NonNullable<ToggleSwitchProps['accent']>, string> = {
  cyan: 'bg-[#38BDF8] border-[#38BDF8]',
  emerald: 'bg-[#34D399] border-[#34D399]',
  violet: 'bg-[#A78BFA] border-[#A78BFA]',
};

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  accent = 'cyan',
  disabled = false,
  label,
  id,
}) => {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[20px] w-[36px] shrink-0 items-center rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D111A] ${
        disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'
      } ${checked ? ACCENT_TRACK[accent] : 'bg-[#111722] border-[#1E293B] hover:border-[#334155]'}`}
    >
      <span
        className={`pointer-events-none block h-[14px] w-[14px] rounded-full transition-transform duration-150 ease-out ${
          checked
            ? 'translate-x-[18px] bg-[#07090E]'
            : 'translate-x-[2px] bg-[#94A3B8]'
        }`}
      />
    </button>
  );
};
