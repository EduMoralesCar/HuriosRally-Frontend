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
      <label htmlFor={id} className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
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
          className="w-full h-11 bg-[#0a121d] border border-[#2a384a] rounded-lg outline-none px-3.5 pr-10 text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] focus:border-[#0a7cff] focus:ring-2 focus:ring-[#14283f] transition-colors duration-150"
        />
        {rightIcon && (
          <div className="absolute right-3 text-[#a9b8ca] flex items-center">
            {rightIcon}
          </div>
        )}
      </div>
    </div>
  );
}
