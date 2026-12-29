import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useResort } from '../context/ResortContext';

export default function AboutPage() {
  const { settings, gallery } = useResort();
  const resortName = settings?.resortName || 'Koorakottai';

  return (
    <div className="bg-cream">
      <section className="bg-forest text-cream py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-light">
            Our Story
          </span>
          <h1 className="font-serif text-5xl sm:text-6xl font-semibold mt-2">
            About {resortName}
          </h1>
          <p className="mt-4 text-cream/85 max-w-2xl mx-auto text-base leading-relaxed">
            {settings?.tagline || 'Escape the Ordinary. Experience Nature.'}
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-4">
            <h2 className="font-serif text-4xl font-semibold text-forest">
              {settings?.aboutTitle || 'A Private Sanctuary Crafted by Nature'}
            </h2>
            <p className="text-ink/80 leading-relaxed">{settings?.aboutDescription}</p>
            <p className="text-ink/75 leading-relaxed">{settings?.experienceNotes}</p>
          </div>
          <img
            src={gallery[1]?.imageUrl || '/uploads/koorakottai-cottage.jpg'}
            alt={resortName}
            className="rounded-3xl shadow-soft w-full h-80 object-cover"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <img
            src={gallery[3]?.imageUrl || gallery[0]?.imageUrl}
            alt="Architecture & Water Features"
            className="rounded-3xl shadow-soft w-full h-80 object-cover order-2 lg:order-1"
          />
          <div className="space-y-4 order-1 lg:order-2">
            <h2 className="font-serif text-4xl font-semibold text-forest">
              Architecture & Surroundings
            </h2>
            <p className="text-ink/80 leading-relaxed">{settings?.architectureNotes}</p>
            <div className="pt-2">
              <Link
                to="/availability"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light"
              >
                Plan Your Visit
                <ArrowRight className="w-4 h-4 text-gold-light" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
