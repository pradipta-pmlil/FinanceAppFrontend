export default function Buttonhome({
  label,
  onClick,
  variant = "primary",
  className = "",
}) {
  const baseClasses =
    "px-6 py-3 font-semibold rounded-full shadow-lg transition-all duration-300 transform inline-flex items-center justify-center gap-2";

  const variants = {
    primary:
      "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white hover:scale-105 hover:shadow-2xl hover:animate-pulse",
    secondary:
      "bg-white text-indigo-600 border border-indigo-600 hover:bg-indigo-600 hover:text-white hover:scale-105 hover:shadow-lg",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${baseClasses} ${variants[variant]} ${className}`}
    >
      {label}
      {variant === "primary" && (
        <span className="w-2 h-2 bg-white rounded-full animate-bounce" />
      )}
    </button>
  );
}
