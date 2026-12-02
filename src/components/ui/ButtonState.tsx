import clsx from "clsx";

type ButtonProps = {
  initialText: string;
  successText: string;
  loadingText?: string;
  disabled: boolean;
  clicked: boolean;
  onClick?: () => void;
};

export function ButtonState({
  initialText,
  successText,
  loadingText,
  disabled,
  clicked,
  onClick,
}: ButtonProps) {
  const text = clicked ? (loadingText ?? successText) : initialText;

  return (
    <button
      type="submit"
      disabled={disabled || clicked}
      onClick={onClick}
      className={clsx(
        "w-full h-11 rounded-lg px-4 text-sm font-medium text-white bg-[#27557a] transition-colors duration-150 active:scale-[0.98]",
        disabled || clicked
          ? "opacity-50 cursor-not-allowed"
          : "cursor-pointer hover:bg-[#1e4361]",
      )}
    >
      {text}
    </button>
  );
}
