export default function SummaryFilters({
  bank,
  setBank,
  start,
  setStart,
  end,
  setEnd,
  onApply,
  }) {
  return (
    <div className="bg-white shadow-md rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-800 text-center mb-6">Summary</h3>

      <div className="grid md:grid-cols-3 gap-6">
        <div>
          <label className="block text-sm text-gray-600 mb-1">Bank Code</label>
          <select
            value={bank}
            onChange={(e) => setBank(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          >
            <option>Prabhu Bank (PRVU)</option>
            <option>NMB Bank</option>
          </select>
        </div>

       
        <div>
          <label className="block text-sm text-gray-600 mb-1">Start Date</label>
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          />
        </div>


        <div>
          <label className="block text-sm text-gray-600 mb-1">End Date</label>
          <input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          />
        </div>
      </div>
      <div className="mt-6 text-right">
        <button
          onClick={onApply}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-md font-medium transition"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
