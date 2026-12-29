import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useResort } from '../context/ResortContext';
import { getFacilityIcon } from '../utils/format';

export default function FacilitiesPage() {
  const { facilities, settings } = useResort();

  return (
    <div className="bg-cream min-h-screen">
      <section className="bg-forest text-cream py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-light">
            Curated Comfort
          </span>
          <h1 className="font-serif text-5xl sm:text-6xl font-semibold mt-2">
            Facilities & Amenities
          </h1>
          <p className="mt-4 text-cream/80 max-w-xl mx-auto text-sm sm:text-base">
            Everything thoughtfully prepared at {settings?.resortName || 'Koorakottai'} for a
            relaxing, private, and restorative stay.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {facilities.map((item) => {
            const Icon = getFacilityIcon(item.icon);
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-7 border border-beige shadow-card hover:border-gold/50 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-forest/10 text-forest flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-dark">
                  {item.category}
                </span>
                <h3 className="font-serif text-2xl font-semibold text-forest mt-1">{item.name}</h3>
                <p className="text-sm text-ink/75 mt-2 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-14 text-center">
          <Link
            to="/availability"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light shadow-sm"
          >
            Check Available Dates
            <ArrowRight className="w-4 h-4 text-gold-light" />
          </Link>
        </div>
      </section>
    </div>
  );
}
