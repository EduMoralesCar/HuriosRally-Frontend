import React from "react";

type InputProps = {
  label: string;
  type: string;
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  value?: string;
  inputMode?: "text" | "numeric" | "decimal" | "tel" | "search" | "email" | "url";
  pattern?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyPress?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  rightIcon?: React.ReactNode;
};

export function Input({
  label,
  type,
  placeholder,
  minLength,
  maxLength,
  value,
  inputMode,
  pattern,
  onChange,
  onKeyPress,
  rightIcon,
}: InputProps) {
  const id = label.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type={type}
          value={value}
          placeholder={placeholder}
          minLength={minLength}
          maxLength={maxLength}
          inputMode={inputMode}
          pattern={pattern}
          onChange={onChange}
          onKeyPress={onKeyPress}
          required
          className="w-full h-10 bg-white border border-slate-300 rounded-lg outline-none px-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E4068] focus:ring-2 focus:ring-[#1E4068]/15 transition-colors duration-150"
        />
        {rightIcon && (
          <div className="absolute right-3 text-slate-500 flex items-center">
            {rightIcon}
          </div>
        )}
      </div>
    </div>
  );
}
