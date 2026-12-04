import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Search, Copy, Check, X } from 'lucide-react';

export default function GlossarySection({ glossary = [], subject = '' }) {
  const [isOpen, setIsOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedTerm, setCopiedTerm] = useState(null);

  if (!glossary || glossary.length === 0) {
    return null;
  }

  const query = searchQuery.trim().toLowerCase();
  const filteredGlossary = glossary.filter(
    (item) =>
      item.term.toLowerCase().includes(query) ||
      item.definition.toLowerCase().includes(query)
  );

  const handleCopy = (term, def) => {
    navigator.clipboard.writeText(`${term}: ${def}`);
    setCopiedTerm(term);
    setTimeout(() => setCopiedTerm(null), 2000);
  };

  return (
    <section className="mt-10 border-t border-slate-200/80 pt-8">
      {/* Toggle Header & Instant Search Box */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-none"
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200/60 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-100 transition-colors">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">
                Glosarium Istilah Kunci
              </h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
                {glossary.length} Istilah
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Kosakata teknis penting yang diekstraksi secara otomatis oleh AI
            </p>
          </div>
          <div className="ml-2 p-1 text-slate-400 group-hover:text-slate-600 transition-colors">
            {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </div>
        </button>

        {/* Real-time Search Box */}
        {isOpen && (
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama istilah / definisi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-white border border-slate-200 rounded-xl pl-9 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Glossary Cards Container */}
      {isOpen && (
        <div className="animate-in fade-in duration-200">
          {filteredGlossary.length === 0 ? (
            <div className="text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <p className="text-xs text-slate-500 font-medium">
                Tidak ada istilah yang cocok dengan kata kunci "{searchQuery}".
              </p>
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-indigo-600 hover:underline mt-1 font-semibold cursor-pointer"
              >
                Tampilkan semua istilah ({glossary.length})
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredGlossary.map((item, index) => {
                const isCopied = copiedTerm === item.term;
                return (
                  <div
                    key={index}
                    className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-xs transition-all duration-150 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0"></span>
                          <h4 className="text-sm font-bold text-slate-900 tracking-tight">
                            {item.term}
                          </h4>
                        </div>
                        {/* Copy button */}
                        <button
                          onClick={() => handleCopy(item.term, item.definition)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-all cursor-pointer border shrink-0 ${
                            isCopied
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold shadow-xs'
                              : 'bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 border-slate-200'
                          }`}
                          title="Salin Istilah: Definisi"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-[10px]">Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span className="text-[10px]">Salin</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed pl-3.5 border-l-2 border-indigo-100">
                        {item.definition}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
