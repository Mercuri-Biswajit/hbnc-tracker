import * as XLSX from 'xlsx';

/**
 * Export records to an Excel file (.xlsx)
 * @param {Array} records - The records to export
 * @param {Object} area - Area information for the header
 */
export function exportToExcel(records, area) {
  const areaLine = `District: ${area.district || "-"} | Block: ${area.block || "-"} | GP: ${area.gp || "-"} | Village: ${area.village || "-"} | Sub-Center: ${area.subcenter || "-"}`;
  
  // Prepare data for Excel
  const data = records.map(r => ({
    "SL No.": String(r.slno).padStart(3, "0"),
    "Child Name": r.childName || "",
    "Parent/Guardian": r.parentName || "",
    "Gender": r.gender || "",
    "DOB": r.dob || "",
    "Day 1": r.scheduleDates?.day1 || "",
    "Day 3": r.scheduleDates?.day3 || "",
    "Day 7": r.scheduleDates?.day7 || "",
    "Day 14": r.scheduleDates?.day14 || "",
    "Day 21": r.scheduleDates?.day21 || "",
    "Day 28": r.scheduleDates?.day28 || "",
    "Day 42": r.scheduleDates?.day42 || "",
  }));

  // Create worksheet
  const ws = XLSX.utils.json_to_sheet(data);
  
  // Add header info (optional, but nice)
  // We can insert rows at the top if we want, but json_to_sheet is simpler for pure data
  
  // Create workbook and append worksheet
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "HBNC Records");

  // Generate file and trigger download
  XLSX.writeFile(wb, "HBNC_Records.xlsx");
}

/**
 * Parse an Excel file and return records
 * @param {File} file - The file object from input change event
 * @returns {Promise<Array>} - Promise resolving to array of records
 */
export function importFromExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        
        // Map back to internal format
        const records = jsonData.map(row => {
          return {
            childName: row["Child Name"] || "",
            parentName: row["Parent/Guardian"] || row["Parent Name"] || "", // Support both for flexibility
            gender: row["Gender"] || "",
            dob: row["DOB"] || "",
            scheduleDates: {
              day1:  row["Day 1"]  || "",
              day3:  row["Day 3"]  || "",
              day7:  row["Day 7"]  || "",
              day14: row["Day 14"] || "",
              day21: row["Day 21"] || "",
              day28: row["Day 28"] || "",
              day42: row["Day 42"] || "",
            }
          };
        });
        
        resolve(records);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
}
