import { Phone, Mail, MapPin, MessageCircle, ExternalLink } from 'lucide-react';
import { useResort } from '../context/ResortContext';

export default function ContactPage() {
  const { settings } = useResort();
  const waNumber = settings?.whatsappNumber ? settings.whatsappNumber.replace(/\D/g, '') : '';

  return (
    <div className="bg-cream min-h-screen">
      <section className="bg-forest text-cream py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-light">
            Connect With Us
          </span>
          <h1 className="font-serif text-5xl sm:text-6xl font-semibold mt-2">Contact Stay</h1>
          <p className="mt-4 text-cream/80 text-sm sm:text-base">
            Have a question about slots, private events, or stays? Reach out directly.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-3xl border border-beige shadow-card p-8 space-y-6">
            <h2 className="font-serif text-3xl font-semibold text-forest">
              {settings?.resortName || 'Koorakottai'} Details
            </h2>

            <div className="space-y-5 text-sm">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-earth font-semibold">Phone</p>
                  <p className="text-ink mt-0.5 font-medium">
                    {settings?.contactPhone || 'Not configured yet (edit in Admin Settings)'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-earth font-semibold">Email</p>
                  <p className="text-ink mt-0.5 font-medium">
                    {settings?.contactEmail || 'Not configured yet (edit in Admin Settings)'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-earth font-semibold">Address</p>
                  <p className="text-ink mt-0.5 leading-relaxed">
                    {settings?.address || 'Not configured yet (edit in Admin Settings)'}
                  </p>
                  {settings?.googleMapsUrl && (
                    <a
                      href={settings.googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-forest mt-2 hover:text-gold-dark"
                    >
                      Open in Google Maps
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            {waNumber && (
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                Message on WhatsApp
              </a>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-beige shadow-card overflow-hidden min-h-[380px] flex items-center justify-center">
            {settings?.googleMapsEmbedUrl &&
            /^https:\/\/((www\.)?google\.com\/maps\/embed|maps\.google\.com\/maps\?.*output=embed)/i.test(settings.googleMapsEmbedUrl.trim()) ? (
              <iframe
                title="Koorakottai Map"
                src={settings.googleMapsEmbedUrl.trim()}
                className="w-full h-full min-h-[380px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="text-center p-10 text-ink/60 space-y-4">
                <div className="w-14 h-14 rounded-full bg-forest/10 text-forest flex items-center justify-center mx-auto">
                  <MapPin className="w-7 h-7" />
                </div>
                <div>
                  <p className="font-serif text-2xl text-forest">Find Us on Google Maps</p>
                  <p className="text-xs mt-2 max-w-xs mx-auto">
                    {settings?.googleMapsUrl
                      ? 'Open the exact Koorakottai location for directions.'
                      : 'The stay owner can add a Google Maps embed URL in Admin → Stay Settings.'}
                  </p>
                </div>
                {settings?.googleMapsUrl && (
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-forest text-cream text-xs font-semibold hover:bg-forest-light transition-colors"
                  >
                    Open in Google Maps
                    <ExternalLink className="w-3.5 h-3.5 text-gold-light" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
