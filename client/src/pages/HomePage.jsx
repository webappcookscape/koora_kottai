import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Leaf,
  ShieldCheck,
  Sparkles,
  Sun,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  Maximize2,
  Camera,
  Baby,
  Heart,
  Globe2,
} from 'lucide-react';
import { useResort } from '../context/ResortContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import BookingSearchWidget from '../components/BookingSearchWidget';
import GalleryLightbox from '../components/GalleryLightbox';
import { getFacilityIcon } from '../utils/format';

const SERVICES_AVAILABLE = [
  {
    icon: Camera,
    title: 'Couple Photoshoot',
    desc: 'Romantic indoor and outdoor frames across the thatched house, emerald pool, arched bridge, and warm night lighting.',
  },
  {
    icon: Baby,
    title: 'Children Photoshoot',
    desc: 'Bright, playful setups along lush lawns, white-pebble pathways, and our kid-friendly poolside backdrop.',
  },
  {
    icon: Heart,
    title: 'Couple Stay',
    desc: 'Complete single-stay privacy for two with pool access, steam room, cozy bedroom, and evening barbecue.',
  },
  {
    icon: Globe2,
    title: 'NRI-Friendly Stays',
    desc: 'Thoughtful hospitality and easy online booking tailored for Non-Resident Indians (NRIs) visiting Chennai.',
  },
];

const WHY_CHOOSE = [
  {
    icon: Leaf,
    title: 'Peaceful Atmosphere',
    desc: 'Unwind far from city noise amidst swaying palms, birdsong, and cool natural breezes.',
  },
  {
    icon: Sun,
    title: 'Natural Surroundings',
    desc: 'Curved stone walkways, landscaped gardens, and lotus water features integrated with nature.',
  },
  {
    icon: Sparkles,
    title: 'Unique Architecture',
    desc: 'Traditional thatched-roof cottages crafted with hand-dressed stone and warm timber accents.',
  },
  {
    icon: ShieldCheck,
    title: 'Private Stay Experience',
    desc: 'Single-stay exclusivity tailored for families, intimate gatherings, and tranquil retreats.',
  },
];

export default function HomePage() {
  const { settings, gallery, facilities } = useResort();
  const { openBookingModal } = useCustomerAuth();
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const resortName = settings?.resortName || 'Koorakottai';
  const heroImage =
    gallery.find((g) => g.isHero)?.imageUrl ||
    gallery[0]?.imageUrl ||
    '/uploads/kk-hero-night-pool.jpg';
  const highlights = facilities.filter((f) => f.isHighlight).slice(0, 5);
  const displayFacilities = facilities.slice(0, 8);
  const waNumber = settings?.whatsappNumber ? settings.whatsappNumber.replace(/\D/g, '') : '';

  return (
    <div className="bg-cream">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[78vh] flex items-center justify-center overflow-hidden">
        <img
          src={heroImage}
          alt={resortName}
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-forest-dark/70 via-forest-dark/45 to-forest-dark/80" />

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center pt-10 pb-28">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cream/15 backdrop-blur-md border border-gold/40 text-gold-light text-xs font-semibold uppercase tracking-[0.22em] mb-6">
            <Leaf className="w-3.5 h-3.5" />
            Private Nature Sanctuary
          </span>
          <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-bold text-cream tracking-wide drop-shadow-sm">
            {resortName}
          </h1>
          <p className="font-serif italic text-xl sm:text-2xl text-gold-light mt-3">
            &ldquo;{settings?.tagline || 'Escape the Ordinary. Experience Nature.'}&rdquo;
          </p>
          <p className="mt-5 max-w-2xl mx-auto text-sm sm:text-base text-cream/90 leading-relaxed">
            {settings?.heroSubtitle ||
              'An intimate tropical sanctuary blending natural stone architecture, traditional thatched cottages, serene water features, and lush landscaped gardens.'}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => openBookingModal()}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gold hover:bg-gold-light text-forest-dark font-bold text-sm shadow-lg transition-all"
            >
              Book Your Stay
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-cream/15 hover:bg-cream/25 backdrop-blur-md border border-cream/35 text-cream font-semibold text-sm transition-all"
            >
              Explore Gallery
            </Link>
          </div>
        </div>
      </section>

      {/* 2. PROMINENT BOOKING SEARCH WIDGET (MakeMyTrip-inspired) */}
      <section className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 -mt-20">
        <BookingSearchWidget />
      </section>

      {/* 3. ABOUT KOORAKOTTAI */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
              About {resortName}
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-forest leading-tight">
              {settings?.aboutTitle || 'A Private Sanctuary Crafted by Nature'}
            </h2>
            <p className="text-ink/80 leading-relaxed text-[15px]">
              {settings?.aboutDescription ||
                'Koorakottai is a thoughtfully designed private stay retreat created for those seeking quiet luxury amidst lush tropical greenery. Built with natural stone pathways, warm timber accents, and traditional thatched roofs, every corner invites you to slow down and reconnect with the rhythm of nature.'}
            </p>
            {settings?.architectureNotes && (
              <p className="text-ink/75 leading-relaxed text-sm border-l-2 border-gold pl-4">
                {settings.architectureNotes}
              </p>
            )}
            <div className="pt-2">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:text-gold-dark transition-colors"
              >
                Discover Our Story
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <img
              src={gallery[2]?.imageUrl || '/uploads/kk-cottage-day.jpg'}
              alt="Traditional Cottage"
              className="rounded-2xl shadow-card w-full h-64 sm:h-72 object-cover mt-6"
            />
            <img
              src={gallery[1]?.imageUrl || '/uploads/kk-pool-day-aerial.jpg'}
              alt="Emerald Pool & Bridge"
              className="rounded-2xl shadow-card w-full h-64 sm:h-72 object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4. RESORT HIGHLIGHTS */}
      {highlights.length > 0 && (
        <section className="bg-beige/45 border-y border-beige py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
                Signature Spaces
              </span>
              <h2 className="font-serif text-4xl font-semibold text-forest mt-2">
                Stay Highlights
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {highlights.map((item) => {
                const Icon = getFacilityIcon(item.icon);
                return (
                  <div
                    key={item.id}
                    className="bg-cream rounded-2xl p-6 border border-beige shadow-card hover:-translate-y-1 transition-all text-center"
                  >
                    <div className="w-12 h-12 mx-auto rounded-xl bg-forest/10 text-forest flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-forest">{item.name}</h3>
                    <p className="text-xs text-ink/70 mt-2 leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 4B. SERVICES AVAILABLE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-4">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
            Curated For You
          </span>
          <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-forest mt-2">
            Services Available
          </h2>
          <p className="text-sm text-ink/70 mt-2">
            Exclusive single-stay booking tailored for memorable shoots, private escapes, and visiting families.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SERVICES_AVAILABLE.map((svc) => {
            const Icon = svc.icon;
            return (
              <div
                key={svc.title}
                className="bg-white rounded-2xl p-6 border border-beige shadow-card flex flex-col justify-between hover:border-gold/60 transition-all"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-forest text-gold-light flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-forest">{svc.title}</h3>
                  <p className="text-xs text-ink/75 mt-2 leading-relaxed">{svc.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openBookingModal()}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:text-gold-dark transition-colors"
                >
                  Book Now
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. IMAGE GALLERY (ALL 6 PHOTOS + LIGHTBOX) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
              Visual Journey
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-forest mt-1">
              Moments at {resortName}
            </h2>
          </div>
          <Link
            to="/gallery"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:text-gold-dark"
          >
            View Full Gallery
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {gallery.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIdx(index)}
              className="group relative overflow-hidden rounded-2xl aspect-[4/3] bg-beige text-left shadow-card"
            >
              <img
                src={photo.imageUrl}
                alt={photo.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-85 group-hover:opacity-100 transition-opacity" />
              <div className="absolute top-3 right-3 p-2 rounded-full bg-black/35 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 className="w-4 h-4" />
              </div>
              <div className="absolute bottom-4 left-4 right-4">
                <span className="text-[10px] uppercase tracking-[0.2em] text-gold-light font-semibold">
                  {photo.category}
                </span>
                <p className="font-serif text-xl text-white font-medium mt-0.5 leading-snug">
                  {photo.title}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 6. FACILITIES & AMENITIES */}
      <section className="bg-forest text-cream py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-light">
              Comfort Meets Nature
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-cream mt-2">
              Facilities & Amenities
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {displayFacilities.map((f) => {
              const Icon = getFacilityIcon(f.icon);
              return (
                <div
                  key={f.id}
                  className="p-6 rounded-2xl bg-forest-light/60 border border-cream/10 hover:border-gold/40 transition-colors"
                >
                  <Icon className="w-6 h-6 text-gold-light mb-3" />
                  <h3 className="font-serif text-2xl text-cream font-medium">{f.name}</h3>
                  <p className="text-xs text-cream/75 mt-2 leading-relaxed">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. WHY CHOOSE KOORAKOTTAI */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
            The {resortName} Promise
          </span>
          <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-forest mt-2">
            Why Choose {resortName}?
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {WHY_CHOOSE.map((w) => {
            const Icon = w.icon;
            return (
              <div key={w.title} className="bg-white rounded-2xl p-7 border border-beige shadow-card">
                <div className="w-11 h-11 rounded-full bg-gold/15 text-earth flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-2xl font-semibold text-forest">{w.title}</h3>
                <p className="text-sm text-ink/75 mt-2 leading-relaxed">{w.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. CALL TO ACTION */}
      <section className="relative py-20 overflow-hidden bg-earth-dark text-cream">
        <img
          src={gallery[4]?.imageUrl || heroImage}
          alt="Reserve your escape"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="relative max-w-3xl mx-auto px-4 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-light">
            Plan Your Escape
          </span>
          <h2 className="font-serif text-4xl sm:text-5xl font-semibold mt-2">
            Ready to Experience Tranquility?
          </h2>
          <p className="text-sm sm:text-base text-cream/85 mt-4 leading-relaxed">
            Check real-time slot availability, view transparent pricing, and reserve your private
            day retreat or heritage stay in minutes.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/availability"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gold hover:bg-gold-light text-forest-dark font-bold text-sm shadow-lg"
            >
              Check Live Availability
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full border border-cream/40 text-cream hover:bg-cream/10 font-semibold text-sm"
            >
              Contact Stay
            </Link>
          </div>
        </div>
      </section>

      {/* 9. CONTACT PREVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white rounded-3xl border border-beige shadow-card p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
              Get In Touch
            </span>
            <h2 className="font-serif text-4xl font-semibold text-forest mt-1">
              We&apos;d Love to Welcome You
            </h2>
            <div className="mt-6 space-y-4 text-sm text-ink/80">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-forest mt-1 shrink-0" />
                <span>{settings?.contactPhone || 'Phone number editable via Admin Settings'}</span>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-forest mt-1 shrink-0" />
                <span>{settings?.contactEmail || 'Email address editable via Admin Settings'}</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-forest mt-1 shrink-0" />
                <span>{settings?.address || 'Stay address editable via Admin Settings'}</span>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              {waNumber && (
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp
                </a>
              )}
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-forest text-forest text-sm font-semibold hover:bg-forest hover:text-cream transition-colors"
              >
                Full Contact Details
              </Link>
            </div>
          </div>

          <div className="h-64 rounded-2xl overflow-hidden bg-cream border border-beige-dark flex items-center justify-center">
            {settings?.googleMapsEmbedUrl &&
            /^https:\/\/((www\.)?google\.com\/maps\/embed|maps\.google\.com\/maps\?.*output=embed)/i.test(settings.googleMapsEmbedUrl.trim()) ? (
              <iframe
                title="Stay Location"
                src={settings.googleMapsEmbedUrl.trim()}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="text-center p-6 text-ink/70 space-y-3">
                <div className="w-12 h-12 rounded-full bg-forest/10 text-forest flex items-center justify-center mx-auto">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-serif text-2xl font-semibold text-forest">Koorakottai Location</p>
                  <p className="text-xs mt-1 text-ink/65">
                    {settings?.googleMapsUrl
                      ? 'Tap below to get directions directly in Google Maps.'
                      : 'Configure the Google Maps link from Admin Settings.'}
                  </p>
                </div>
                {settings?.googleMapsUrl && (
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest text-cream text-xs font-semibold hover:bg-forest-light transition-colors shadow-sm"
                  >
                    Open in Google Maps
                    <ArrowRight className="w-3.5 h-3.5 text-gold-light" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <GalleryLightbox
        images={gallery}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={(idx) => setLightboxIdx(idx)}
      />
    </div>
  );
}
