import React, {useEffect, useMemo, useState} from 'react';
import {
  Book,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Library,
  Menu,
  Moon,
  Package,
  Search,
  Sun,
  User,
  X,
} from 'lucide-react';

interface PartDef {
  partTitle: string;
  chapters: number[];
}

interface ChapterDef {
  number: number;
  part: string;
  title: string;
  wordCount: number;
  content: string;
}

interface BookPayload {
  title: string;
  author: string;
  edition: string;
  totalWords: number;
  bodyWords: number;
  parts: PartDef[];
  frontMatter: {
    titlePage: string;
    copyrightPage: string;
    tableOfContents: string;
  };
  backMatter: {
    aboutAuthor: string;
    bibliography: string;
  };
  chapters: ChapterDef[];
}

interface KdpSpecs {
  interiorPages: number;
  trimSize: string;
  paperType: string;
  margins: string;
  spineWidthIn: number;
  fullWrapWidthIn: number;
  fullWrapHeightIn: number;
}

type ViewSection =
  | {kind: 'overview'}
  | {kind: 'front'; key: 'copyrightPage' | 'tableOfContents'}
  | {kind: 'chapter'; number: number}
  | {kind: 'back'; key: 'aboutAuthor' | 'bibliography'};

export default function App() {
  const [book, setBook] = useState<BookPayload | null>(null);
  const [kdp, setKdp] = useState<KdpSpecs | null>(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<ViewSection>({kind: 'overview'});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paperMode, setPaperMode] = useState(false);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/data/book.json').then((r) => r.json()),
      fetch('/data/kdp.json')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([bookData, kdpData]: [BookPayload, KdpSpecs | null]) => {
        if (active) {
          setBook(bookData);
          setKdp(kdpData);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeChapter = useMemo(() => {
    if (!book || section.kind !== 'chapter') return null;
    return book.chapters.find((c) => c.number === section.number) ?? null;
  }, [book, section]);

  const filteredChapters = useMemo(() => {
    if (!book) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return book.chapters;
    return book.chapters.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.part.toLowerCase().includes(q) ||
        c.content.toLowerCase().includes(q)
    );
  }, [book, searchQuery]);

  const selectSection = (next: ViewSection) => {
    setSection(next);
    setSidebarOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  if (loading || !book) {
    return (
      <div className="min-h-screen bg-[#0c111d] text-[#f4efe6] flex items-center justify-center font-sans">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-[#d4af63]/30 border-t-[#d4af63] rounded-full animate-spin mx-auto" />
          <p className="text-sm tracking-widest uppercase text-[#d4af63]/80">
            Loading Manuscript
          </p>
        </div>
      </div>
    );
  }

  const proseSizeClass =
    fontSize === 'sm'
      ? 'text-[16px] leading-[1.85]'
      : fontSize === 'lg'
        ? 'text-[20px] leading-[1.95]'
        : 'text-[18px] leading-[1.9]';

  const surfaceBg = paperMode
    ? 'bg-[#f7f2e8] text-[#1f1b16]'
    : 'bg-[#0e1422] text-[#ede7dc]';
  const cardBg = paperMode
    ? 'bg-[#efe8da] border-[#dcd2be]'
    : 'bg-[#141c2e] border-[#24304a]';
  const mutedText = paperMode ? 'text-[#63594a]' : 'text-[#9aa7c2]';
  const accentText = paperMode ? 'text-[#8c6419]' : 'text-[#d8b467]';

  const renderParagraphs = (text: string) => {
    const blocks = text.split(/\n\n+/);
    return blocks.map((block, idx) => {
      const trimmed = block.trim();
      if (!trimmed) return null;
      if (trimmed === '---') {
        return (
          <div
            key={idx}
            className="my-10 flex items-center justify-center gap-3 opacity-50"
          >
            <span className="h-px w-12 bg-current" />
            <span className="text-xs tracking-[0.35em]">✦</span>
            <span className="h-px w-12 bg-current" />
          </div>
        );
      }
      if (/^Chapter\s+\d+:/i.test(trimmed)) {
        return (
          <h1
            key={idx}
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight mb-8 leading-tight"
          >
            {trimmed}
          </h1>
        );
      }
      return (
        <p key={idx} className={`font-serif-body mb-6 ${proseSizeClass}`}>
          {trimmed}
        </p>
      );
    });
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${surfaceBg}`}>
      {/* Top Navigation Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          paperMode
            ? 'bg-[#f7f2e8]/90 border-[#dcd2be]'
            : 'bg-[#0c111d]/90 border-[#1f2940]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`lg:hidden p-2 rounded-lg border ${cardBg}`}
              aria-label="Toggle table of contents"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <button
              type="button"
              onClick={() => selectSection({kind: 'overview'})}
              className="text-left min-w-0 group"
            >
              <div className="font-display text-xl sm:text-2xl font-semibold tracking-wide truncate group-hover:opacity-80">
                {book.title}
              </div>
              <div className={`text-xs truncate ${mutedText}`}>
                {book.author} · {book.totalWords.toLocaleString()} words
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center border rounded-lg overflow-hidden text-xs font-medium border-current/15">
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-2.5 py-1.5 uppercase transition ${
                    fontSize === sz
                      ? paperMode
                        ? 'bg-[#8c6419] text-white'
                        : 'bg-[#d8b467] text-[#0c111d]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPaperMode((v) => !v)}
              className={`p-2 rounded-lg border transition ${cardBg}`}
              title={paperMode ? 'Switch to twilight mode' : 'Switch to warm paper mode'}
              aria-label="Toggle reading theme"
            >
              {paperMode ? <Moon size={17} /> : <Sun size={17} />}
            </button>

            <a
              href="/manuscript.txt"
              download="manuscript.txt"
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold tracking-wide transition ${
                paperMode
                  ? 'bg-[#8c6419] text-white hover:bg-[#755213]'
                  : 'bg-[#d8b467] text-[#0c111d] hover:bg-[#e3c37d]'
              }`}
            >
              <Download size={15} />
              <span className="hidden sm:inline">manuscript.txt</span>
            </a>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto flex relative">
        {/* Sidebar Table of Contents */}
        <aside
          className={`fixed lg:sticky top-16 left-0 z-20 h-[calc(100vh-4rem)] w-80 shrink-0 border-r overflow-y-auto transition-transform duration-200 ${
            paperMode
              ? 'bg-[#f3ece0] border-[#dcd2be]'
              : 'bg-[#0b101b] border-[#1f2940]'
          } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        >
          <div className="p-4 space-y-5">
            <div className="relative">
              <Search
                size={15}
                className={`absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter chapters or text..."
                className={`w-full pl-9 pr-3 py-2 text-xs rounded-lg border outline-none transition ${
                  paperMode
                    ? 'bg-white border-[#d6cbb5] text-[#1f1b16] focus:border-[#8c6419]'
                    : 'bg-[#131b2c] border-[#26334d] text-[#ede7dc] focus:border-[#d8b467]'
                }`}
              />
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => selectSection({kind: 'overview'})}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition ${
                  section.kind === 'overview'
                    ? paperMode
                      ? 'bg-[#8c6419]/15 text-[#8c6419]'
                      : 'bg-[#d8b467]/15 text-[#d8b467]'
                    : 'hover:bg-current/5'
                }`}
              >
                <BookOpen size={15} />
                Edition Overview &amp; Cover
              </button>
              <button
                type="button"
                onClick={() => selectSection({kind: 'front', key: 'copyrightPage'})}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition ${
                  section.kind === 'front' && section.key === 'copyrightPage'
                    ? paperMode
                      ? 'bg-[#8c6419]/15 text-[#8c6419]'
                      : 'bg-[#d8b467]/15 text-[#d8b467]'
                    : 'hover:bg-current/5'
                }`}
              >
                <FileText size={15} />
                Copyright &amp; Non-Affiliation
              </button>
              <button
                type="button"
                onClick={() => selectSection({kind: 'front', key: 'tableOfContents'})}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition ${
                  section.kind === 'front' && section.key === 'tableOfContents'
                    ? paperMode
                      ? 'bg-[#8c6419]/15 text-[#8c6419]'
                      : 'bg-[#d8b467]/15 text-[#d8b467]'
                    : 'hover:bg-current/5'
                }`}
              >
                <Library size={15} />
                Table of Contents
              </button>
            </div>

            <div className="space-y-4">
              {book.parts.map((part) => {
                const partChapters = filteredChapters.filter((c) =>
                  part.chapters.includes(c.number)
                );
                if (partChapters.length === 0) return null;
                return (
                  <div key={part.partTitle}>
                    <div
                      className={`px-3 mb-1.5 text-[11px] font-semibold tracking-wider uppercase ${accentText}`}
                    >
                      {part.partTitle}
                    </div>
                    <div className="space-y-0.5">
                      {partChapters.map((ch) => {
                        const isActive =
                          section.kind === 'chapter' &&
                          section.number === ch.number;
                        return (
                          <button
                            key={ch.number}
                            type="button"
                            onClick={() =>
                              selectSection({kind: 'chapter', number: ch.number})
                            }
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs transition flex items-baseline justify-between gap-2 ${
                              isActive
                                ? paperMode
                                  ? 'bg-[#8c6419] text-white font-medium'
                                  : 'bg-[#d8b467] text-[#0c111d] font-medium'
                                : 'hover:bg-current/5'
                            }`}
                          >
                            <span className="truncate">{ch.title}</span>
                            <span
                              className={`text-[10px] shrink-0 ${
                                isActive ? 'opacity-85' : mutedText
                              }`}
                            >
                              {ch.wordCount.toLocaleString()}w
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-current/10 space-y-1">
              <div
                className={`px-3 mb-1.5 text-[11px] font-semibold tracking-wider uppercase ${accentText}`}
              >
                Back Matter
              </div>
              <button
                type="button"
                onClick={() => selectSection({kind: 'back', key: 'aboutAuthor'})}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition ${
                  section.kind === 'back' && section.key === 'aboutAuthor'
                    ? paperMode
                      ? 'bg-[#8c6419]/15 text-[#8c6419]'
                      : 'bg-[#d8b467]/15 text-[#d8b467]'
                    : 'hover:bg-current/5'
                }`}
              >
                <User size={15} />
                About the Author
              </button>
              <button
                type="button"
                onClick={() => selectSection({kind: 'back', key: 'bibliography'})}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition ${
                  section.kind === 'back' && section.key === 'bibliography'
                    ? paperMode
                      ? 'bg-[#8c6419]/15 text-[#8c6419]'
                      : 'bg-[#d8b467]/15 text-[#d8b467]'
                    : 'hover:bg-current/5'
                }`}
              >
                <Library size={15} />
                Consolidated Bibliography
              </button>
            </div>
          </div>
        </aside>

        {/* Main Reader Canvas */}
        <main className="flex-1 min-w-0 px-5 sm:px-10 lg:px-16 py-10 max-w-4xl mx-auto">
          {section.kind === 'overview' && (
            <div className="space-y-10">
              <div className="grid md:grid-cols-[290px_1fr] gap-8 items-start">
                <div className="space-y-4">
                  <div className="rounded-xl overflow-hidden shadow-2xl border border-white/10">
                    <img
                      src="/src/assets/images/marketing_cover_1796658682993.jpg"
                      alt="The Long Distance by Walusimbi Leon — Marketing Cover"
                      referrerPolicy="no-referrer"
                      className="w-full h-auto block"
                    />
                  </div>
                  <a
                    href="/Marketing%20cover.jpg"
                    download="Marketing cover.jpg"
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border transition ${cardBg} hover:opacity-90`}
                  >
                    <ImageIcon size={15} />
                    Download Marketing cover.jpg
                  </a>
                </div>

                <div className="space-y-6">
                  <div>
                    <p
                      className={`text-xs font-semibold tracking-[0.22em] uppercase mb-2 ${accentText}`}
                    >
                      {book.edition} · Complete Expanded Manuscript
                    </p>
                    <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-tight">
                      {book.title}
                    </h1>
                    <p className={`text-lg mt-2 ${mutedText}`}>
                      By <span className="font-medium text-current">{book.author}</span>
                    </p>
                  </div>

                  <p className={`font-serif-body text-base leading-relaxed ${mutedText}`}>
                    A cross-continental novel beginning inside a late-night voice chat room
                    between an Ohio graphic design student and an heir to a Doha real
                    estate empire—expanded across six parts and twenty-one chapters from its
                    playful midnight proposal through reckoning, arrival, and the architecture
                    of a shared life.
                  </p>

                  <div className="grid grid-cols-3 gap-3">
                    <div className={`p-4 rounded-xl border ${cardBg}`}>
                      <div className={`text-2xl font-display font-semibold ${accentText}`}>
                        {book.totalWords.toLocaleString()}
                      </div>
                      <div className={`text-xs mt-1 ${mutedText}`}>Total Words</div>
                    </div>
                    <div className={`p-4 rounded-xl border ${cardBg}`}>
                      <div className={`text-2xl font-display font-semibold ${accentText}`}>
                        {book.parts.length} Parts
                      </div>
                      <div className={`text-xs mt-1 ${mutedText}`}>
                        {book.chapters.length} Chapters
                      </div>
                    </div>
                    <div className={`p-4 rounded-xl border ${cardBg}`}>
                      <div className={`text-2xl font-display font-semibold ${accentText}`}>
                        CC BY-ND
                      </div>
                      <div className={`text-xs mt-1 ${mutedText}`}>4.0 License</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => selectSection({kind: 'chapter', number: 1})}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition ${
                        paperMode
                          ? 'bg-[#8c6419] text-white hover:bg-[#755213]'
                          : 'bg-[#d8b467] text-[#0c111d] hover:bg-[#e3c37d]'
                      }`}
                    >
                      <BookOpen size={16} />
                      Start Reading Chapter 1
                    </button>
                    <a
                      href="/manuscript.txt"
                      download="manuscript.txt"
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border transition ${cardBg}`}
                    >
                      <Download size={16} />
                      Download Full manuscript.txt
                    </a>
                  </div>
                </div>
              </div>

              {/* Amazon KDP Publishing Package */}
              <div className="space-y-4 pt-6 border-t border-current/10">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl font-semibold flex items-center gap-2.5">
                    <Package size={20} className={accentText} />
                    Amazon KDP Publishing Package
                  </h2>
                  {kdp && (
                    <span className={`text-xs ${mutedText}`}>
                      {kdp.trimSize} · {kdp.interiorPages} pages (&lt; 828) · Spine{' '}
                      {kdp.spineWidthIn.toFixed(4)} in
                    </span>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {/* eBook Folder */}
                  <div className={`p-5 rounded-xl border space-y-3 ${cardBg}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-semibold tracking-wider uppercase ${accentText}`}>
                        Amazon KDP / eBook
                      </span>
                      <Book size={15} className={mutedText} />
                    </div>
                    <p className={`text-xs leading-relaxed ${mutedText}`}>
                      Kindle-ready EPUB 3 manuscript with Marketing cover.jpg embedded inside as the cover image.
                    </p>
                    <div className="flex flex-col gap-2 pt-1">
                      <a
                        href="/Amazon%20KDP/eBook/The%20Long%20Distance.epub"
                        download="The Long Distance.epub"
                        className={`inline-flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                          paperMode
                            ? 'bg-[#8c6419] text-white hover:bg-[#755213]'
                            : 'bg-[#d8b467] text-[#0c111d] hover:bg-[#e3c37d]'
                        }`}
                      >
                        <span>The Long Distance.epub</span>
                        <Download size={14} />
                      </a>
                      <a
                        href="/Amazon%20KDP/eBook/Marketing%20cover.jpg"
                        download="Marketing cover.jpg"
                        className="inline-flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium border border-current/15 hover:bg-current/5 transition"
                      >
                        <span>Marketing cover.jpg</span>
                        <Download size={14} />
                      </a>
                    </div>
                  </div>

                  {/* Paperback Folder */}
                  <div className={`p-5 rounded-xl border space-y-3 ${cardBg}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-semibold tracking-wider uppercase ${accentText}`}>
                        Amazon KDP / paperback
                      </span>
                      <FileText size={15} className={mutedText} />
                    </div>
                    <p className={`text-xs leading-relaxed ${mutedText}`}>
                      {kdp
                        ? `6 × 9 in interior (${kdp.interiorPages} pages, no cover inside) + matching ${kdp.fullWrapWidthIn.toFixed(2)} × ${kdp.fullWrapHeightIn.toFixed(2)} in full-wrap cover with clear bottom-right barcode space.`
                        : '6 × 9 in KDP paperback interior PDF + matching full-wrap cover PDF with clear barcode space.'}
                    </p>
                    <div className="flex flex-col gap-2 pt-1">
                      <a
                        href="/Amazon%20KDP/paperback/The%20Long%20Distance.pdf"
                        download="The Long Distance.pdf"
                        className={`inline-flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                          paperMode
                            ? 'bg-[#8c6419] text-white hover:bg-[#755213]'
                            : 'bg-[#d8b467] text-[#0c111d] hover:bg-[#e3c37d]'
                        }`}
                      >
                        <span>The Long Distance.pdf (Interior)</span>
                        <Download size={14} />
                      </a>
                      <a
                        href="/Amazon%20KDP/paperback/The%20Long%20Distance%20-%20Full%20Wrap%20Cover.pdf"
                        download="The Long Distance - Full Wrap Cover.pdf"
                        className="inline-flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium border border-current/15 hover:bg-current/5 transition"
                      >
                        <span>Full Wrap Cover.pdf (Front/Spine/Back)</span>
                        <Download size={14} />
                      </a>
                    </div>
                  </div>
                </div>

                <a
                  href="/Amazon%20KDP/Amazon%20KDP%20metadata.txt"
                  download="Amazon KDP metadata.txt"
                  className={`w-full inline-flex items-center justify-between px-4 py-3 rounded-xl text-xs font-medium border transition ${cardBg} hover:opacity-90`}
                >
                  <span>Amazon KDP metadata.txt (Title, Description, Categories, 7 Keywords, Dimensions)</span>
                  <Download size={15} />
                </a>
              </div>

              {/* Part & Chapter Index */}
              <div className="space-y-6 pt-6 border-t border-current/10">
                <h2 className="font-display text-2xl font-semibold">
                  Parts &amp; Chapters Breakdown
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {book.parts.map((part) => {
                    const chs = book.chapters.filter((c) =>
                      part.chapters.includes(c.number)
                    );
                    const partWords = chs.reduce((sum, c) => sum + c.wordCount, 0);
                    return (
                      <div key={part.partTitle} className={`p-5 rounded-xl border ${cardBg}`}>
                        <div className="flex items-baseline justify-between gap-2 mb-3">
                          <h3 className={`text-xs font-semibold tracking-wider uppercase ${accentText}`}>
                            {part.partTitle}
                          </h3>
                          <span className={`text-xs ${mutedText}`}>
                            {partWords.toLocaleString()} words
                          </span>
                        </div>
                        <ul className="space-y-1.5">
                          {chs.map((c) => (
                            <li key={c.number}>
                              <button
                                type="button"
                                onClick={() =>
                                  selectSection({kind: 'chapter', number: c.number})
                                }
                                className="w-full text-left text-sm hover:underline flex items-baseline justify-between gap-3 py-0.5"
                              >
                                <span className="truncate">{c.title}</span>
                                <span className={`text-xs shrink-0 ${mutedText}`}>
                                  {c.wordCount.toLocaleString()}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {section.kind === 'front' && (
            <article className="max-w-2xl mx-auto space-y-6">
              <div className={`text-xs uppercase tracking-[0.2em] font-semibold ${accentText}`}>
                Front Matter
              </div>
              <pre
                className={`whitespace-pre-wrap font-serif-body text-sm sm:text-base leading-relaxed p-6 sm:p-8 rounded-xl border ${cardBg}`}
              >
                {book.frontMatter[section.key]}
              </pre>
            </article>
          )}

          {section.kind === 'back' && (
            <article className="max-w-2xl mx-auto space-y-6">
              <div className={`text-xs uppercase tracking-[0.2em] font-semibold ${accentText}`}>
                Back Matter
              </div>
              <pre
                className={`whitespace-pre-wrap font-serif-body text-sm sm:text-base leading-relaxed p-6 sm:p-8 rounded-xl border ${cardBg}`}
              >
                {book.backMatter[section.key]}
              </pre>
              {section.key === 'aboutAuthor' && (
                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href="https://amazon.com/author/walusimbileon"
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs border ${cardBg}`}
                  >
                    Amazon Author Page <ExternalLink size={13} />
                  </a>
                  <a
                    href="https://github.com/Walusimbi-Leon"
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs border ${cardBg}`}
                  >
                    GitHub <ExternalLink size={13} />
                  </a>
                  <a
                    href="https://linkedin.com/in/walusimbileon"
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs border ${cardBg}`}
                  >
                    LinkedIn <ExternalLink size={13} />
                  </a>
                </div>
              )}
            </article>
          )}

          {section.kind === 'chapter' && activeChapter && (
            <article className="max-w-2xl mx-auto">
              <div className="mb-6 flex items-center justify-between gap-4">
                <span className={`text-xs font-semibold tracking-[0.2em] uppercase ${accentText}`}>
                  {activeChapter.part}
                </span>
                <span className={`text-xs ${mutedText}`}>
                  {activeChapter.wordCount.toLocaleString()} words
                </span>
              </div>

              <div>{renderParagraphs(activeChapter.content)}</div>

              <div className="mt-14 pt-6 border-t border-current/15 flex items-center justify-between gap-4">
                {activeChapter.number > 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      selectSection({kind: 'chapter', number: activeChapter.number - 1})
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium border transition ${cardBg}`}
                  >
                    <ChevronLeft size={15} />
                    Previous Chapter
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      selectSection({kind: 'front', key: 'tableOfContents'})
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium border transition ${cardBg}`}
                  >
                    <ChevronLeft size={15} />
                    Table of Contents
                  </button>
                )}

                {activeChapter.number < book.chapters.length ? (
                  <button
                    type="button"
                    onClick={() =>
                      selectSection({kind: 'chapter', number: activeChapter.number + 1})
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition ${
                      paperMode
                        ? 'bg-[#8c6419] text-white hover:bg-[#755213]'
                        : 'bg-[#d8b467] text-[#0c111d] hover:bg-[#e3c37d]'
                    }`}
                  >
                    Next Chapter
                    <ChevronRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      selectSection({kind: 'back', key: 'aboutAuthor'})
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition ${
                      paperMode
                        ? 'bg-[#8c6419] text-white hover:bg-[#755213]'
                        : 'bg-[#d8b467] text-[#0c111d] hover:bg-[#e3c37d]'
                    }`}
                  >
                    About the Author
                    <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </article>
          )}
        </main>
      </div>
    </div>
  );
}
