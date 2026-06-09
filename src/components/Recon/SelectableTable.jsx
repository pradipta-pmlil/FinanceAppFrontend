import React from "react";

export default function SelectableTable({
  columns,
  rows,
  rowKey,
  selectedRows = [],
  onSelect,
  renderRow,
}) {
  function handleRowClick(row) {
    // Check if the row is already in our selection array
    const isAlreadySelected = selectedRows.some(
      (r) => r[rowKey] === row[rowKey]
    );

    if (isAlreadySelected) {
      // Remove it (Deselect)
      const updatedSelection = selectedRows.filter(
        (r) => r[rowKey] !== row[rowKey]
      );
      onSelect(updatedSelection);
    } else {
      // Add it (Multi-select)
      onSelect([...selectedRows, row]);
    }
  }

  return (
    <table className="w-full border text-sm">
      <thead>
        <tr className="bg-gray-100">
          {columns.map((c) => (
            <th key={c} className="p-2 border">
              {c}
            </th>
          ))}
        </tr>
      </thead>

      <tbody>
        {rows.map((row) => {
      
          const isSelected = selectedRows.some(
            (r) => r[rowKey] === row[rowKey]
          );

          return (
            <tr
              key={row[rowKey]}
              onClick={() => handleRowClick(row)}
              className={`cursor-pointer transition-colors ${
                isSelected ? "bg-indigo-200 hover:bg-indigo-300" : "hover:bg-gray-50"
              }`}
            >
              {renderRow(row)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}