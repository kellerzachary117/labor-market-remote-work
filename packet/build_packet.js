const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, AlignmentType,
  LevelFormat, ImageRun,
} = require("docx");

const PAGE_W = 12240, PAGE_H = 15840; // US Letter, DXA
const MARGIN = 720; // 0.5in

const NAVY = "1F3864";
const GRAY = "595959";

// --- load real data straight from the analysis output, no hand-transcription ---
const csvPath = path.join(__dirname, "..", "data", "processed", "labor_market_remote_work.csv");
const csvText = fs.readFileSync(csvPath, "utf8").trim().split("\n");
const headers = csvText[0].split(",");
const rows = csvText.slice(1).map((line) => {
  const vals = line.split(",");
  const rec = {};
  headers.forEach((h, i) => (rec[h] = vals[i]));
  return rec;
});

const TIER_ORDER = ["Tech", "Finance/Professional", "Sun Belt Growth", "Diversified/Legacy"];
rows.sort((a, b) => {
  const t = TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier);
  if (t !== 0) return t;
  return parseFloat(b.wfh_share_change) - parseFloat(a.wfh_share_change);
});

const h1 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 200, after: 120 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: NAVY, space: 4 } },
  children: [new TextRun({ text, bold: true, color: NAVY, size: 26 })],
});

const h2 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 160, after: 80 },
  children: [new TextRun({ text, bold: true, color: NAVY, size: 21 })],
});

const body = (text, opts = {}) => new Paragraph({
  spacing: { after: 100, line: 264 },
  children: [new TextRun({ text, size: 20, ...opts })],
});

const bullet = (text) => new Paragraph({
  numbering: { reference: "bullets", level: 0 },
  spacing: { after: 60, line: 252 },
  children: [new TextRun({ text, size: 20 })],
});

const numbered = (text) => new Paragraph({
  numbering: { reference: "steps", level: 0 },
  spacing: { after: 70, line: 252 },
  children: [new TextRun({ text, size: 20 })],
});

const boldBullet = (lead, rest) => new Paragraph({
  numbering: { reference: "bullets", level: 0 },
  spacing: { after: 80, line: 252 },
  children: [
    new TextRun({ text: lead, bold: true, size: 20 }),
    new TextRun({ text: rest, size: 20 }),
  ],
});

function cell(text, opts = {}) {
  return new TableCell({
    width: { size: opts.width || 1800, type: WidthType.DXA },
    margins: { top: 40, bottom: 40, left: 100, right: 100 },
    shading: opts.header ? { type: ShadingType.CLEAR, fill: NAVY } : (opts.shade ? { type: ShadingType.CLEAR, fill: "F2F2F2" } : undefined),
    children: [new Paragraph({
      spacing: { after: 0 },
      alignment: opts.align || AlignmentType.LEFT,
      children: [new TextRun({
        text,
        size: opts.header ? 17 : 16,
        bold: !!opts.header,
        color: opts.header ? "FFFFFF" : "000000",
      })],
    })],
  });
}

// Metro | Tier | WFH 2019 | WFH 2024 | Unemp 2019 | Unemp 2024
const COL_WIDTHS = [1900, 2400, 1600, 1600, 1650, 1650];
const headerRow = new TableRow({
  tableHeader: true,
  children: [
    cell("Metro", { header: true, width: COL_WIDTHS[0] }),
    cell("Tier", { header: true, width: COL_WIDTHS[1] }),
    cell("WFH 2019", { header: true, width: COL_WIDTHS[2], align: AlignmentType.CENTER }),
    cell("WFH 2024", { header: true, width: COL_WIDTHS[3], align: AlignmentType.CENTER }),
    cell("Unemp. 2019", { header: true, width: COL_WIDTHS[4], align: AlignmentType.CENTER }),
    cell("Unemp. 2024", { header: true, width: COL_WIDTHS[5], align: AlignmentType.CENTER }),
  ],
});

const dataRows = rows.map((r, i) => new TableRow({
  children: [
    cell(r.metro, { width: COL_WIDTHS[0], shade: i % 2 === 1 }),
    cell(r.tier, { width: COL_WIDTHS[1], shade: i % 2 === 1 }),
    cell(`${parseFloat(r.wfh_share_2019).toFixed(1)}%`, { width: COL_WIDTHS[2], align: AlignmentType.CENTER, shade: i % 2 === 1 }),
    cell(`${parseFloat(r.wfh_share_2024).toFixed(1)}%`, { width: COL_WIDTHS[3], align: AlignmentType.CENTER, shade: i % 2 === 1 }),
    cell(`${parseFloat(r.unemployment_2019).toFixed(1)}%`, { width: COL_WIDTHS[4], align: AlignmentType.CENTER, shade: i % 2 === 1 }),
    cell(`${parseFloat(r.unemployment_2024).toFixed(1)}%`, { width: COL_WIDTHS[5], align: AlignmentType.CENTER, shade: i % 2 === 1 }),
  ],
}));

const metroTable = new Table({
  width: { size: 10800, type: WidthType.DXA },
  columnWidths: COL_WIDTHS,
  rows: [headerRow, ...dataRows],
});

// --- chart image ---
const chartPath = path.join(__dirname, "..", "results", "wfh_vs_earnings.png");
const chartBuffer = fs.readFileSync(chartPath);
// source PNG is 1350x900 (9x6in at 150dpi); display at 6.75in wide, proportional height
const chartImage = new ImageRun({
  type: "png",
  data: chartBuffer,
  transformation: { width: 594, height: 396 },
});

const doc = new Document({
  numbering: {
    config: [
      { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 320, hanging: 220 } } } }] },
      { reference: "steps", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 260 } } } }] },
    ],
  },
  sections: [{
    properties: {
      page: {
        size: { width: PAGE_W, height: PAGE_H },
        margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
      },
    },
    children: [
      new Paragraph({
        spacing: { after: 20 },
        children: [new TextRun({ text: "LABOR MARKET IMPACT OF REMOTE WORK", bold: true, size: 34, color: NAVY })],
      }),
      new Paragraph({
        spacing: { after: 180 },
        children: [new TextRun({ text: "Zach Keller  ·  Data Analytics Project  ·  ", size: 19, color: GRAY }),
          new TextRun({ text: "github.com/kellerzachary117/labor-market-remote-work", size: 19, color: GRAY, italics: true })],
      }),

      h1("Overview"),
      body("A comparative analysis of the 2019 to 2024 shift toward remote work across 12 US metro areas, testing whether that shift correlates with real earnings growth and unemployment trends. The comparison is deliberately pre/post pandemic (2019 baseline vs. 2024 current), not a single-year snapshot, since the question is about impact, not a static picture."),

      h1("Metros Analyzed"),
      body("12 metro areas, stratified across four economic profiles so the sample spans real variation in both industry mix and how much remote work actually shifted, not 12 metros that all started and ended in the same place. Baseline (2019) and current (2024) figures shown for both work-from-home share and unemployment, not just the change between them."),
      metroTable,

      new Paragraph({ children: [new TextRun({ text: "", break: 1 })], spacing: { after: 40 } }),
      h1("Key Findings"),
      boldBullet("Every metro shifted, none by the same amount. ", "All 12 metros saw a large increase in work-from-home share (+8.1 to +13.5 percentage points), but the starting points and endpoints varied widely, from New York (4.8% to 12.9%) to Austin (10.5% to 23.2%), real variation to work with rather than a uniform national trend."),
      boldBullet("On its own, a bigger shift looks like a mixed bag. ", "A larger work-from-home increase correlates with both higher real earnings growth (p = 0.001) and a bigger increase in unemployment (p = 0.017). Taken alone, that is not a clean story either way."),
      boldBullet("The real driver is where a metro started, not how far it moved. ", "Once each metro's 2019 baseline work-from-home level is added to the model, the 2019 to 2024 change itself stops being a significant predictor of earnings growth (p = 0.664), while the 2019 baseline becomes the significant one (p = 0.023, R² rises from 0.42 to 0.66). Metros that already had an elevated, tech and high-skill-leaning remote-work baseline before the pandemic (Austin, Denver, Seattle, San Francisco) saw the strongest real earnings growth, regardless of how much further they shifted."),
      boldBullet("This is a correlation, stated as one. ", "Twelve metros is a real but small cross-sectional sample. The finding is a genuine pattern in the data, not a causal claim that shifting to remote work itself raises earnings."),

      new Paragraph({
        spacing: { before: 120, after: 60 },
        alignment: AlignmentType.CENTER,
        children: [chartImage],
      }),
      new Paragraph({
        spacing: { after: 120 },
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "Each point is one metro; color is tier. The pattern above is what Model 3 explains: it is starting position, not distance moved, that tracks with earnings growth.", size: 16, italics: true, color: GRAY })],
      }),

      h1("How It Was Built"),
      numbered("Sourced real work-from-home share and earnings data from the Census Bureau's ACS 1-Year Estimates, Table DP03, pulling both the 2019 and 2024 vintages for all 12 metros directly from data.census.gov."),
      numbered("Sourced real unemployment data from the Bureau of Labor Statistics' Local Area Unemployment Statistics program, computing 2019 and 2024 annual averages from actual monthly metro-level rates."),
      numbered("Caught and corrected a real data issue: Cleveland's metro-area boundary was redefined by the federal government in 2023, so its 2019 and 2024 records used different area codes. The first pull silently returned only 11 of 12 metros; pulled Cleveland's 2019 record under its correct historical code and merged it in rather than let it drop."),
      numbered("Converted 2019 dollar figures into real 2024 dollars using BLS CPI-U inflation data, so earnings comparisons reflect real growth rather than restating inflation."),
      numbered("Merged all sources and engineered variables (work-from-home share change, real earnings growth, unemployment change, metro tier) in Python (pandas)."),
      numbered("Ran a three-model OLS regression in Python (statsmodels, heteroskedasticity-robust standard errors), building from a bivariate baseline up to a model that separates the size of the shift from each metro's starting point."),
      numbered("Built three charts (matplotlib) and wrote up methodology, data provenance, and findings; version-controlled the full project in Git."),

      h2("Languages & Tools"),
      bullet("Python (pandas): data acquisition, cleaning, merging, variable construction"),
      bullet("Python (statsmodels): the actual regression modeling, robust standard errors"),
      bullet("Python (matplotlib): data visualization"),
      bullet("Git: version control for the full pipeline"),
      bullet("Data sources: US Census Bureau ACS; US Bureau of Labor Statistics LAUS and CPI-U"),

      h2("Presenting This"),
      body("Lead with the finding, not the method: the shift itself is not what predicts earnings growth, it is whether a metro already had a tech-heavy, high-skill economy before the pandemic. Keep this packet ready as a follow-up, not the opener: the regression tables answer \"can you back that up,\" they are not the headline.", { italics: true, color: GRAY }),
    ],
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(__dirname + "/Labor_Market_Remote_Work_Packet.docx", buf);
  console.log("wrote Labor_Market_Remote_Work_Packet.docx");
});
