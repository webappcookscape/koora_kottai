import { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export default function GalleryLightbox({ images, activeIndex, onClose, onNavigate }) {
  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((activeIndex + 1) % images.length);
      if (e.key === 'ArrowLeft') onNavigate((activeIndex - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [activeIndex, images.length, onClose, onNavigate]);

  if (activeIndex === null || !images[activeIndex]) return null;
  const img = images[activeIndex];

  return (
    <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4">
      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 right-5 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        aria-label="Close lightbox"
      >
        <X className="w-6 h-6" />
      </button>

      <button
        type="button"
        onClick={() => onNavigate((activeIndex - 1 + images.length) % images.length)}
        className="absolute left-4 sm:left-8 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        aria-label="Previous image"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      <div className="max-w-5xl w-full flex flex-col items-center">
        <img
          src={img.imageUrl}
          alt={img.title}
          className="max-h-[75vh] w-auto object-contain rounded-xl shadow-2xl transition-all duration-300"
        />
        <div className="mt-4 text-center max-w-2xl">
          <span className="text-[11px] uppercase tracking-[0.2em] text-gold-light font-semibold">
            {img.category} • {activeIndex + 1} / {images.length}
          </span>
          <h3 className="font-serif text-2xl text-white mt-1">{img.title}</h3>
          {img.caption && <p className="text-sm text-white/75 mt-1">{img.caption}</p>}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onNavigate((activeIndex + 1) % images.length)}
        className="absolute right-4 sm:right-8 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        aria-label="Next image"
      >
        <ChevronRight className="w-6 h-6" />
      </button>
    </div>
  );
}
