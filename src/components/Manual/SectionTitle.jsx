export default function SectionTitle({ title, subtitle }) {
  return (
    <div className="text-center mb-8">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm text-gray-500 mt-2 max-w-2xl mx-auto">
          {subtitle}
        </p>
      )}
      <div className="mt-4 flex justify-center">
        <span className="h-1 w-16 rounded-full bg-indigo-600"></span>
      </div>
    </div>
  );
}
