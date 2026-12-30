const path = require('path');
const resolvePaths = [path.resolve(__dirname, '../server'), __dirname];

require(require.resolve('dotenv', { paths: resolvePaths })).config({
  path: path.resolve(__dirname, '../.env'),
});

// Resolve @prisma/client and bcryptjs from server/node_modules if run from root
const { PrismaClient } = require(require.resolve('@prisma/client', {
  paths: resolvePaths,
}));
const bcrypt = require(require.resolve('bcryptjs', {
  paths: resolvePaths,
}));

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Koorakottai database...');

  // 1. Admin User (from env or safe placeholder default)
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@koorakottai.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe@123';
  const adminName = process.env.ADMIN_NAME || 'Koorakottai Owner';
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { name: adminName },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'OWNER',
      isActive: true,
    },
  });
  console.log(`Admin ready: ${admin.email}`);

  // 2. Resort Settings (single row, no fabricated phone/email/address)
  const existingSettings = await prisma.resortSettings.findFirst();
  if (!existingSettings) {
    await prisma.resortSettings.create({
      data: {
        resortName: 'Koorakottai',
        tagline: 'Escape the Ordinary. Experience Nature.',
        heroSubtitle:
          'An intimate tropical sanctuary blending natural stone architecture, traditional thatched cottages, serene water features, and lush landscaped gardens.',
        aboutTitle: 'A Private Nature Stay for Up to 10 Guests',
        aboutDescription:
          'Koorakottai is a private single-house nature stay designed for intimate groups of up to 10 guests (max 4 adults & 6 children). It features a thatched-roof stone house with a comfortable bedroom, a dedicated kitchen, an adult & children swimming pool with arched footbridge, a steam room, a barbecue area, and a signature egg-shaped outer bathroom surrounded by lush green lawns.',
        architectureNotes:
          'Our residence blends hand-laid stone walls, a breathable thatched roof, a carved heritage doorway, a unique egg-shaped outer bathroom, and illuminated white-pebble stepping-stone pathways connecting the pool, steam room, sunken lounge, and barbecue area.',
        experienceNotes:
          'Book the entire private stay exclusively for your group—ideal for family gatherings, quiet weekends, barbecue evenings, or rejuvenating overnight stays.',
        timezone: 'Asia/Kolkata',
        contactPhone: '+91 95000 01427',
        contactEmail: 'stay@koorakottagai.com',
        ownerNotificationEmail: adminEmail,
        whatsappNumber: '+919500001427',
        address: 'A1, Goparasanallur Main Rd, Ramadoss Nagar, Noombal, Goparasanallur, Thiruverkadu, Tamil Nadu 600077',
        googleMapsUrl: 'https://maps.app.goo.gl/ee158LKrgD2co4716',
        googleMapsEmbedUrl: 'https://maps.google.com/maps?q=13.049989,80.131745&hl=en&z=16&output=embed',
        enableTimeSlotBooking: true,
        enableFullDayBooking: true,
        enableOvernightBooking: true,
        defaultBookingModel: 'TIME_SLOT',
        openingTime: '09:00',
        closingTime: '21:00',
        weeklyOpenDays: [0, 1, 2, 3, 4, 5, 6],
        maxAdvanceBookingDays: 90,
        slotHoldMinutes: 15,
        currency: 'INR',
        isDemoPricing: false,
        advancePaymentType: 'PERCENTAGE',
        advancePaymentValue: 30,
        taxPercentage: 0,
        cleaningOrServiceFee: 0,
        termsAndConditions:
          'All bookings at Koorakottai are subject to availability and confirmation. Guests are requested to respect the natural surroundings, maintain peaceful ambiance, and follow stay safety guidelines around water features and the swimming pool. Configure official terms from the Admin Panel.',
        privacyPolicy:
          'We collect only the contact details necessary to process and confirm your reservation and communicate booking updates. Customer information is never sold to third parties. Configure your official privacy policy from the Admin Panel.',
        cancellationPolicy:
          'Cancellations requested 72 hours or more before the scheduled booking date may be eligible for a full refund or reschedule. Please contact the stay directly for modifications. Configure your official cancellation policy from the Admin Panel.',
        bookingRules:
          'Valid government ID is required at check-in. Outside loud music systems are restricted to preserve the serene stay atmosphere.',
      },
    });
    console.log('ResortSettings created.');
  }

  // 3. Resort Gallery (12 real Koorakottai photographs from uploads/)
  const realGallery = [
    {
      title: 'Illuminated Cottage & Pool at Night',
      caption: 'Koorakottai glowing at dusk — thatched stone cottage, emerald mosaic pool, lush lawn, and warm palm lighting.',
      category: 'Pool',
      imageUrl: '/uploads/kk-hero-night-pool.jpg',
      isHero: true,
      isFeatured: true,
      sortOrder: 1,
    },
    {
      title: 'Emerald Pool & Arched Bridge',
      caption: 'Elevated daylight view of our curved mosaic swimming pool, footbridge, and traditional thatched cottage.',
      category: 'Pool',
      imageUrl: '/uploads/kk-pool-day-aerial.jpg',
      isHero: false,
      isFeatured: true,
      sortOrder: 2,
    },
    {
      title: 'Traditional Thatched Stone Cottage',
      caption: 'Natural stacked-stone cottage topped with a breathable thatched roof, bordered by pebble walkways and lawn.',
      category: 'Cottage',
      imageUrl: '/uploads/kk-cottage-day.jpg',
      isHero: false,
      isFeatured: true,
      sortOrder: 3,
    },
    {
      title: 'Night Reflections Over the Pool',
      caption: 'Warm golden wall sconces and glowing pebble lamp reflecting across the tranquil emerald pool.',
      category: 'Pool',
      imageUrl: '/uploads/kk-pool-night-reflection.jpg',
      isHero: false,
      isFeatured: true,
      sortOrder: 4,
    },
    {
      title: 'Cottage Under the Stars',
      caption: 'Evening ambiance across the footbridge looking toward the warmly lit stone cottage and carved red entrance.',
      category: 'Cottage',
      imageUrl: '/uploads/kk-cottage-night.jpg',
      isHero: false,
      isFeatured: true,
      sortOrder: 5,
    },
    {
      title: 'Illuminated Pebble Stepping Pathway',
      caption: 'White river pebbles and dark slate stepping stones lined with palms and subtle garden lighting.',
      category: 'Pathway',
      imageUrl: '/uploads/kk-night-pathway.jpg',
      isHero: false,
      isFeatured: true,
      sortOrder: 6,
    },
    {
      title: 'Veranda Evening Lounge View',
      caption: 'Panoramic night view from beneath the thatched overhang looking across the pathway, bridge, and pool.',
      category: 'Lounge',
      imageUrl: '/uploads/kk-veranda-night-view.jpg',
      isHero: false,
      isFeatured: true,
      sortOrder: 7,
    },
    {
      title: 'Carved Heritage Entrance Door',
      caption: 'Traditional deep-red carved wooden doorway nestled into the natural stone facade with warm sconce glow.',
      category: 'Cottage',
      imageUrl: '/uploads/kk-heritage-door.jpg',
      isHero: false,
      isFeatured: true,
      sortOrder: 8,
    },
    {
      title: 'Footbridge Over Turquoise Waters',
      caption: 'Cross the arched steel-and-stone bridge glowing above the illuminated swimming pool at night.',
      category: 'Water Feature',
      imageUrl: '/uploads/kk-pool-bridge-night.jpg',
      isHero: false,
      isFeatured: true,
      sortOrder: 9,
    },
    {
      title: 'Poolside Steps & Ambient Glow',
      caption: 'Underwater turquoise illumination and warm palm lights welcoming you for an evening swim.',
      category: 'Pool',
      imageUrl: '/uploads/kk-pool-steps-night.jpg',
      isHero: false,
      isFeatured: false,
      sortOrder: 10,
    },
    {
      title: 'Sunken Stone Courtyard Seating',
      caption: 'Intimate circular sunken stone seating area framed by lush green grass right beside the cottage.',
      category: 'Lounge',
      imageUrl: '/uploads/kk-sunken-lounge.jpg',
      isHero: false,
      isFeatured: false,
      sortOrder: 11,
    },
    {
      title: 'Courtyard Pathway & Stone Arch',
      caption: 'Daylight courtyard view connecting the pebble walkway, sunken seating, swimming pool, and stone arch wall.',
      category: 'Garden',
      imageUrl: '/uploads/kk-courtyard-pathway.jpg',
      isHero: false,
      isFeatured: false,
      sortOrder: 12,
    },
  ];

  // Replace earlier AI placeholder photos if present, or seed when empty
  const existingGallery = await prisma.resortGallery.findMany({ select: { id: true, imageUrl: true } });
  const hasPlaceholders = existingGallery.some((g) => g.imageUrl.includes('/uploads/koorakottai-'));
  if (existingGallery.length === 0 || hasPlaceholders) {
    await prisma.resortGallery.deleteMany({});
    await prisma.resortGallery.createMany({ data: realGallery });
    console.log('12 real Koorakottai gallery photographs seeded.');
  }

  // 4. Facilities & Amenities (Exact real property features)
  const facilitiesData = [
    {
      name: 'Pool for Adults & Children',
      description: 'Curved emerald mosaic swimming pool with an arched footbridge and ambient lighting, suitable for both adults and children.',
      icon: 'Waves',
      category: 'Water',
      isHighlight: true,
      sortOrder: 1,
    },
    {
      name: 'Steam Room',
      description: 'Private on-site steam room to unwind, refresh, and elevate your relaxing getaway.',
      icon: 'Droplets',
      category: 'Wellness',
      isHighlight: true,
      sortOrder: 2,
    },
    {
      name: 'Barbecue Area',
      description: 'Dedicated outdoor barbecue space perfect for evening grilling and family gatherings.',
      icon: 'Flame',
      category: 'Dining',
      isHighlight: true,
      sortOrder: 3,
    },
    {
      name: 'Dedicated Kitchen',
      description: 'Dedicated private kitchen area convenient for preparing meals and refreshments for your group.',
      icon: 'Utensils',
      category: 'House',
      isHighlight: true,
      sortOrder: 4,
    },
    {
      name: 'Egg-Shaped Outer Bathroom',
      description: 'Signature sculptural egg-shaped outdoor bathroom adding unique architectural charm right beside the pool.',
      icon: 'Sparkles',
      category: 'Architecture',
      isHighlight: true,
      sortOrder: 5,
    },
    {
      name: 'Private Thatched House',
      description: 'Cozy stone-finished heritage cottage with a comfortable bedroom for restful stays.',
      icon: 'Home',
      category: 'House',
      isHighlight: false,
      sortOrder: 6,
    },
    {
      name: 'Sunken Stone Lounge',
      description: 'Intimate circular sunken stone seating area framed by lush green lawn beside the house.',
      icon: 'Armchair',
      category: 'Comfort',
      isHighlight: false,
      sortOrder: 7,
    },
    {
      name: 'Garden & Pebble Pathways',
      description: 'Manicured lawn, white-pebble slate stepping-stone walkways, and warm ambient night lighting.',
      icon: 'Trees',
      category: 'Nature',
      isHighlight: false,
      sortOrder: 8,
    },
  ];
  await prisma.facility.deleteMany({});
  await prisma.facility.createMany({ data: facilitiesData });
  console.log('Facilities updated with real property amenities.');

  // 5. Booking Slots (Official Koorakottai packages: max 4 adults & 6 children / up to 10 guests)
  const slotsData = [
    {
      name: 'Overnight Stay — Weekday',
      code: 'OVERNIGHT_WEEKDAY',
      description: 'Private overnight stay (Mon–Fri) for up to 4 adults & 6 children. Includes thatched house bedroom, dedicated kitchen, adult & kids pool, steam room, barbecue area & egg-shaped outer bathroom.',
      bookingModel: 'OVERNIGHT',
      startTime: '14:00',
      endTime: '11:00',
      durationMinutes: 1260,
      maxGuests: 10,
      includedGuests: 10,
      basePrice: 21000.0,
      extraAdultPrice: 0.0,
      extraChildPrice: 0.0,
      weekendPrice: 21000.0,
      holidayPrice: 27000.0,
      activeDays: [0, 1, 2, 3, 4, 5, 6], // Show available; closes only if booked or closed by admin
      isActive: true,
      sortOrder: 1,
    },
    {
      name: 'Overnight Stay — Weekend',
      code: 'OVERNIGHT_WEEKEND',
      description: 'Private overnight stay (Sat–Sun) for up to 4 adults & 6 children. Includes thatched house bedroom, dedicated kitchen, adult & kids pool, steam room, barbecue area & egg-shaped outer bathroom.',
      bookingModel: 'OVERNIGHT',
      startTime: '14:00',
      endTime: '11:00',
      durationMinutes: 1260,
      maxGuests: 10,
      includedGuests: 10,
      basePrice: 27000.0,
      extraAdultPrice: 0.0,
      extraChildPrice: 0.0,
      weekendPrice: 27000.0,
      holidayPrice: 27000.0,
      activeDays: [0, 1, 2, 3, 4, 5, 6], // Show available; closes only if booked or closed by admin
      isActive: true,
      sortOrder: 2,
    },
    {
      name: 'Morning Photoshoot',
      code: 'MORNING_PHOTOSHOOT',
      description: 'Exclusive 2-hour morning photoshoot (10:00 AM – 12:00 PM) across the thatched cottage, emerald pool, arched bridge, pebble pathways & lush lawns.',
      bookingModel: 'TIME_SLOT',
      startTime: '10:00',
      endTime: '12:00',
      durationMinutes: 120,
      maxGuests: 10,
      includedGuests: 10,
      basePrice: 10000.0,
      extraAdultPrice: 0.0,
      extraChildPrice: 0.0,
      weekendPrice: 10000.0,
      holidayPrice: 10000.0,
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      isActive: true,
      sortOrder: 3,
    },
  ];

  // Deactivate older sample/demo & combined slots so only the 3 official packages are active
  await prisma.bookingSlot.updateMany({
    where: { code: { in: ['MORNING_SESSION', 'EVENING_SESSION', 'FULL_DAY', 'OVERNIGHT'] } },
    data: { isActive: false },
  });

  for (const s of slotsData) {
    await prisma.bookingSlot.upsert({
      where: { code: s.code },
      update: {
        name: s.name,
        description: s.description,
        bookingModel: s.bookingModel,
        startTime: s.startTime,
        endTime: s.endTime,
        durationMinutes: s.durationMinutes,
        maxGuests: s.maxGuests,
        includedGuests: s.includedGuests,
        basePrice: s.basePrice,
        extraAdultPrice: s.extraAdultPrice,
        extraChildPrice: s.extraChildPrice,
        weekendPrice: s.weekendPrice,
        holidayPrice: s.holidayPrice,
        activeDays: s.activeDays,
        isActive: true,
        sortOrder: s.sortOrder,
      },
      create: s,
    });
  }
  console.log('Official booking packages seeded: Overnight Weekday (₹21,000), Overnight Weekend (₹27,000) & Morning Photoshoot (10 AM–12 PM, ₹10,000).');

  // 6. Sample Pricing Rules
  const ruleCount = await prisma.pricingRule.count();
  if (ruleCount === 0) {
    await prisma.pricingRule.createMany({
      data: [
        {
          name: 'Weekend Rate Adjustment',
          description: 'Applies automatically on Saturdays and Sundays when no custom date override is set.',
          ruleType: 'WEEKEND',
          daysOfWeek: [0, 6],
          isPercentage: true,
          amount: 15,
          priority: 10,
          isActive: false, // Slot weekendPrice is used by default; owner can enable rule if desired
        },
        {
          name: 'Early Bird Seasonal Offer',
          description: 'Sample 10% promotional discount (disabled by default until activated by admin).',
          ruleType: 'DISCOUNT',
          daysOfWeek: [],
          isPercentage: true,
          amount: 10,
          priority: 50,
          isActive: false,
        },
      ],
    });
    console.log('Sample pricing rules seeded.');
  }

  console.log('Seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
