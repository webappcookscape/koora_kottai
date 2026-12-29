import { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { useResort } from '../context/ResortContext';
import GalleryLightbox from '../components/GalleryLightbox';

export default function GalleryPage() {
  const { gallery, settings } = useResort();
  const [selectedCat, setSelectedCat] = useState('All');
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const categories = ['All', ...new Set(gallery.map((g) => g.category))];
  const filtered =
    selectedCat === 'All' ? gallery : gallery.filter((g) => g.category === selectedCat);

  return (
    <div className="bg-cream min-h-screen">
      <section className="bg-forest text-cream py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-light">
            Photography
          </span>
          <h1 className="font-serif text-5xl sm:text-6xl font-semibold mt-2">
            {settings?.resortName || 'Koorakottai'} Gallery
          </h1>
          <p className="mt-4 text-cream/80 text-sm sm:text-base">
            Click any photograph to view in full-screen lightbox.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                selectedCat === cat
                  ? 'bg-forest text-cream'
                  : 'bg-white border border-beige text-ink/80 hover:border-forest'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group bg-white rounded-2xl overflow-hidden border border-beige shadow-card text-left"
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <img
                  src={photo.imageUrl}
                  alt={photo.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 right-3 p-2 rounded-full bg-black/45 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-4 h-4" />
                </div>
              </div>
              <div className="p-5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-dark">
                  {photo.category}
                </span>
                <h3 className="font-serif text-2xl font-semibold text-forest mt-1">
                  {photo.title}
                </h3>
                {photo.caption && (
                  <p className="text-xs text-ink/70 mt-1.5 leading-relaxed">{photo.caption}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      </section>

      <GalleryLightbox
        images={filtered}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={(idx) => setLightboxIdx(idx)}
      />
    </div>
  );
}
