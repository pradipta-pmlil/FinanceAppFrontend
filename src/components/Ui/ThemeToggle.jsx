import { Sun, Moon } from "lucide-react";

export default function ThemeToggle({ dark, setDark }) {
  return (
    <button
      onClick={() => setDark(!dark)}
      className="absolute top-6 right-6 p-2 rounded-full bg-white/10 hover:bg-white/20 dark:bg-black/30"
    >
      {dark ? (
        <Sun className="text-white" size={18} />
      ) : (
        <Moon className="text-gray-800" size={18} />
      )}
    </button>
  );
}
