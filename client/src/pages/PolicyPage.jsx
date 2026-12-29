import { useResort } from '../context/ResortContext';

export default function PolicyPage({ type }) {
  const { settings } = useResort();

  const meta = {
    terms: {
      title: 'Terms & Conditions',
      content: settings?.termsAndConditions,
    },
    privacy: {
      title: 'Privacy Policy',
      content: settings?.privacyPolicy,
    },
    cancellation: {
      title: 'Cancellation Policy',
      content: settings?.cancellationPolicy,
    },
  }[type];

  return (
    <div className="bg-cream min-h-screen">
      <section className="bg-forest text-cream py-16 px-4 text-center">
        <h1 className="font-serif text-5xl font-semibold">{meta.title}</h1>
        <p className="text-cream/75 text-sm mt-2">{settings?.resortName || 'Koorakottai'}</p>
      </section>
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white rounded-3xl border border-beige shadow-card p-8 sm:p-10 space-y-5">
          <p className="text-sm sm:text-base text-ink/85 leading-relaxed whitespace-pre-line">
            {meta.content || 'Policy details can be edited from the Admin Settings panel.'}
          </p>
          {type === 'terms' && settings?.bookingRules && (
            <div className="pt-5 border-t border-beige">
              <h2 className="font-serif text-2xl font-semibold text-forest mb-2">Booking Rules</h2>
              <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-line">
                {settings.bookingRules}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
