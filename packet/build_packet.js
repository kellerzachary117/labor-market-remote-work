const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, AlignmentType,
  LevelFormat,
} = require("docx");

const PAGE_W = 12240, PAGE_H = 15840; // US Letter, DXA
const MARGIN = 720; // 0.5in

const NAVY = "1F3864";
const GRAY = "595959";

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

function metroCell(text, opts = {}) {
  return new TableCell({
    width: { size: 2700, type: WidthType.DXA },
    margins: { top: 40, bottom: 40, left: 100, right: 100 },
    shading: opts.header ? { type: ShadingType.CLEAR, fill: NAVY } : undefined,
    children: [new Paragraph({
      spacing: { after: 0 },
      children: [new TextRun({
        text,
        size: opts.header ? 18 : 16,
        bold: !!opts.header,
        color: opts.header ? "FFFFFF" : "000000",
      })],
    })],
  });
}

const tiers = {
  "Tech": [
    ["Austin", "+12.7 pts"], ["Seattle", "+12.0 pts"], ["San Francisco", "+11.7 pts"],
  ],
  "Finance/Professional": [
    ["Boston", "+10.6 pts"], ["Chicago", "+9.2 pts"], ["New York", "+8.1 pts"],
  ],
  "Sun Belt Growth": [
    ["Atlanta", "+10.0 pts"], ["Phoenix", "+9.9 pts"], ["Dallas", "+9.0 pts"],
  ],
  "Diversified/Legacy": [
    ["Denver", "+13.5 pts"], ["Pittsburgh", "+9.9 pts"], ["Cleveland", "+8.7 pts"],
  ],
};

const headerRow = new TableRow({
  tableHeader: true,
  children: Object.keys(tiers).map((t) => metroCell(t, { header: true })),
});

const bodyRows = [];
for (let i = 0; i < 3; i++) {
  bodyRows.push(new TableRow({
    children: Object.keys(tiers).map((t) => {
      const [name, chg] = tiers[t][i];
      return metroCell(`${name}: ${chg}`);
    }),
  }));
}

const metroTable = new Table({
  width: { size: 10800, type: WidthType.DXA },
  columnWidths: [2700, 2700, 2700, 2700],
  rows: [headerRow, ...bodyRows],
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
      body("12 metro areas, stratified across four economic profiles so the sample spans real variation in both industry mix and how much remote work actually shifted. Figures show the percentage-point change in work-from-home share, 2019 to 2024."),
      metroTable,

      new Paragraph({ children: [new TextRun({ text: "", break: 1 })], spacing: { after: 40 } }),
      h1("Key Findings"),
      boldBullet("Every metro shifted, none by the same amount. ", "All 12 metros saw a large increase in work-from-home share (+8.1 to +13.5 percentage points), but the size of the shift varied by 5 points across the sample, real variation to work with rather than a uniform national trend."),
      boldBullet("On its own, a bigger shift looks like a mixed bag. ", "A larger work-from-home increase correlates with both higher real earnings growth (p = 0.001) and a bigger increase in unemployment (p = 0.017). Taken alone, that is not a clean story either way."),
      boldBullet("The real driver is where a metro started, not how far it moved. ", "Once each metro's 2019 baseline work-from-home level is added to the model, the 2019 to 2024 change itself stops being a significant predictor of earnings growth (p = 0.664), while the 2019 baseline becomes the significant one (p = 0.023, R² rises from 0.42 to 0.66). Metros that already had an elevated, tech and high-skill-leaning remote-work baseline before the pandemic (Austin, Denver, Seattle, San Francisco) saw the strongest real earnings growth, regardless of how much further they shifted."),
      boldBullet("This is a correlation, stated as one. ", "Twelve metros is a real but small cross-sectional sample. The finding is a genuine pattern in the data, not a causal claim that shifting to remote work itself raises earnings."),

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
