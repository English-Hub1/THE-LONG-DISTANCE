import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import JSZip from 'jszip';

const ROOT = process.cwd();
const BOOK_JSON = path.join(ROOT, 'public/data/book.json');
const COVER_JPG = path.join(ROOT, 'Marketing cover.jpg');

const KDP_DIR = path.join(ROOT, 'Amazon KDP');
const EBOOK_DIR = path.join(KDP_DIR, 'eBook');
const PAPERBACK_DIR = path.join(KDP_DIR, 'paperback');
const PUBLIC_KDP_DIR = path.join(ROOT, 'public/Amazon KDP');

const FONT_REGULAR = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf';
const FONT_BOLD = '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf';
const FONT_ITALIC = '/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf';
const FONT_BOLD_ITALIC = '/usr/share/fonts/truetype/liberation/LiberationSerif-BoldItalic.ttf';
const FONT_SANS = '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf';
const FONT_SANS_BOLD = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf';

const book = JSON.parse(fs.readFileSync(BOOK_JSON, 'utf8'));

function ensureDirs() {
  for (const dir of [
    KDP_DIR,
    EBOOK_DIR,
    PAPERBACK_DIR,
    path.join(PUBLIC_KDP_DIR, 'eBook'),
    path.join(PUBLIC_KDP_DIR, 'paperback'),
  ]) {
    fs.mkdirSync(dir, {recursive: true});
  }
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseInlineItalic(text) {
  // Convert *italic* segments safely into XHTML <em>...</em>
  const escaped = escapeXml(text);
  return escaped.replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function stripMarkdownAsterisks(text) {
  return text.replace(/\*([^*]+)\*/g, '$1');
}

function splitParagraphRuns(text) {
  // Split into [{ text, italic }] for PDFKit inline italic rendering
  const runs = [];
  const regex = /\*([^*]+)\*/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      runs.push({text: text.slice(lastIndex, match.index), italic: false});
    }
    runs.push({text: match[1], italic: true});
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    runs.push({text: text.slice(lastIndex), italic: false});
  }
  return runs.length ? runs : [{text, italic: false}];
}

function sanitizeForPdf(text) {
  // Replace Unicode arrow U+2192 if Liberation Serif lacks it
  return text.replace(/\u2192/g, '->');
}

// ============================================================================
// 1. BUILD EPUB (with Marketing cover.jpg embedded inside)
// ============================================================================
async function buildEpub() {
  const zip = new JSZip();

  // First entry MUST be uncompressed mimetype
  zip.file('mimetype', 'application/epub+zip', {compression: 'STORE'});

  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
`
  );

  const css = `
body {
  font-family: Georgia, "Times New Roman", serif;
  line-height: 1.65;
  margin: 5% 6%;
  color: #1a1a1a;
}
h1, h2, h3 {
  font-family: Georgia, "Times New Roman", serif;
  font-weight: normal;
  line-height: 1.25;
}
.cover-page {
  margin: 0;
  padding: 0;
  text-align: center;
}
.cover-page img {
  max-width: 100%;
  max-height: 100vh;
  height: auto;
}
.title-page {
  text-align: center;
  margin-top: 22%;
}
.title-page h1 {
  font-size: 2.2em;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 0.4em;
}
.title-page .subtitle {
  font-style: italic;
  font-size: 1.15em;
  margin-bottom: 2.5em;
  color: #555;
}
.title-page .author {
  font-size: 1.3em;
  letter-spacing: 0.06em;
  margin-bottom: 0.4em;
}
.title-page .edition {
  font-size: 0.9em;
  color: #666;
}
.copyright-page {
  font-size: 0.88em;
  line-height: 1.55;
  margin-top: 8%;
}
.copyright-page p {
  text-indent: 0;
  margin-bottom: 0.9em;
}
.copyright-heading {
  font-weight: bold;
  letter-spacing: 0.06em;
  margin-top: 1.2em;
  margin-bottom: 0.3em;
}
.part-page {
  text-align: center;
  margin-top: 28%;
}
.part-page h1 {
  font-size: 1.75em;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.chapter-kicker {
  text-align: center;
  font-size: 0.78em;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #666;
  margin-top: 8%;
  margin-bottom: 0.4em;
}
.chapter-title {
  text-align: center;
  font-size: 1.55em;
  margin-bottom: 2em;
}
p {
  margin: 0;
  text-indent: 1.4em;
  text-align: justify;
}
p.first {
  text-indent: 0;
}
.scene-break {
  text-align: center;
  text-indent: 0;
  margin: 1.6em 0;
  letter-spacing: 0.3em;
  color: #666;
}
.toc-list {
  list-style: none;
  padding-left: 0;
  margin: 1em 0;
}
.toc-part {
  font-weight: bold;
  letter-spacing: 0.06em;
  margin-top: 1.2em;
  margin-bottom: 0.4em;
}
.toc-item {
  margin: 0.25em 0 0.25em 1.2em;
}
.toc-item a {
  text-decoration: none;
  color: #1a1a1a;
}
.back-section p {
  text-indent: 0;
  text-align: left;
  margin-bottom: 0.9em;
}
.bib-entry {
  text-indent: -1.5em !important;
  padding-left: 1.5em;
  margin-bottom: 0.6em !important;
  font-size: 0.92em;
}
`;
  zip.file('OEBPS/styles/book.css', css.trim());

  const coverBytes = fs.readFileSync(COVER_JPG);
  zip.file('OEBPS/images/cover.jpg', coverBytes);

  const wrapXhtml = (title, bodyHtml, bodyClass = '') => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en" lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${escapeXml(title)}</title>
  <link rel="stylesheet" type="text/css" href="styles/book.css"/>
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
${bodyHtml}
</body>
</html>
`;

  zip.file(
    'OEBPS/cover.xhtml',
    wrapXhtml(
      'Cover',
      `<div class="cover-page"><img src="images/cover.jpg" alt="The Long Distance by Walusimbi Leon"/></div>`,
      'cover-page'
    )
  );

  zip.file(
    'OEBPS/title.xhtml',
    wrapXhtml(
      'Title Page',
      `<div class="title-page">
  <h1>The Long Distance</h1>
  <div class="subtitle">A Novel</div>
  <div class="author">Walusimbi Leon</div>
  <div class="edition">First Edition</div>
</div>`
    )
  );

  zip.file(
    'OEBPS/copyright.xhtml',
    wrapXhtml(
      'Copyright Page',
      `<div class="copyright-page">
  <p><strong>The Long Distance</strong><br/>First Edition</p>
  <p>Copyright &copy; 2026 Walusimbi Leon</p>
  <p>This work is licensed under the Creative Commons Attribution-NoDerivatives 4.0 International License (CC BY-ND 4.0). You are free to copy and redistribute the material in any medium or format, for any purpose, including commercially, provided you give appropriate credit to the author, provide a link to the license, and do not distribute modified versions. To view a copy of this license, visit: https://creativecommons.org/licenses/by-nd/4.0/</p>
  <p>Published by Walusimbi Leon</p>
  <p class="copyright-heading">INDEPENDENT WORK &amp; NON-AFFILIATION NOTICE</p>
  <p>This is an independent work of fiction. It is not affiliated with, authorized, sponsored, or endorsed by any real-world person, organization, institution, digital platform, or any of the characters or entities that might be mentioned in the book. All characters, dialogue, and narrative events are works of fiction; any resemblance to actual persons, living or dead, or to private institutions, is purely coincidental.</p>
  <p class="copyright-heading">TRADEMARKS</p>
  <p>All names and marks mentioned are the property of their respective owners and are used for identification or fictional setting only.</p>
  <p class="copyright-heading">THIRD-PARTY MATERIAL</p>
  <p>This license applies only to the author's original text. Quotations, images, and other third-party material remain under their own copyrights and terms.</p>
  <p>Author page: amazon.com/author/walusimbileon</p>
</div>`
    )
  );

  const spineItems = [
    {id: 'cover', href: 'cover.xhtml', title: 'Cover'},
    {id: 'title', href: 'title.xhtml', title: 'Title Page'},
    {id: 'copyright', href: 'copyright.xhtml', title: 'Copyright Page'},
    {id: 'toc', href: 'toc.xhtml', title: 'Table of Contents'},
  ];

  // Build HTML TOC
  let tocHtml = `<h1 class="chapter-title">Table of Contents</h1>\n<ul class="toc-list">\n`;
  tocHtml += `<li class="toc-item"><a href="title.xhtml">Title Page</a></li>\n`;
  tocHtml += `<li class="toc-item"><a href="copyright.xhtml">Copyright Page &amp; Non-Affiliation Notice</a></li>\n`;

  for (let pIdx = 0; pIdx < book.parts.length; pIdx++) {
    const part = book.parts[pIdx];
    const partId = `part_${pIdx + 1}`;
    const partHref = `${partId}.xhtml`;
    tocHtml += `<li class="toc-part"><a href="${partHref}">${escapeXml(part.partTitle)}</a></li>\n`;
    spineItems.push({id: partId, href: partHref, title: part.partTitle});

    zip.file(
      `OEBPS/${partHref}`,
      wrapXhtml(
        part.partTitle,
        `<div class="part-page"><h1>${escapeXml(part.partTitle)}</h1></div>`
      )
    );

    for (const chNum of part.chapters) {
      const ch = book.chapters.find((c) => c.number === chNum);
      const chId = `ch_${String(chNum).padStart(2, '0')}`;
      const chHref = `${chId}.xhtml`;
      tocHtml += `<li class="toc-item"><a href="${chHref}">${escapeXml(ch.title)}</a></li>\n`;
      spineItems.push({id: chId, href: chHref, title: ch.title});

      const blocks = ch.content.split(/\n\n+/);
      let body = `<div class="chapter-kicker">${escapeXml(ch.part)}</div>\n<h1 class="chapter-title">${escapeXml(ch.title)}</h1>\n`;
      let nextIsFirst = true;
      for (const block of blocks) {
        const t = block.trim();
        if (!t || /^Chapter\s+\d+:/i.test(t)) continue;
        if (t === '---') {
          body += `<p class="scene-break">&#10022; &#10022; &#10022;</p>\n`;
          nextIsFirst = true;
        } else {
          const cls = nextIsFirst ? ' class="first"' : '';
          body += `<p${cls}>${parseInlineItalic(t)}</p>\n`;
          nextIsFirst = false;
        }
      }
      zip.file(`OEBPS/${chHref}`, wrapXhtml(ch.title, body));
    }
  }

  tocHtml += `<li class="toc-part">BACK MATTER</li>\n`;
  tocHtml += `<li class="toc-item"><a href="about.xhtml">About the Author</a></li>\n`;
  tocHtml += `<li class="toc-item"><a href="bibliography.xhtml">Consolidated Bibliography</a></li>\n`;
  tocHtml += `</ul>`;

  zip.file('OEBPS/toc.xhtml', wrapXhtml('Table of Contents', tocHtml));

  // Back matter
  zip.file(
    'OEBPS/about.xhtml',
    wrapXhtml(
      'About the Author',
      `<div class="back-section">
  <h1 class="chapter-title">About the Author</h1>
  <p>Walusimbi Leon is a software developer, self-publishing author, and the founder of SGSS. SGSS began as a self-help initiative for spiritual growth and has grown into a parent brand for Discord games, web and mobile apps, and entertainment media, including books, audiobooks, and songs.</p>
  <p>Walusimbi builds software that delivers engaging digital experiences to people around the world. He has self-published more than 10 books across multiple genres, including public domain works available for free reading and PDF download alongside his Amazon Kindle releases. He has also built and deployed more than 10 open-source web and mobile apps and games on GitHub.</p>
  <p><strong>Walusimbi Leon</strong><br/>Author &middot; Developer &middot; Founder, SGSS</p>
  <p>Amazon Author Page: amazon.com/author/walusimbileon<br/>GitHub: github.com/Walusimbi-Leon<br/>LinkedIn: linkedin.com/in/walusimbileon<br/>Join the community on Discord: discord.gg/sRdgEJmDwp</p>
</div>`
    )
  );
  spineItems.push({id: 'about', href: 'about.xhtml', title: 'About the Author'});

  const bibLines = book.backMatter.bibliography
    .split('\n')
    .slice(3)
    .join('\n')
    .trim();
  const bibParagraphs = bibLines.split(/\n\n+/).map((blk) => {
    const lines = blk.split('\n').map((l) => l.trim()).filter(Boolean);
    return lines
      .map((line) => {
        if (/^(I|II|III|IV)\.\s/.test(line)) {
          return `<p class="copyright-heading">${escapeXml(line)}</p>`;
        }
        return `<p class="bib-entry">${escapeXml(line)}</p>`;
      })
      .join('\n');
  });

  // Clean numbered entries grouped properly
  const rawBibText = book.backMatter.bibliography
    .replace(/^-+\s*\n\s*CONSOLIDATED BIBLIOGRAPHY\s*\n-+\s*\n+/m, '')
    .trim();
  const bibSections = rawBibText.split(/\n(?=(?:I|II|III|IV)\.\s)/);
  let bibHtml = `<div class="back-section">\n<h1 class="chapter-title">Consolidated Bibliography</h1>\n`;
  bibHtml += `<p>The following cultural, architectural, historical, geographic, and literary reference works informed the settings, cross-cultural themes, urban details, and character backgrounds explored throughout <em>The Long Distance</em>:</p>\n`;
  for (const sec of bibSections.slice(1)) {
    const secLines = sec.trim().split('\n');
    const heading = secLines[0].trim();
    bibHtml += `<p class="copyright-heading">${escapeXml(heading)}</p>\n`;
    const entriesText = secLines.slice(1).join('\n').replace(/\n\s+/g, ' ');
    const entries = entriesText.split(/\n(?=\d+\.\s)/).filter(Boolean);
    for (const ent of entries) {
      bibHtml += `<p class="bib-entry">${escapeXml(ent.trim())}</p>\n`;
    }
  }
  bibHtml += `</div>`;
  void bibParagraphs;

  zip.file('OEBPS/bibliography.xhtml', wrapXhtml('Consolidated Bibliography', bibHtml));
  spineItems.push({
    id: 'bibliography',
    href: 'bibliography.xhtml',
    title: 'Consolidated Bibliography',
  });

  // EPUB 3 nav.xhtml
  const navHtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en" lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Navigation</title>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Table of Contents</h1>
    <ol>
${spineItems
  .map((item) => `      <li><a href="${item.href}">${escapeXml(item.title)}</a></li>`)
  .join('\n')}
    </ol>
  </nav>
  <nav epub:type="landmarks" hidden="">
    <ol>
      <li><a epub:type="cover" href="cover.xhtml">Cover</a></li>
      <li><a epub:type="titlepage" href="title.xhtml">Title Page</a></li>
      <li><a epub:type="copyright-page" href="copyright.xhtml">Copyright</a></li>
      <li><a epub:type="toc" href="toc.xhtml">Table of Contents</a></li>
      <li><a epub:type="bodymatter" href="part_1.xhtml">Start of Novel</a></li>
    </ol>
  </nav>
</body>
</html>
`;
  zip.file('OEBPS/nav.xhtml', navHtml);

  // EPUB 2 toc.ncx for broad Kindle compatibility
  const ncx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="urn:uuid:e4c9f8b2-5a7e-4c91-b3c4-202600000001"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>The Long Distance</text></docTitle>
  <docAuthor><text>Walusimbi Leon</text></docAuthor>
  <navMap>
${spineItems
  .map(
    (item, i) => `    <navPoint id="navPoint-${i + 1}" playOrder="${i + 1}">
      <navLabel><text>${escapeXml(item.title)}</text></navLabel>
      <content src="${item.href}"/>
    </navPoint>`
  )
  .join('\n')}
  </navMap>
</ncx>
`;
  zip.file('OEBPS/toc.ncx', ncx);

  // content.opf
  const manifestItems = [
    `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `<item id="css" href="styles/book.css" media-type="text/css"/>`,
    `<item id="cover-image" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>`,
    ...spineItems.map(
      (item) =>
        `<item id="${item.id}" href="${item.href}" media-type="application/xhtml+xml"/>`
    ),
  ];

  const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="BookId" xml:lang="en">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    <dc:identifier id="BookId">urn:uuid:e4c9f8b2-5a7e-4c91-b3c4-202600000001</dc:identifier>
    <dc:title>The Long Distance</dc:title>
    <dc:creator id="creator">Walusimbi Leon</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>
    <dc:language>en</dc:language>
    <dc:rights>Copyright © 2026 Walusimbi Leon. CC BY-ND 4.0.</dc:rights>
    <dc:description>A cross-continental novel beginning inside a late-night voice chat room between an Ohio graphic design student and an heir to a Doha real estate empire.</dc:description>
    <meta name="cover" content="cover-image"/>
    <meta property="dcterms:modified">2026-12-07T08:00:00Z</meta>
  </metadata>
  <manifest>
    ${manifestItems.join('\n    ')}
  </manifest>
  <spine toc="ncx">
    ${spineItems.map((item) => `<itemref idref="${item.id}"/>`).join('\n    ')}
  </spine>
</package>
`;
  zip.file('OEBPS/content.opf', opf);

  const epubBuf = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: {level: 9},
  });

  const epubPath = path.join(EBOOK_DIR, 'The Long Distance.epub');
  fs.writeFileSync(epubPath, epubBuf);
  fs.copyFileSync(COVER_JPG, path.join(EBOOK_DIR, 'Marketing cover.jpg'));
  fs.copyFileSync(epubPath, path.join(PUBLIC_KDP_DIR, 'eBook/The Long Distance.epub'));
  fs.copyFileSync(COVER_JPG, path.join(PUBLIC_KDP_DIR, 'eBook/Marketing cover.jpg'));

  console.log(`EPUB created: ${epubPath} (${(epubBuf.length / 1024).toFixed(1)} KB)`);
}

// ============================================================================
// 2. BUILD KDP 6 x 9 IN PAPERBACK INTERIOR PDF (Two-pass for exact TOC page #s)
// ============================================================================
function renderInteriorPass(outputPath, tocPageMap = null) {
  return new Promise((resolve, reject) => {
    // 6 x 9 in = 432 x 648 pt
    const PAGE_W = 432;
    const PAGE_H = 648;
    const INSIDE_MARGIN = 54; // 0.75 in gutter (KDP requirement >= 0.625 in for 301-500p)
    const OUTSIDE_MARGIN = 45; // 0.625 in outside (KDP requirement >= 0.25 in)
    const TOP_MARGIN = 54; // 0.75 in
    const BOTTOM_MARGIN = 54; // 0.75 in
    const CONTENT_W = PAGE_W - INSIDE_MARGIN - OUTSIDE_MARGIN; // 333 pt
    const BOTTOM_LIMIT = PAGE_H - BOTTOM_MARGIN; // 594 pt

    const doc = new PDFDocument({
      size: [PAGE_W, PAGE_H],
      margins: {top: TOP_MARGIN, bottom: BOTTOM_MARGIN, left: INSIDE_MARGIN, right: OUTSIDE_MARGIN},
      autoFirstPage: false,
      bufferPages: true,
      info: {
        Title: 'The Long Distance',
        Author: 'Walusimbi Leon',
        Subject: 'Fiction / Literary Romance',
        Creator: 'Walusimbi Leon',
      },
    });

    const stream = fs.createWriteStream(outputPath);
    doc.pipe(stream);

    doc.registerFont('Serif', FONT_REGULAR);
    doc.registerFont('Serif-Bold', FONT_BOLD);
    doc.registerFont('Serif-Italic', FONT_ITALIC);
    doc.registerFont('Serif-BoldItalic', FONT_BOLD_ITALIC);
    doc.registerFont('Sans', FONT_SANS);
    doc.registerFont('Sans-Bold', FONT_SANS_BOLD);

    let pageNum = 0;
    const pageMeta = []; // { showHeader, showNumber, headerText, isOdd }
    const recordedLocations = {};

    const getMarginsForPage = (num) => {
      const isOdd = num % 2 === 1; // Odd = recto (right-hand page), Even = verso (left-hand)
      return {
        isOdd,
        left: isOdd ? INSIDE_MARGIN : OUTSIDE_MARGIN,
        right: isOdd ? OUTSIDE_MARGIN : INSIDE_MARGIN,
      };
    };

    const addBookPage = (opts = {}) => {
      const {showHeader = false, showNumber = true, headerText = ''} = opts;
      pageNum += 1;
      const m = getMarginsForPage(pageNum);
      doc.addPage({
        size: [PAGE_W, PAGE_H],
        margins: {top: TOP_MARGIN, bottom: BOTTOM_MARGIN, left: m.left, right: m.right},
      });
      pageMeta.push({
        pageNum,
        isOdd: m.isOdd,
        showHeader,
        showNumber,
        headerText,
        left: m.left,
        right: m.right,
      });
      doc.x = m.left;
      doc.y = TOP_MARGIN;
      return pageNum;
    };

    const ensureRecto = (opts = {}) => {
      if ((pageNum + 1) % 2 === 0) {
        addBookPage({showHeader: false, showNumber: false, headerText: ''});
      }
      return addBookPage(opts);
    };

    // --- Page 1: Title Page (Recto, no header/number) ---
    addBookPage({showHeader: false, showNumber: false});
    doc.font('Serif-Bold').fontSize(24).fillColor('#111111');
    doc.text('THE LONG DISTANCE', INSIDE_MARGIN, 185, {
      width: CONTENT_W,
      align: 'center',
      characterSpacing: 1.5,
    });
    doc.font('Serif-Italic').fontSize(12).fillColor('#444444');
    doc.text('A Novel', INSIDE_MARGIN, doc.y + 14, {width: CONTENT_W, align: 'center'});
    doc.moveTo(INSIDE_MARGIN + 110, doc.y + 26).lineTo(INSIDE_MARGIN + CONTENT_W - 110, doc.y + 26).lineWidth(0.6).stroke('#999999');
    doc.font('Serif').fontSize(14).fillColor('#111111');
    doc.text('Walusimbi Leon', INSIDE_MARGIN, 465, {
      width: CONTENT_W,
      align: 'center',
      characterSpacing: 0.8,
    });
    doc.font('Serif-Italic').fontSize(10.5).fillColor('#555555');
    doc.text('First Edition', INSIDE_MARGIN, doc.y + 8, {width: CONTENT_W, align: 'center'});

    // --- Page 2: Copyright Page (Verso, no header/number, NO Kampala, Uganda) ---
    addBookPage({showHeader: false, showNumber: false});
    const cpLeft = OUTSIDE_MARGIN;
    doc.font('Serif-Bold').fontSize(10).fillColor('#111111');
    doc.text('The Long Distance', cpLeft, 110, {width: CONTENT_W});
    doc.font('Serif').fontSize(9.2);
    doc.text('First Edition', cpLeft, doc.y + 2, {width: CONTENT_W});
    doc.text('Copyright © 2026 Walusimbi Leon', cpLeft, doc.y + 12, {width: CONTENT_W});
    doc.text(
      'This work is licensed under the Creative Commons Attribution-NoDerivatives 4.0 International License (CC BY-ND 4.0). You are free to copy and redistribute the material in any medium or format, for any purpose, including commercially, provided you give appropriate credit to the author, provide a link to the license, and do not distribute modified versions. To view a copy of this license, visit: https://creativecommons.org/licenses/by-nd/4.0/',
      cpLeft,
      doc.y + 12,
      {width: CONTENT_W, lineGap: 2.5}
    );
    doc.text('Published by Walusimbi Leon', cpLeft, doc.y + 12, {width: CONTENT_W});

    doc.font('Serif-Bold').fontSize(9).text('INDEPENDENT WORK & NON-AFFILIATION NOTICE', cpLeft, doc.y + 16, {width: CONTENT_W});
    doc.font('Serif').fontSize(9).text(
      'This is an independent work of fiction. It is not affiliated with, authorized, sponsored, or endorsed by any real-world person, organization, institution, digital platform, or any of the characters or entities that might be mentioned in the book. All characters, dialogue, and narrative events are works of fiction; any resemblance to actual persons, living or dead, or to private institutions, is purely coincidental.',
      cpLeft,
      doc.y + 4,
      {width: CONTENT_W, lineGap: 2.5}
    );

    doc.font('Serif-Bold').fontSize(9).text('TRADEMARKS', cpLeft, doc.y + 14, {width: CONTENT_W});
    doc.font('Serif').fontSize(9).text(
      'All names and marks mentioned are the property of their respective owners and are used for identification or fictional setting only.',
      cpLeft,
      doc.y + 4,
      {width: CONTENT_W, lineGap: 2.5}
    );

    doc.font('Serif-Bold').fontSize(9).text('THIRD-PARTY MATERIAL', cpLeft, doc.y + 14, {width: CONTENT_W});
    doc.font('Serif').fontSize(9).text(
      "This license applies only to the author's original text. Quotations, images, and other third-party material remain under their own copyrights and terms.",
      cpLeft,
      doc.y + 4,
      {width: CONTENT_W, lineGap: 2.5}
    );

    doc.font('Serif').fontSize(9).text('Author page: amazon.com/author/walusimbileon', cpLeft, doc.y + 14, {width: CONTENT_W});

    // --- Page 3+: Table of Contents (Recto) ---
    ensureRecto({showHeader: false, showNumber: true});
    const tocLeft = () => getMarginsForPage(pageNum).left;
    doc.font('Serif-Bold').fontSize(15.5).fillColor('#111111');
    doc.text('Table of Contents', tocLeft(), 74, {width: CONTENT_W, align: 'center'});
    doc.y += 12;

    const writeTocRow = (label, key, isPart = false) => {
      if (doc.y > BOTTOM_LIMIT - 16) {
        addBookPage({showHeader: false, showNumber: true});
      }
      const left = tocLeft();
      const y = doc.y;
      const pStr = tocPageMap && tocPageMap[key] ? String(tocPageMap[key]) : '';
      if (isPart) {
        doc.y += 4;
        const py = doc.y;
        doc.font('Serif-Bold').fontSize(9.2).fillColor('#222222');
        doc.text(label, left, py, {width: CONTENT_W - 32});
        if (pStr) {
          doc.text(pStr, left + CONTENT_W - 30, py, {width: 30, align: 'right'});
        }
        doc.y = py + 13.5;
      } else {
        doc.font('Serif').fontSize(9.2).fillColor('#111111');
        doc.text(label, left + 10, y, {width: CONTENT_W - 42});
        if (pStr) {
          doc.text(pStr, left + CONTENT_W - 30, y, {width: 30, align: 'right'});
        }
        doc.y = y + 12.0;
      }
    };

    for (let i = 0; i < book.parts.length; i++) {
      const part = book.parts[i];
      writeTocRow(part.partTitle, `part_${i + 1}`, true);
      for (const chNum of part.chapters) {
        const ch = book.chapters.find((c) => c.number === chNum);
        writeTocRow(ch.title, `ch_${chNum}`, false);
      }
    }
    writeTocRow('BACK MATTER', 'back_header', true);
    writeTocRow('About the Author', 'about', false);
    writeTocRow('Consolidated Bibliography', 'bibliography', false);

    // --- Book Body: Parts & Chapters ---
    const BODY_FONT_SIZE = 10.2;
    const BODY_LINE_GAP = 3.6;

    const drawFlowParagraph = (rawText, opts = {}) => {
      const {indent = 15, align = 'justify', headerTitle = ''} = opts;
      const cleanText = sanitizeForPdf(stripMarkdownAsterisks(rawText));
      const runs = splitParagraphRuns(sanitizeForPdf(rawText));

      // Check how many lines this paragraph needs or stream line-by-line via PDFKit?
      // To prevent awkward page breaks mid-paragraph across different left/right margins,
      // we measure and split cleanly at sentence/word boundaries if near bottom of page!
      const lineHeight = doc.font('Serif').fontSize(BODY_FONT_SIZE).currentLineHeight(true) + BODY_LINE_GAP;

      // Helper: wrap paragraph words into exact lines for CONTENT_W
      const words = [];
      for (const r of runs) {
        const parts = r.text.split(/(\s+)/);
        for (const p of parts) {
          if (p.length > 0) words.push({text: p, italic: r.italic});
        }
      }

      const lines = [];
      let currentLine = [];
      let currentW = 0;
      let isFirstLine = true;

      const measureWord = (w, italic) => {
        doc.font(italic ? 'Serif-Italic' : 'Serif').fontSize(BODY_FONT_SIZE);
        return doc.widthOfString(w);
      };

      for (let i = 0; i < words.length; i++) {
        const token = words[i];
        const isSpace = /^\s+$/.test(token.text);
        if (isSpace && currentLine.length === 0) continue;
        const w = measureWord(token.text, token.italic);
        const maxW = isFirstLine ? CONTENT_W - indent : CONTENT_W;
        if (currentW + w > maxW && currentLine.length > 0 && !isSpace) {
          // Trim trailing whitespace from currentLine
          while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].text)) {
            currentLine.pop();
          }
          lines.push({tokens: currentLine, isFirst: isFirstLine, isLast: false});
          currentLine = [token];
          currentW = w;
          isFirstLine = false;
        } else {
          currentLine.push(token);
          currentW += w;
        }
      }
      if (currentLine.length > 0) {
        while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].text)) {
          currentLine.pop();
        }
        if (currentLine.length > 0) {
          lines.push({tokens: currentLine, isFirst: isFirstLine, isLast: true});
        }
      }

      // Render each wrapped line, handling page breaks with mirrored margins!
      for (let li = 0; li < lines.length; li++) {
        // Simple widow/orphan guard: if 1 line left at bottom and >1 line in paragraph, break before last/first
        if (doc.y + lineHeight > BOTTOM_LIMIT) {
          addBookPage({
            showHeader: true,
            showNumber: true,
            headerText: headerTitle,
          });
        }

        const line = lines[li];
        const m = getMarginsForPage(pageNum);
        const xStart = m.left + (line.isFirst ? indent : 0);
        const availW = CONTENT_W - (line.isFirst ? indent : 0);
        const y = doc.y;

        // Compute widths of non-space vs space tokens for clean justification
        const shouldJustify = align === 'justify' && !line.isLast && line.tokens.length > 2;
        let nonSpaceW = 0;
        let spaceIndices = [];
        for (let ti = 0; ti < line.tokens.length; ti++) {
          const tk = line.tokens[ti];
          if (/^\s+$/.test(tk.text)) {
            spaceIndices.push(ti);
          } else {
            nonSpaceW += measureWord(tk.text, tk.italic);
          }
        }

        let extraSpacePerGap = 0;
        let baseSpaceW = measureWord(' ', false);
        if (shouldJustify && spaceIndices.length > 0) {
          const remaining = availW - nonSpaceW;
          const spaceW = remaining / spaceIndices.length;
          if (spaceW > baseSpaceW * 0.5 && spaceW < baseSpaceW * 4.2) {
            extraSpacePerGap = spaceW;
          } else {
            extraSpacePerGap = baseSpaceW;
          }
        } else {
          extraSpacePerGap = baseSpaceW;
        }

        let curX = xStart;
        for (let ti = 0; ti < line.tokens.length; ti++) {
          const tk = line.tokens[ti];
          if (/^\s+$/.test(tk.text)) {
            curX += extraSpacePerGap;
          } else {
            doc.font(tk.italic ? 'Serif-Italic' : 'Serif').fontSize(BODY_FONT_SIZE).fillColor('#111111');
            doc.text(tk.text, curX, y, {lineBreak: false});
            curX += measureWord(tk.text, tk.italic);
          }
        }
        doc.y = y + lineHeight;
      }
      void cleanText;
    };

    for (let pIdx = 0; pIdx < book.parts.length; pIdx++) {
      const part = book.parts[pIdx];
      const partStartPage = ensureRecto({showHeader: false, showNumber: false});
      recordedLocations[`part_${pIdx + 1}`] = partStartPage;

      const mPart = getMarginsForPage(pageNum);
      doc.font('Serif-Bold').fontSize(16).fillColor('#111111');
      doc.text(part.partTitle, mPart.left, 260, {
        width: CONTENT_W,
        align: 'center',
        characterSpacing: 1.2,
      });

      for (const chNum of part.chapters) {
        const ch = book.chapters.find((c) => c.number === chNum);
        const chStartPage = addBookPage({
          showHeader: false,
          showNumber: true,
          headerText: ch.title,
        });
        recordedLocations[`ch_${chNum}`] = chStartPage;

        const mCh = getMarginsForPage(pageNum);
        doc.font('Serif-Italic').fontSize(9.5).fillColor('#555555');
        doc.text(ch.part, mCh.left, 95, {width: CONTENT_W, align: 'center'});
        doc.font('Serif-Bold').fontSize(15.5).fillColor('#111111');
        doc.text(ch.title, mCh.left, doc.y + 8, {width: CONTENT_W, align: 'center'});
        doc.y += 28;

        const blocks = ch.content.split(/\n\n+/);
        let nextIsFirst = true;
        for (const block of blocks) {
          const t = block.trim();
          if (!t || /^Chapter\s+\d+:/i.test(t)) continue;
          if (t === '---') {
            if (doc.y + 34 > BOTTOM_LIMIT) {
              addBookPage({showHeader: true, showNumber: true, headerText: ch.title});
            }
            const mCur = getMarginsForPage(pageNum);
            doc.y += 8;
            doc.font('Serif').fontSize(10).fillColor('#666666');
            doc.text('*   *   *', mCur.left, doc.y, {width: CONTENT_W, align: 'center'});
            doc.y += 10;
            nextIsFirst = true;
          } else {
            drawFlowParagraph(t, {
              indent: nextIsFirst ? 0 : 15,
              align: 'justify',
              headerTitle: ch.title,
            });
            nextIsFirst = false;
          }
        }
      }
    }

    // --- Back Matter: About the Author (Recto, NO Kampala, Uganda) ---
    const aboutStartPage = ensureRecto({
      showHeader: false,
      showNumber: true,
      headerText: 'About the Author',
    });
    recordedLocations.about = aboutStartPage;
    const mAbout = getMarginsForPage(pageNum);
    doc.font('Serif-Bold').fontSize(15.5).fillColor('#111111');
    doc.text('About the Author', mAbout.left, 105, {width: CONTENT_W, align: 'center'});
    doc.y += 24;

    const aboutParas = [
      'Walusimbi Leon is a software developer, self-publishing author, and the founder of SGSS. SGSS began as a self-help initiative for spiritual growth and has grown into a parent brand for Discord games, web and mobile apps, and entertainment media, including books, audiobooks, and songs.',
      'Walusimbi builds software that delivers engaging digital experiences to people around the world. He has self-published more than 10 books across multiple genres, including public domain works available for free reading and PDF download alongside his Amazon Kindle releases. He has also built and deployed more than 10 open-source web and mobile apps and games on GitHub.',
    ];
    for (const p of aboutParas) {
      drawFlowParagraph(p, {indent: 0, align: 'left', headerText: 'About the Author'});
      doc.y += 10;
    }
    doc.y += 6;
    doc.font('Serif-Bold').fontSize(10.5).fillColor('#111111');
    doc.text('Walusimbi Leon', mAbout.left, doc.y, {width: CONTENT_W});
    doc.font('Serif-Italic').fontSize(10).fillColor('#333333');
    doc.text('Author · Developer · Founder, SGSS', mAbout.left, doc.y + 2, {width: CONTENT_W});
    doc.y += 14;
    doc.font('Serif').fontSize(9.8).fillColor('#111111');
    for (const line of [
      'Amazon Author Page: amazon.com/author/walusimbileon',
      'GitHub: github.com/Walusimbi-Leon',
      'LinkedIn: linkedin.com/in/walusimbileon',
      'Join the community on Discord: discord.gg/sRdgEJmDwp',
    ]) {
      doc.text(line, mAbout.left, doc.y + 3, {width: CONTENT_W});
    }

    // --- Back Matter: Consolidated Bibliography ---
    const bibStartPage = ensureRecto({
      showHeader: false,
      showNumber: true,
      headerText: 'Consolidated Bibliography',
    });
    recordedLocations.bibliography = bibStartPage;
    const mBib = getMarginsForPage(pageNum);
    doc.font('Serif-Bold').fontSize(15.5).fillColor('#111111');
    doc.text('Consolidated Bibliography', mBib.left, 105, {width: CONTENT_W, align: 'center'});
    doc.y += 22;

    drawFlowParagraph(
      'The following cultural, architectural, historical, geographic, and literary reference works informed the settings, cross-cultural themes, urban details, and character backgrounds explored throughout *The Long Distance*:',
      {indent: 0, align: 'left', headerText: 'Consolidated Bibliography'}
    );
    doc.y += 10;

    const rawBibText = book.backMatter.bibliography
      .replace(/^-+\s*\n\s*CONSOLIDATED BIBLIOGRAPHY\s*\n-+\s*\n+/m, '')
      .trim();
    const bibSections = rawBibText.split(/\n(?=(?:I|II|III|IV)\.\s)/);
    for (const sec of bibSections.slice(1)) {
      const secLines = sec.trim().split('\n');
      const heading = secLines[0].trim();
      if (doc.y + 64 > BOTTOM_LIMIT) {
        addBookPage({showHeader: true, showNumber: true, headerText: 'Consolidated Bibliography'});
      }
      const mH = getMarginsForPage(pageNum);
      doc.y += 6;
      doc.font('Serif-Bold').fontSize(10).fillColor('#111111');
      doc.text(heading, mH.left, doc.y, {width: CONTENT_W});
      doc.y += 5;

      const entriesText = secLines.slice(1).join('\n').replace(/\n\s+/g, ' ');
      const entries = entriesText.split(/\n(?=\d+\.\s)/).filter(Boolean);
      for (const ent of entries) {
        drawFlowParagraph(ent.trim(), {
          indent: 0,
          align: 'left',
          headerText: 'Consolidated Bibliography',
        });
        doc.y += 4;
      }
    }

    // --- Stamp Running Headers & Centered Page Numbers on buffered pages ---
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      const meta = pageMeta[i];
      doc.switchToPage(i);
      doc.page.margins.top = 0;
      doc.page.margins.bottom = 0;
      if (meta.showHeader) {
        doc.font('Serif-Italic').fontSize(8.2).fillColor('#555555');
        const hText = meta.isOdd ? meta.headerText : 'The Long Distance';
        doc.text(hText, meta.left, 28, {
          width: CONTENT_W,
          align: meta.isOdd ? 'right' : 'left',
          lineBreak: false,
        });
      }
      if (meta.showNumber) {
        doc.font('Serif').fontSize(8.8).fillColor('#444444');
        doc.text(String(meta.pageNum), meta.left, 614, {
          width: CONTENT_W,
          align: 'center',
          lineBreak: false,
        });
      }
    }

    doc.end();
    stream.on('finish', () => resolve({pageCount: range.count, locations: recordedLocations}));
    stream.on('error', reject);
  });
}

// ============================================================================
// 3. BUILD KDP FULL-WRAP PAPERBACK COVER PDF (Front + Spine + Back)
// ============================================================================
function buildFullWrapCoverPdf(pageCount) {
  return new Promise((resolve, reject) => {
    // KDP Official Cream Paper thickness = 0.0025 in per page
    // Standard 6 x 9 in trim + 0.125 in bleed on outer edges
    const BLEED_IN = 0.125;
    const TRIM_W_IN = 6.0;
    const TRIM_H_IN = 9.0;
    const SPINE_W_IN = pageCount * 0.0025;
    const TOTAL_W_IN = BLEED_IN + TRIM_W_IN + SPINE_W_IN + TRIM_W_IN + BLEED_IN;
    const TOTAL_H_IN = BLEED_IN + TRIM_H_IN + BLEED_IN; // 9.25 in

    const PT = 72;
    const totalW = TOTAL_W_IN * PT;
    const totalH = TOTAL_H_IN * PT;
    const bleed = BLEED_IN * PT; // 9 pt
    const trimW = TRIM_W_IN * PT; // 432 pt
    const trimH = TRIM_H_IN * PT; // 648 pt
    const spineW = SPINE_W_IN * PT;

    const backTrimX = bleed;
    const spineX = bleed + trimW;
    const frontTrimX = spineX + spineW;

    const coverOutPath = path.join(PAPERBACK_DIR, 'The Long Distance - Full Wrap Cover.pdf');
    const doc = new PDFDocument({
      size: [totalW, totalH],
      margins: {top: 0, bottom: 0, left: 0, right: 0},
      info: {
        Title: 'The Long Distance — Paperback Full-Wrap Cover',
        Author: 'Walusimbi Leon',
        Creator: 'Walusimbi Leon',
      },
    });
    const stream = fs.createWriteStream(coverOutPath);
    doc.pipe(stream);

    doc.registerFont('Serif', FONT_REGULAR);
    doc.registerFont('Serif-Bold', FONT_BOLD);
    doc.registerFont('Serif-Italic', FONT_ITALIC);
    doc.registerFont('Sans', FONT_SANS);
    doc.registerFont('Sans-Bold', FONT_SANS_BOLD);

    // 1. Full-bleed midnight twilight navy background covering Back + Spine
    doc.rect(0, 0, totalW, totalH).fill('#0c1220');

    // Subtle atmospheric warm amber glow along upper-right of back cover toward spine
    const grad = doc.linearGradient(0, totalH * 0.55, spineX, totalH * 0.95);
    grad.stop(0, '#0c1220', 0);
    grad.stop(1, '#1d2238', 0.45);
    doc.rect(0, 0, spineX + spineW, totalH).fill(grad);

    // 2. Front Cover (Right side, full bleed to top, bottom, right edges)
    doc.image(COVER_JPG, frontTrimX, 0, {
      width: trimW + bleed,
      height: totalH,
    });

    // Blend subtle hairline transition on left edge of front cover against spine
    doc
      .moveTo(frontTrimX, 0)
      .lineTo(frontTrimX, totalH)
      .lineWidth(0.5)
      .strokeOpacity(0.18)
      .stroke('#d8b467');

    // 3. Spine (Center panel — vertically rotated top-to-bottom US/KDP standard)
    // KDP safe area inside spine: keep text well inside spine width (>= 0.0625 in margin each side)
    const spineCenterX = spineX + spineW / 2;
    doc.save();
    doc.translate(spineCenterX, bleed + 56);
    doc.rotate(90);

    const spineFontSize = Math.min(13.5, Math.max(8, spineW * 0.27));
    const spineAuthorSize = Math.min(10, Math.max(6.5, spineW * 0.2));
    const spineTextSpan = trimH - 112;

    doc.font('Serif-Bold').fontSize(spineFontSize).fillColor('#e4c070');
    doc.text('THE LONG DISTANCE', 0, -spineFontSize * 0.48, {
      width: spineTextSpan * 0.62,
      align: 'left',
      characterSpacing: 1.4,
      lineBreak: false,
    });

    doc.font('Sans-Bold').fontSize(spineAuthorSize).fillColor('#f4efe6');
    doc.text('WALUSIMBI LEON', spineTextSpan * 0.64, -spineAuthorSize * 0.45, {
      width: spineTextSpan * 0.36,
      align: 'right',
      characterSpacing: 1.3,
      lineBreak: false,
    });
    doc.restore();

    // 4. Back Cover (Left panel — safe zone 0.375 in inside trim edges)
    const safePad = 0.5 * PT; // 36 pt generous safe padding inside trim
    const backSafeX = backTrimX + safePad;
    const backSafeW = trimW - safePad * 2; // 360 pt
    const backTopY = bleed + 46;

    // Subtle delicate gold hairline frame on Back Cover that stops clear of the
    // bottom-right 2.25 in x 1.40 in Amazon ISBN barcode reservation area.
    const bx1 = backTrimX + 20;
    const by1 = bleed + 20;
    const bx2 = backTrimX + trimW - 20;
    const by2 = bleed + trimH - 20;
    const barcodeClearLeft = backTrimX + trimW - 2.3 * PT;
    const barcodeClearTop = bleed + trimH - 1.5 * PT;
    doc.lineWidth(0.5).strokeOpacity(0.22).strokeColor('#d8b467');
    // Top edge -> Left edge -> Bottom-left edge (stopping before barcode zone)
    doc.moveTo(bx2, by1).lineTo(bx1, by1).lineTo(bx1, by2).lineTo(barcodeClearLeft, by2).stroke();
    // Right edge (stopping above barcode zone)
    doc.moveTo(bx2, by1).lineTo(bx2, barcodeClearTop).stroke();

    // Back Cover Header: Kicker + Title + Author Name
    doc.strokeOpacity(1);
    doc.font('Sans-Bold').fontSize(8.2).fillColor('#d8b467');
    doc.text('CONTEMPORARY LITERARY ROMANCE', backSafeX, backTopY, {
      width: backSafeW,
      align: 'center',
      characterSpacing: 1.8,
    });

    doc.font('Serif-Bold').fontSize(24).fillColor('#e4c070');
    doc.text('THE LONG DISTANCE', backSafeX, backTopY + 18, {
      width: backSafeW,
      align: 'center',
      characterSpacing: 1.2,
    });

    doc.font('Sans').fontSize(9.5).fillColor('#f4efe6');
    doc.text('WALUSIMBI LEON', backSafeX, backTopY + 48, {
      width: backSafeW,
      align: 'center',
      characterSpacing: 2.2,
    });

    // Gold ornament divider
    doc
      .moveTo(backSafeX + 115, backTopY + 70)
      .lineTo(backSafeX + backSafeW - 115, backTopY + 70)
      .lineWidth(0.75)
      .strokeColor('#d8b467')
      .stroke();

    // Back Cover Synopsis Blurb
    const blurbParas = [
      'It starts at one in the morning as a throwaway joke inside an online voice chat room: Chloe Miller, an exhausted graphic design student in Ohio, proposes a marriage of convenience to "O," the quiet stranger with a crescent moon avatar who almost never speaks.',
      'He accepts—on one non-negotiable condition: never lie to him.',
      'Behind the screen in Doha, Qatar, Omar Al-Jamil is heir to a vast real estate empire, guarded by marble walls, family duty, and six years of silence after his mother’s death. Across ten time zones and two radically different worlds, a playful midnight pact turns into late-night video calls, a secret flight across the Atlantic, and a reckoning that forces fathers, siblings, and friends alike to confront the walls they have built to protect themselves.',
      'Spanning Columbus, Doha, Istanbul, and Kochi, The Long Distance is an intimate, clear-eyed novel about pride, class, forgiveness, and the courage it takes to step out of borrowed expectations and build a life that is truly your own.',
    ];

    let curY = backTopY + 88;
    for (const para of blurbParas) {
      doc.font('Serif').fontSize(10.3).fillColor('#e9e3d7');
      doc.text(para, backSafeX, curY, {
        width: backSafeW,
        align: 'left',
        lineGap: 3.4,
      });
      curY = doc.y + 10;
    }

    // Bottom-Left Author Bio (Strictly kept to left half/top of bottom section,
    // leaving bottom-right 2.25 in x 1.40 in completely empty for Amazon Barcode!)
    // Barcode zone on back cover: bottom-right corner from (backTrimX + trimW - 2.25*PT) to (backTrimX + trimW),
    // and y from (bleed + trimH - 1.45*PT) to (bleed + trimH).
    const bioMaxW = trimW - safePad - 2.45 * PT; // ~219 pt wide on bottom-left, zero overlap with barcode zone!
    const bioY = bleed + trimH - 118;

    doc
      .moveTo(backSafeX, bioY - 12)
      .lineTo(backSafeX + bioMaxW, bioY - 12)
      .lineWidth(0.5)
      .strokeOpacity(0.35)
      .stroke('#d8b467');
    doc.strokeOpacity(1);

    doc.font('Sans-Bold').fontSize(8.2).fillColor('#d8b467');
    doc.text('ABOUT THE AUTHOR', backSafeX, bioY, {
      width: bioMaxW,
      characterSpacing: 1.2,
    });

    doc.font('Serif').fontSize(8.3).fillColor('#d8d1c5');
    doc.text(
      'Walusimbi Leon is a software developer, self-publishing author, and founder of SGSS. He has self-published more than 10 books across multiple genres alongside open-source web and mobile apps and games.',
      backSafeX,
      bioY + 13,
      {
        width: bioMaxW,
        lineGap: 2.2,
      }
    );

    // Note: Bottom-right area of the Back Cover (2.25 in x 1.40 in) is intentionally left
    // completely blank and unobstructed for Amazon KDP's automated ISBN barcode placement.

    doc.end();
    stream.on('finish', () => {
      fs.copyFileSync(
        coverOutPath,
        path.join(PUBLIC_KDP_DIR, 'paperback/The Long Distance - Full Wrap Cover.pdf')
      );
      resolve({
        coverOutPath,
        spineWidthIn: SPINE_W_IN,
        totalWidthIn: TOTAL_W_IN,
        totalHeightIn: TOTAL_H_IN,
      });
    });
    stream.on('error', reject);
  });
}

// ============================================================================
// 4. CREATE Amazon KDP metadata.txt
// ============================================================================
function writeKdpMetadata(interiorPages, coverSpecs) {
  const spineMm = (coverSpecs.spineWidthIn * 25.4).toFixed(2);
  const totalWidthMm = (coverSpecs.totalWidthIn * 25.4).toFixed(2);
  const totalHeightMm = (coverSpecs.totalHeightIn * 25.4).toFixed(2);

  const metadataText = `================================================================================
                     AMAZON KDP PUBLISHING METADATA
================================================================================

BOOK DETAILS
--------------------------------------------------------------------------------
Book Title:           The Long Distance
Subtitle:             A Novel
Series:               Standalone (First Edition)
Edition Number:       1 (First Edition)
Language:             English
Primary Author:       Walusimbi Leon
Contributors:         None

BOOK DESCRIPTION (KDP STOREFRONT HTML / TEXT)
--------------------------------------------------------------------------------
It starts at one in the morning as a throwaway joke inside an online voice chat room: Chloe Miller, an exhausted graphic design student in Ohio, proposes a marriage of convenience to "O," the quiet stranger with a crescent moon avatar who almost never speaks.

He accepts—on one non-negotiable condition: never lie to him.

Behind the screen in Doha, Qatar, Omar Al-Jamil is heir to a vast real estate empire, guarded by marble walls, family duty, and six years of silence after his mother's death. Across ten time zones and two radically different worlds, a playful midnight pact turns into late-night video calls, a secret flight across the Atlantic, and a reckoning that forces fathers, siblings, and friends alike to confront the walls they have built to protect themselves.

Spanning Columbus, Doha, Istanbul, and Kochi, The Long Distance is an intimate, clear-eyed novel about pride, class, forgiveness, and the courage it takes to step out of borrowed expectations and build a life that is truly your own.

PUBLISHING RIGHTS & NON-AFFILIATION
--------------------------------------------------------------------------------
Publishing Rights:    I own the copyright and I hold the necessary publishing rights.
License Notice:       Creative Commons Attribution-NoDerivatives 4.0 International (CC BY-ND 4.0)
Copyright Holder:     Walusimbi Leon (© 2026)
Non-Affiliation:      Independent work of fiction. Not affiliated with, authorized,
                      sponsored, or endorsed by any real-world person, organization,
                      institution, platform, or any characters mentioned in the book.
Explicit Content:     No (No sexually explicit imagery; suitable for general adult & new adult fiction)
Primary Reading Age:  18+ (Adult / New Adult Contemporary Fiction)

CATEGORIES (AMAZON KDP BISAC)
--------------------------------------------------------------------------------
Primary Category:     FICTION / Romance / Contemporary
Secondary Category:   FICTION / Literary
Additional Category:  FICTION / Cultural Heritage

SEARCH KEYWORDS (7 KDP KEYWORD SLOTS)
--------------------------------------------------------------------------------
1. cross cultural romance novel contemporary
2. long distance online love story fiction
3. middle east america multicultural romance
4. Doha Qatar Ohio family drama fiction
5. coming of age architecture design romance
6. emotional character driven contemporary fiction
7. billionaires heir humble artist romance

WORD COUNT & STRUCTURE
--------------------------------------------------------------------------------
Total Story Words:    ${book.bodyWords.toLocaleString()} words
Total Manuscript:     ${book.totalWords.toLocaleString()} words (including Front & Back Matter)
Structure:            6 Parts, 21 Chapters (including Epilogue), Front & Back Matter

KINDLE EBOOK SPECIFICATIONS (Amazon KDP/eBook/)
--------------------------------------------------------------------------------
Manuscript File:      Amazon KDP/eBook/The Long Distance.epub
Cover File:           Amazon KDP/eBook/Marketing cover.jpg
Cover Embedded:       Yes (Marketing cover.jpg is embedded inside the EPUB as cover-image)
DRM Setting:          No (Per CC BY-ND 4.0 license)

PAPERBACK SPECIFICATIONS (Amazon KDP/paperback/)
--------------------------------------------------------------------------------
Interior File:        Amazon KDP/paperback/The Long Distance.pdf
Interior Cover Rule:  Marketing cover excluded from Interior PDF (per KDP guidelines)
Trim Size:            6 x 9 in (152.4 x 228.6 mm)
Ink & Paper Type:     Black & white interior with cream paper
Interior Page Count:  ${interiorPages} pages (strictly below 828-page KDP limit)
Margins:              Mirrored KDP Standard — Inside (Gutter): 0.75 in | Outside: 0.625 in
                      Top: 0.75 in | Bottom: 0.75 in
Bleed Settings:       No Bleed (Interior PDF)

Full-Wrap Cover File: Amazon KDP/paperback/The Long Distance - Full Wrap Cover.pdf
Cover Finish:         Matte (Recommended) or Glossy
Spine Width:          ${coverSpecs.spineWidthIn.toFixed(4)} in (${spineMm} mm) — calculated for ${interiorPages} cream pages
Full-Wrap Dimensions: ${coverSpecs.totalWidthIn.toFixed(4)} x ${coverSpecs.totalHeightIn.toFixed(4)} in (${totalWidthMm} x ${totalHeightMm} mm)
                      Includes 0.125 in (3.175 mm) outer bleed on all sides
Back Cover Barcode:   Clear unobstructed blank space reserved at bottom-right of back cover
                      for Amazon KDP automated ISBN barcode placement

TERRITORIES & DISTRIBUTION
--------------------------------------------------------------------------------
Territories:          All territories (worldwide rights)
Primary Marketplace:  Amazon.com
Expanded Distribution: Eligible

AUTHOR LINKS
--------------------------------------------------------------------------------
Author:               Walusimbi Leon (Author · Developer · Founder, SGSS)
Amazon Author Page:   amazon.com/author/walusimbileon
GitHub:               github.com/Walusimbi-Leon
LinkedIn:             linkedin.com/in/walusimbileon
Community Discord:    discord.gg/sRdgEJmDwp
`;

  const metaPath = path.join(KDP_DIR, 'Amazon KDP metadata.txt');
  fs.writeFileSync(metaPath, metadataText, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_KDP_DIR, 'Amazon KDP metadata.txt'), metadataText, 'utf8');
  console.log(`Metadata created: ${metaPath}`);
}

async function main() {
  ensureDirs();
  await buildEpub();

  const tempPdf = path.join(PAPERBACK_DIR, '.temp_pass1.pdf');
  const finalPdf = path.join(PAPERBACK_DIR, 'The Long Distance.pdf');

  console.log('Running Interior PDF Pass 1 (measuring exact TOC page numbers)...');
  const pass1 = await renderInteriorPass(tempPdf, null);
  console.log(`Pass 1 page count: ${pass1.pageCount}`);

  console.log('Running Interior PDF Pass 2 (stamping exact TOC page numbers)...');
  const pass2 = await renderInteriorPass(finalPdf, pass1.locations);
  if (fs.existsSync(tempPdf)) fs.unlinkSync(tempPdf);

  if (pass2.pageCount >= 828) {
    throw new Error(`Page count ${pass2.pageCount} exceeds KDP 828-page limit!`);
  }

  fs.copyFileSync(finalPdf, path.join(PUBLIC_KDP_DIR, 'paperback/The Long Distance.pdf'));
  console.log(
    `Paperback Interior PDF created: ${finalPdf} (${pass2.pageCount} pages, < 828 pages verified)`
  );

  console.log('Building Full-Wrap Cover PDF matching exact spine width...');
  const coverSpecs = await buildFullWrapCoverPdf(pass2.pageCount);
  console.log(
    `Full-Wrap Cover PDF created: ${coverSpecs.coverOutPath} (${coverSpecs.totalWidthIn.toFixed(
      4
    )} x ${coverSpecs.totalHeightIn.toFixed(4)} in, spine ${coverSpecs.spineWidthIn.toFixed(
      4
    )} in for ${pass2.pageCount} pages)`
  );

  writeKdpMetadata(pass2.pageCount, coverSpecs);

  // Also save KDP spec summary inside public/data/kdp.json for UI display
  fs.writeFileSync(
    path.join(ROOT, 'public/data/kdp.json'),
    JSON.stringify(
      {
        interiorPages: pass2.pageCount,
        trimSize: '6 x 9 in',
        paperType: 'Cream Paper (0.0025 in/page)',
        margins: 'Inside 0.75 in · Outside 0.625 in · Top/Bottom 0.75 in',
        spineWidthIn: Number(coverSpecs.spineWidthIn.toFixed(4)),
        fullWrapWidthIn: Number(coverSpecs.totalWidthIn.toFixed(4)),
        fullWrapHeightIn: Number(coverSpecs.totalHeightIn.toFixed(4)),
      },
      null,
      2
    ),
    'utf8'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
