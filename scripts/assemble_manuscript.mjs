import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'public/assets/aistudio');
const BOOK_DIR = path.join(ROOT, 'book');

const ORIGINAL_FILES = {
  1: 'chapter_1_ba363750.txt',
  2: 'chapter_2_a9f97690.txt',
  3: 'chapter_3_1be01331.txt',
  4: 'chapter_4_654c19a9.txt',
  5: 'chapter_5_d843247b.txt',
  6: 'chapter_6_18461454.txt',
  7: 'chapter_7_89950479.txt',
  8: 'chapter_8_80b2ff4a.txt',
  9: 'chapter_9_3dfb6f4d.txt',
  10: 'chapter_10_92f8724c.txt',
  11: 'chapter_11_7f774a03.txt',
  12: 'chapter_12_dce30e09.txt',
  13: 'chapter_13_bcf8184d.txt',
};

function parseSections(rawText) {
  const sections = {};
  const parts = rawText.split(/^===([A-Z0-9_]+)===$/m);
  for (let i = 1; i < parts.length; i += 2) {
    sections[parts[i].trim()] = parts[i + 1].trim();
  }
  return sections;
}

function cleanOriginal(num, raw) {
  let text = raw.replace(/\r\n/g, '\n').trim();
  if (num === 1) {
    // Strip initial "The Long Distance / Author: Walusimbi Leon / ---" header
    text = text.replace(/^The Long Distance\s*\n+Author: Walusimbi Leon\s*\n+---\s*\n+/, '');
  }
  // Strip leftover draft prompts such as "Chapter 4 Options" or "Chapter 7 Options"
  text = text.replace(/\n*(?:---\s*\n+)?Chapter\s+\d+\s+Options\s*$/i, '').trim();
  // Strip trailing standalone ---
  text = text.replace(/\n+---\s*$/, '').trim();
  return text;
}

function insertBeforeMarker(text, marker, insertion) {
  const idx = text.indexOf(marker);
  if (idx === -1) {
    throw new Error(`Marker not found: ${marker.slice(0, 60)}`);
  }
  return (
    text.slice(0, idx).trimEnd() +
    '\n\n' +
    insertion.trim() +
    '\n\n---\n\n' +
    text.slice(idx).trimStart()
  );
}

function insertAfterMarker(text, marker, insertion) {
  const idx = text.indexOf(marker);
  if (idx === -1) {
    throw new Error(`Marker not found: ${marker.slice(0, 60)}`);
  }
  const endIdx = idx + marker.length;
  return (
    text.slice(0, endIdx).trimEnd() +
    '\n\n---\n\n' +
    insertion.trim() +
    '\n\n' +
    text.slice(endIdx).trimStart()
  );
}

function buildExpandedChapter(num) {
  if (num <= 13) {
    const orig = cleanOriginal(
      num,
      fs.readFileSync(path.join(ASSETS_DIR, ORIGINAL_FILES[num]), 'utf8')
    );
    const exp = parseSections(
      fs.readFileSync(path.join(BOOK_DIR, `exp_ch${String(num).padStart(2, '0')}.txt`), 'utf8')
    );

    switch (num) {
      case 1: {
        let out = insertBeforeMarker(
          orig,
          'Chloe sat cross-legged on her unmade bed,',
          exp.PRE_MORNING
        );
        out = insertBeforeMarker(
          out,
          'The morning came too quickly.',
          exp.POST_MORNING
        );
        return out;
      }
      case 2: {
        let out = insertBeforeMarker(
          orig,
          'It was on the fifth day that he asked her',
          exp.VIRTUAL_DATE
        );
        out = insertBeforeMarker(
          out,
          'The weeks that followed were a blur',
          exp.STUDIO_CRIT
        );
        return out;
      }
      case 3: {
        return insertBeforeMarker(
          orig,
          'On the third day, she was sitting in her apartment',
          exp.SILENCE_DAYS
        );
      }
      case 4: {
        let out = insertBeforeMarker(
          orig,
          'It was on a Thursday afternoon—early evening for Chloe',
          exp.LAYLA_WORLD
        );
        out = insertBeforeMarker(
          out,
          'After the call ended, Chloe lay on her bed',
          exp.THREE_WAY_CALL
        );
        return out;
      }
      case 5: {
        let out = insertBeforeMarker(
          orig,
          "The day of Chloe's flight arrived",
          exp.PREPARATION_GUILT
        );
        out = insertBeforeMarker(
          out,
          'The weekend that followed was the happiest',
          exp.FIRST_NIGHT_DOHA
        );
        return out;
      }
      case 6: {
        let out = insertBeforeMarker(
          orig,
          'It was Anya who first noticed something was different.',
          exp.OHIO_REALITY
        );
        out = insertBeforeMarker(
          out,
          'Meanwhile, in Doha, Omar was facing his own challenges.',
          exp.OMAR_BEFORE_LIBRARY
        );
        return out;
      }
      case 7: {
        let out = insertBeforeMarker(
          orig,
          'The gallery was in Beyoğlu',
          exp.ISTANBUL_MEMORY
        );
        out = insertBeforeMarker(
          out,
          'Upstairs, Omar stood in his room',
          exp.LIBRARY_AFTERMATH
        );
        return out;
      }
      case 8: {
        let out = insertBeforeMarker(
          orig,
          'He flew home two days later than scheduled.',
          exp.SELIN_MORNING
        );
        out = insertAfterMarker(
          out,
          'He arrived home on a Thursday night.',
          exp.DOHA_CHANGE
        );
        return out;
      }
      case 9: {
        let out = insertBeforeMarker(
          orig,
          'It happened on a Thursday evening in October.',
          exp.KOCHI_NIGHTS
        );
        out = insertBeforeMarker(
          out,
          'They sat on the terrace afterward.',
          exp.SHAME_IN_THE_ROOM
        );
        return out;
      }
      case 10: {
        let out = insertBeforeMarker(
          orig,
          'Dinner was served in the dining room at eight o\'clock.',
          exp.SECOND_ARRIVAL
        );
        out = out + '\n\n---\n\n' + exp.KOCHI_PHONE_CALL;
        return out;
      }
      case 11: {
        let out = insertBeforeMarker(
          orig,
          'In the evening, they went back to the Al-Jamil house for dinner.',
          exp.BACKSTREET_DOHA
        );
        out = insertBeforeMarker(
          out,
          'The day she left, the sky was clear',
          exp.KHALID_GOODBYE
        );
        return out;
      }
      case 12: {
        let out = insertBeforeMarker(
          orig,
          'He called Chloe that evening.',
          exp.FAREWELL_DINNER_DOHA
        );
        out = out + '\n\n---\n\n' + exp.PACKING_TWO_SUITCASES;
        return out;
      }
      case 13: {
        let out = insertBeforeMarker(
          orig,
          'The third week was about Jake.',
          exp.DEB_COFFEE_SHIFT
        );
        out = insertBeforeMarker(
          out,
          'The weeks passed.',
          exp.STUDIO_AND_GROCERIES
        );
        return out;
      }
    }
  }

  if (num === 14 || num === 15 || num === 16) {
    return fs.readFileSync(path.join(BOOK_DIR, `ch${num}.txt`), 'utf8').trim();
  }
  if (num === 17) {
    const base = fs.readFileSync(path.join(BOOK_DIR, 'ch17.txt'), 'utf8').trim();
    const exp = parseSections(fs.readFileSync(path.join(BOOK_DIR, 'exp_ch17.txt'), 'utf8'));
    return base + '\n\n---\n\n' + exp.MILLERSBURG_MORNING;
  }
  if (num === 18) {
    const base = fs.readFileSync(path.join(BOOK_DIR, 'ch18.txt'), 'utf8').trim();
    const exp = parseSections(fs.readFileSync(path.join(BOOK_DIR, 'exp_ch18.txt'), 'utf8'));
    return insertBeforeMarker(base, 'At five-thirty, when the afternoon heat', exp.MILLERS_LAND_IN_DOHA);
  }
  if (num === 19) {
    const base = fs.readFileSync(path.join(BOOK_DIR, 'ch19.txt'), 'utf8').trim();
    const exp = parseSections(fs.readFileSync(path.join(BOOK_DIR, 'exp_ch19.txt'), 'utf8'));
    let out = insertBeforeMarker(base, 'Three days after the ceremony,', exp.COURTYARD_NIGHT);
    out = out + '\n\n---\n\n' + exp.LINDEN_AND_PARK;
    return out;
  }
  if (num === 20) {
    return fs.readFileSync(path.join(BOOK_DIR, 'ch20_opening.txt'), 'utf8').trim();
  }
  if (num === 21) {
    const base = fs.readFileSync(path.join(BOOK_DIR, 'ch20.txt'), 'utf8').trim();
    const exp = parseSections(fs.readFileSync(path.join(BOOK_DIR, 'exp_ch20.txt'), 'utf8'));
    return insertBeforeMarker(base, 'An hour later, after the voice channel', exp.LAYLA_WHITE_COAT + '\n\n---\n\n' + exp.SUNDAY_GOODALE_PARK);
  }
}

const PARTS = [
  {
    partTitle: 'PART I: THE SPARK',
    chapters: [1, 2, 3],
  },
  {
    partTitle: 'PART II: THE DEEPENING',
    chapters: [4, 5, 6],
  },
  {
    partTitle: 'PART III: THE ARCHITECTS OF APPEARANCES',
    chapters: [7, 8, 9, 10],
  },
  {
    partTitle: 'PART IV: THE CROSSING',
    chapters: [11, 12, 13],
  },
  {
    partTitle: 'PART V: THE BRIDGE BETWEEN WORLDS',
    chapters: [14, 15, 16],
  },
  {
    partTitle: 'PART VI: THE CONVERGENCE',
    chapters: [17, 18, 19, 20, 21],
  },
];

const CHAPTER_TITLES = {
  1: 'Chapter 1: The Proposal',
  2: 'Chapter 2: The Digital Courtship',
  3: 'Chapter 3: The Fracture',
  4: 'Chapter 4: The Confidante',
  5: 'Chapter 5: The Leap',
  6: 'Chapter 6: The Return & The Threads That Bind',
  7: 'Chapter 7: The Architect of Appearances',
  8: 'Chapter 8: The Rooms He Kept',
  9: 'Chapter 9: The Opportunist',
  10: 'Chapter 10: The Observer',
  11: 'Chapter 11: The Ordinary Days',
  12: 'Chapter 12: The Conversation',
  13: 'Chapter 13: The New World',
  14: 'Chapter 14: Ohio Winter',
  15: 'Chapter 15: Unfinished Business',
  16: 'Chapter 16: The Weight of Two Names',
  17: 'Chapter 17: Guests at the Table',
  18: 'Chapter 18: Under the Desert Sky',
  19: 'Chapter 19: The Architecture of Home',
  20: 'Chapter 20: The Courtyard Opening',
  21: 'Chapter 21: Epilogue — The Distance Measured',
};

const TITLE_PAGE = `================================================================================
                               THE LONG DISTANCE
================================================================================

                                    A Novel

                                 Walusimbi Leon
                                 First Edition
`;

const COPYRIGHT_PAGE = `--------------------------------------------------------------------------------
                                 COPYRIGHT PAGE
--------------------------------------------------------------------------------

The Long Distance
First Edition

Copyright © 2026 Walusimbi Leon

This work is licensed under the Creative Commons Attribution-NoDerivatives
4.0 International License (CC BY-ND 4.0). You are free to copy and
redistribute the material in any medium or format, for any purpose,
including commercially, provided you give appropriate credit to the
author, provide a link to the license, and do not distribute modified
versions. To view a copy of this license, visit:
https://creativecommons.org/licenses/by-nd/4.0/

Published by Walusimbi Leon

INDEPENDENT WORK & NON-AFFILIATION NOTICE
This is an independent work of fiction. It is not affiliated with,
authorized, sponsored, or endorsed by any real-world person, organization,
institution, digital platform, or any of the characters or entities that
might be mentioned in the book. All characters, dialogue, and narrative
events are works of fiction; any resemblance to actual persons, living or
dead, or to private institutions, is purely coincidental.

TRADEMARKS
All names and marks mentioned are the property of their respective
owners and are used for identification or fictional setting only.

THIRD-PARTY MATERIAL
This license applies only to the author's original text. Quotations,
images, and other third-party material remain under their own
copyrights and terms.

Author page: amazon.com/author/walusimbileon
`;

const TOC = `--------------------------------------------------------------------------------
                               TABLE OF CONTENTS
--------------------------------------------------------------------------------

FRONT MATTER
  Title Page
  Copyright Page & Non-Affiliation Notice
  Table of Contents

PART I: THE SPARK
  Chapter 1: The Proposal
  Chapter 2: The Digital Courtship
  Chapter 3: The Fracture

PART II: THE DEEPENING
  Chapter 4: The Confidante
  Chapter 5: The Leap
  Chapter 6: The Return & The Threads That Bind

PART III: THE ARCHITECTS OF APPEARANCES
  Chapter 7: The Architect of Appearances
  Chapter 8: The Rooms He Kept
  Chapter 9: The Opportunist
  Chapter 10: The Observer

PART IV: THE CROSSING
  Chapter 11: The Ordinary Days
  Chapter 12: The Conversation
  Chapter 13: The New World

PART V: THE BRIDGE BETWEEN WORLDS
  Chapter 14: Ohio Winter
  Chapter 15: Unfinished Business
  Chapter 16: The Weight of Two Names

PART VI: THE CONVERGENCE
  Chapter 17: Guests at the Table
  Chapter 18: Under the Desert Sky
  Chapter 19: The Architecture of Home
  Chapter 20: The Courtyard Opening
  Chapter 21: Epilogue — The Distance Measured

BACK MATTER
  About the Author
  Consolidated Bibliography
`;

const ABOUT_THE_AUTHOR = `--------------------------------------------------------------------------------
                                ABOUT THE AUTHOR
--------------------------------------------------------------------------------

Walusimbi Leon is a software developer, self-publishing author, and the
founder of SGSS. SGSS began as a self-help initiative for spiritual growth
and has grown into a parent brand for Discord games, web and mobile apps,
and entertainment media, including books, audiobooks, and songs.

Walusimbi builds software that delivers engaging digital experiences to
people around the world. He has self-published more than 10 books across
multiple genres, including public domain works available for free reading
and PDF download alongside his Amazon Kindle releases. He has also built
and deployed more than 10 open-source web and mobile apps and games on
GitHub.

Walusimbi Leon
Author · Developer · Founder, SGSS

Amazon Author Page: amazon.com/author/walusimbileon
GitHub: github.com/Walusimbi-Leon
LinkedIn: linkedin.com/in/walusimbileon
Join the community on Discord: discord.gg/sRdgEJmDwp
`;

const BIBLIOGRAPHY = `--------------------------------------------------------------------------------
                            CONSOLIDATED BIBLIOGRAPHY
--------------------------------------------------------------------------------

The following cultural, architectural, historical, geographic, and literary
reference works informed the settings, cross-cultural themes, urban
details, and character backgrounds explored throughout The Long Distance:

I. Gulf Architecture, Urbanism & Qatari Heritage
1. Al-Kholaifi, Mohammed Jassim. Traditional Architecture in Qatar. Doha:
   National Council for Culture, Arts and Heritage, 2006.
2. Carter, Robert. Sea of Pearls: Seven Thousand Years of the Industry That
   Shaped the Gulf. London: Arabian Publishing, 2012.
3. Elsheshtawy, Yasser, ed. The Evolving Arab City: Tradition, Modernity and
   Urban Development. London: Routledge, 2008.
4. Fromherz, Allen J. Qatar: A Modern History. Washington, DC: Georgetown
   University Press, 2012.
5. Jodidio, Philip. Museum of Islamic Art: Doha, Qatar. Munich: Prestel, 2008.
6. Salama, Ashraf M., and Florian Wiedmann. Demystifying Doha: On
   Architecture and Urbanism in an Emerging City. Farnham: Ashgate, 2013.

II. Vernacular Design, Climate & Adaptive Reuse
7. Fathy, Hassan. Architecture for the Poor: An Experiment in Rural Egypt.
   Chicago: University of Chicago Press, 1973.
8. Ragette, Friedrich. Traditional Domestic Architecture of the Arab Region.
   Stuttgart: Axel Menges, 2003.
9. Rudofsky, Bernard. Architecture Without Architects: A Short Introduction
   to Non-Pedigreed Architecture. Albuquerque: University of New Mexico
   Press, 1987.

III. Midwestern American Life, Design & Typography
10. Bringhurst, Robert. The Elements of Typographic Style. 4th ed. Seattle:
    Hartley & Marks, 2012.
11. Cayton, Andrew R. L. Ohio: The History of a People. Columbus: Ohio State
    University Press, 2002.
12. Lupton, Ellen. Thinking with Type: A Critical Guide for Designers,
    Writers, Editors, & Students. 2nd ed. New York: Princeton Architectural
    Press, 2010.
13. Noble, Allen G., and Richard K. Cleek. The Old Barn Book: A Field Guide
    to North American Barns & Other Farm Structures. New Brunswick: Rutgers
    University Press, 1995.

IV. Diaspora, Digital Communities & Cross-Cultural Literature
14. Baym, Nancy K. Personal Connections in the Digital Age. 2nd ed.
    Cambridge: Polity Press, 2015.
15. Gardner, Andrew M. City of Strangers: Gulf Migration and the Indian
    Community in Bahrain. Ithaca: Cornell University Press, 2010.
16. Hall, Edward T. Beyond Culture. New York: Anchor Books, 1976.
17. Osella, Filippo, and Caroline Osella. Social Mobility in Kerala: Modernity
    and Identity in Conflict. London: Pluto Press, 2000.
18. Pamuk, Orhan. Istanbul: Memories and the City. Translated by Maureen
    Freely. New York: Alfred A. Knopf, 2005.
19. Turkle, Sherry. Alone Together: Why We Expect More from Technology and
    Less from Each Other. New York: Basic Books, 2011.
`;

const chaptersData = [];
let bodyChunks = [];

for (const part of PARTS) {
  bodyChunks.push(
    `\n================================================================================\n${part.partTitle.padStart(40 + Math.floor(part.partTitle.length / 2))}\n================================================================================\n`
  );
  for (const chNum of part.chapters) {
    const chText = buildExpandedChapter(chNum);
    const words = chText.trim().split(/\s+/).length;
    chaptersData.push({
      number: chNum,
      part: part.partTitle,
      title: CHAPTER_TITLES[chNum],
      wordCount: words,
      content: chText,
    });
    bodyChunks.push(chText + '\n');
  }
}

const fullManuscript = [
  TITLE_PAGE,
  COPYRIGHT_PAGE,
  TOC,
  ...bodyChunks,
  ABOUT_THE_AUTHOR,
  BIBLIOGRAPHY,
].join('\n');

fs.writeFileSync(path.join(ROOT, 'manuscript.txt'), fullManuscript, 'utf8');
fs.writeFileSync(path.join(ROOT, 'public/manuscript.txt'), fullManuscript, 'utf8');

const totalWords = fullManuscript.trim().split(/\s+/).length;
const bodyWords = chaptersData.reduce((acc, c) => acc + c.wordCount, 0);

fs.mkdirSync(path.join(ROOT, 'public/data'), { recursive: true });
fs.writeFileSync(
  path.join(ROOT, 'public/data/book.json'),
  JSON.stringify(
    {
      title: 'The Long Distance',
      author: 'Walusimbi Leon',
      edition: 'First Edition',
      totalWords,
      bodyWords,
      parts: PARTS,
      frontMatter: {
        titlePage: TITLE_PAGE.trim(),
        copyrightPage: COPYRIGHT_PAGE.trim(),
        tableOfContents: TOC.trim(),
      },
      backMatter: {
        aboutAuthor: ABOUT_THE_AUTHOR.trim(),
        bibliography: BIBLIOGRAPHY.trim(),
      },
      chapters: chaptersData,
    },
    null,
    2
  ),
  'utf8'
);

console.log(`Assembled manuscript.txt successfully!`);
console.log(`Story Body Words: ${bodyWords}`);
console.log(`Total Manuscript Words (incl. Front/Back Matter): ${totalWords}`);
for (const c of chaptersData) {
  console.log(`  Ch ${String(c.number).padStart(2, '0')} (${c.part}): ${c.wordCount} words — ${c.title}`);
}
