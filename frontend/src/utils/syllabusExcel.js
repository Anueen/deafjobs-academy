import ExcelJS from "exceljs";

const COLUMNS = [
  { header: "Level ID", key: "levelId", width: 18 },
  { header: "Level Name", key: "levelName", width: 22 },
  { header: "Order", key: "order", width: 12 },
  { header: "Topic Name", key: "title", width: 45 },
  { header: "Active", key: "active", width: 15 },
];

function styleWorksheet(sheet) {
  sheet.columns = COLUMNS;

  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const header = sheet.getRow(1);

  header.height = 28;

  header.eachCell((cell) => {
    cell.font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4F46E5" },
    };

    cell.alignment = {
      vertical: "middle",
    };
  });

  sheet.autoFilter = "A1:E1";
}

async function downloadWorkbook(workbook, filename) {
  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function addLevelsSheet(workbook, levels) {
  const sheet = workbook.addWorksheet("Available Levels");

  sheet.columns = [
    { header: "Level ID", key: "id", width: 20 },
    { header: "Level Name", key: "name", width: 22 },
    { header: "Level Title", key: "title", width: 40 },
  ];

  sheet.getRow(1).font = { bold: true };

  levels.forEach((level) => {
    sheet.addRow({
      id: level.id,
      name: level.name,
      title: level.title,
    });
  });
}

/* DOWNLOAD IMPORT TEMPLATE */

export async function downloadSyllabusTemplate(levels = []) {
  const workbook = new ExcelJS.Workbook();

  const sheet = workbook.addWorksheet("Topics");

  styleWorksheet(sheet);

  addLevelsSheet(workbook, levels);

  const instructions = workbook.addWorksheet("Instructions");

  instructions.getColumn(1).width = 90;

  [
    "DeafJobs Academy - Syllabus Import",
    "1. Enter topics in the Topics worksheet.",
    "2. Use a Level ID from the Available Levels worksheet.",
    "3. Level Name is optional and is only for reference.",
    "4. Order must be a whole number between 1 and 100.",
    "5. Topic Name must contain 2 to 150 characters.",
    "6. Active must be TRUE or FALSE.",
    "7. Do not use duplicate topic names or active topic orders.",
    "8. Do not change the column headers.",
    "9. Save the file as .xlsx before importing.",
  ].forEach((text) => {
    instructions.addRow([text]);
  });

  instructions.getRow(1).font = {
    bold: true,
    size: 14,
  };

  await downloadWorkbook(workbook, "DeafJobs-Syllabus-Template.xlsx");
}

/* EXPORT EXISTING TOPICS */

export async function exportSyllabus({
  levels = [],
  topics = [],
  levelId = "all",
  includeInactive = true,
}) {
  const workbook = new ExcelJS.Workbook();

  const sheet = workbook.addWorksheet("Topics");

  styleWorksheet(sheet);

  const levelMap = new Map(levels.map((level) => [level.id, level]));

  const filteredTopics = topics
    .filter((topic) => {
      const matchesLevel = levelId === "all" || topic.levelId === levelId;

      const matchesStatus = includeInactive || topic.active === true;

      return matchesLevel && matchesStatus;
    })
    .sort((a, b) => {
      const levelOrderA = levelMap.get(a.levelId)?.order ?? 0;

      const levelOrderB = levelMap.get(b.levelId)?.order ?? 0;

      return levelOrderA - levelOrderB || a.order - b.order;
    });

  filteredTopics.forEach((topic) => {
    sheet.addRow({
      levelId: topic.levelId,
      levelName: levelMap.get(topic.levelId)?.name || "",
      order: topic.order,
      title: topic.title,
      active: topic.active === true,
    });
  });

  addLevelsSheet(workbook, levels);

  const date = new Date().toISOString().slice(0, 10);

  await downloadWorkbook(workbook, `DeafJobs-Syllabus-${date}.xlsx`);
}

/* READ AND VALIDATE IMPORT FILE */

export async function readSyllabusExcel(file, levels = []) {
  if (!file) {
    throw new Error("Please select an Excel file.");
  }

  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    throw new Error("Only .xlsx files are supported.");
  }

  if (file.size > 2 * 1024 * 1024) {
    throw new Error("File size must not exceed 2 MB.");
  }

  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.load(await file.arrayBuffer());

  const sheet = workbook.getWorksheet("Topics");

  if (!sheet) {
    throw new Error("Topics worksheet not found.");
  }

  if (sheet.rowCount > 501) {
    throw new Error("Maximum 500 topic rows per file.");
  }

  const expectedHeaders = COLUMNS.map((column) => column.header);

  expectedHeaders.forEach((header, index) => {
    const actual = sheet
      .getRow(1)
      .getCell(index + 1)
      .text.trim();

    if (actual !== header) {
      throw new Error(`Invalid column ${index + 1}. Expected "${header}".`);
    }
  });

  const levelIds = new Set(levels.map((level) => level.id));

  const rows = [];
  const errors = [];

  const seenTitles = new Set();
  const seenOrders = new Set();

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    const levelId = row.getCell(1).text.trim();
    const orderText = row.getCell(3).text.trim();
    const title = row.getCell(4).text.trim();
    const activeText = row.getCell(5).text.trim().toLowerCase();

    if (!levelId && !orderText && !title && !activeText && !row.getCell(2).text.trim()) {
      return;
    }

    const order = Number(orderText);
    const rowErrors = [];

    const hasFormula = [1, 2, 3, 4, 5].some((column) => {
      const value = row.getCell(column).value;

      return value && typeof value === "object" && ("formula" in value || "sharedFormula" in value);
    });

    if (hasFormula) {
      rowErrors.push("Formulas are not supported.");
    }

    if (!levelIds.has(levelId)) {
      rowErrors.push("Invalid Level ID.");
    }

    if (!Number.isInteger(order) || order < 1 || order > 100) {
      rowErrors.push("Order must be between 1 and 100.");
    }

    if (title.length < 2 || title.length > 150) {
      rowErrors.push("Topic name must contain 2–150 characters.");
    }

    if (!["true", "false"].includes(activeText)) {
      rowErrors.push("Active must be TRUE or FALSE.");
    }

    const active = activeText === "true";

    const titleKey = JSON.stringify([levelId, title.toLowerCase().replace(/\s+/g, " ")]);

    const orderKey = JSON.stringify([levelId, order]);

    if (seenTitles.has(titleKey)) {
      rowErrors.push("Duplicate topic name in file.");
    }

    if (active && seenOrders.has(orderKey)) {
      rowErrors.push("Duplicate active order in file.");
    }

    if (rowErrors.length) {
      errors.push({
        row: rowNumber,
        title,
        messages: rowErrors,
      });

      return;
    }

    seenTitles.add(titleKey);

    if (active) {
      seenOrders.add(orderKey);
    }

    rows.push({
      levelId,
      title,
      order,
      active,
    });
  });

  return {
    rows,
    errors,
    total: rows.length + errors.length,
    valid: rows.length,
    invalid: errors.length,
  };
}
