import { Link } from 'react-router-dom';
import { Leaf, Phone, Mail, MapPin, MessageCircle, Instagram, Facebook, Youtube } from 'lucide-react';
import { useResort } from '../context/ResortContext';

export default function Footer() {
  const { settings } = useResort();
  const resortName = settings?.resortName || 'Koorakottai';
  const waNumber = settings?.whatsappNumber ? settings.whatsappNumber.replace(/\D/g, '') : '';

  return (
    <footer className="bg-forest-dark text-cream/90 border-t border-forest-muted/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-gold/20 border border-gold/40 flex items-center justify-center text-gold-light">
                <Leaf className="w-4 h-4" />
              </div>
              <span className="font-serif text-2xl font-semibold tracking-wider text-cream">
                {resortName}
              </span>
            </div>
            <p className="text-sm text-cream/70 leading-relaxed">
              {settings?.tagline || 'Escape the Ordinary. Experience Nature.'}
            </p>
            <div className="flex items-center gap-3 pt-1">
              {settings?.instagramUrl && (
                <a href={settings.instagramUrl} target="_blank" rel="noreferrer" className="p-2 rounded-full bg-cream/10 hover:bg-gold/30 transition-colors" aria-label="Instagram">
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {settings?.facebookUrl && (
                <a href={settings.facebookUrl} target="_blank" rel="noreferrer" className="p-2 rounded-full bg-cream/10 hover:bg-gold/30 transition-colors" aria-label="Facebook">
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {settings?.youtubeUrl && (
                <a href={settings.youtubeUrl} target="_blank" rel="noreferrer" className="p-2 rounded-full bg-cream/10 hover:bg-gold/30 transition-colors" aria-label="YouTube">
                  <Youtube className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-gold-light font-semibold text-xs uppercase tracking-[0.18em] mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm text-cream/75">
              <li><Link to="/" className="hover:text-gold-light transition-colors">Home</Link></li>
              <li><Link to="/about" className="hover:text-gold-light transition-colors">About Us</Link></li>
              <li><Link to="/facilities" className="hover:text-gold-light transition-colors">Facilities & Amenities</Link></li>
              <li><Link to="/gallery" className="hover:text-gold-light transition-colors">Photo Gallery</Link></li>
              <li><Link to="/availability" className="hover:text-gold-light transition-colors">Check Availability</Link></li>
              <li><Link to="/my-booking" className="hover:text-gold-light transition-colors">My Booking</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h4 className="text-gold-light font-semibold text-xs uppercase tracking-[0.18em] mb-4">
              Policies & Info
            </h4>
            <ul className="space-y-2.5 text-sm text-cream/75">
              <li><Link to="/terms" className="hover:text-gold-light transition-colors">Terms & Conditions</Link></li>
              <li><Link to="/cancellation-policy" className="hover:text-gold-light transition-colors">Cancellation Policy</Link></li>
              <li><Link to="/privacy" className="hover:text-gold-light transition-colors">Privacy Policy</Link></li>
              <li><Link to="/contact" className="hover:text-gold-light transition-colors">Contact Us</Link></li>
              <li><Link to="/admin/login" className="text-cream/45 hover:text-gold-light transition-colors">Owner Admin Portal</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-gold-light font-semibold text-xs uppercase tracking-[0.18em] mb-4">
              Reach Us
            </h4>
            <div className="space-y-3 text-sm text-cream/75">
              {settings?.contactPhone ? (
                <a href={`tel:${settings.contactPhone}`} className="flex items-start gap-2.5 hover:text-gold-light">
                  <Phone className="w-4 h-4 mt-0.5 text-gold-light shrink-0" />
                  <span>{settings.contactPhone}</span>
                </a>
              ) : (
                <p className="flex items-start gap-2.5 text-cream/50 text-xs italic">
                  <Phone className="w-4 h-4 mt-0.5 shrink-0" />
                  Phone configurable in Admin Settings
                </p>
              )}
              {settings?.contactEmail ? (
                <a href={`mailto:${settings.contactEmail}`} className="flex items-start gap-2.5 hover:text-gold-light">
                  <Mail className="w-4 h-4 mt-0.5 text-gold-light shrink-0" />
                  <span>{settings.contactEmail}</span>
                </a>
              ) : (
                <p className="flex items-start gap-2.5 text-cream/50 text-xs italic">
                  <Mail className="w-4 h-4 mt-0.5 shrink-0" />
                  Email configurable in Admin Settings
                </p>
              )}
              {settings?.address ? (
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 mt-0.5 text-gold-light shrink-0" />
                  <span>{settings.address}</span>
                </p>
              ) : (
                <p className="flex items-start gap-2.5 text-cream/50 text-xs italic">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                  Address configurable in Admin Settings
                </p>
              )}
              {waNumber && (
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-full bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Concierge
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-cream/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cream/55">
          <p>© {new Date().getFullYear()} {resortName}. All rights reserved.</p>
          <p>Timezone: Asia/Kolkata (IST) • Private Single-Resort Booking Experience</p>
        </div>
      </div>
    </footer>
  );
}
