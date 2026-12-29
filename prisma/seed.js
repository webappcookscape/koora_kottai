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
        aboutTitle: 'A Private Heritage House for 5 to 10 Guests',
        aboutDescription:
          'Koorakottai is a private single-house nature retreat designed exclusively for intimate groups of 5 to 10 guests. Featuring a cozy thatched-roof stone house with a basement bedroom, private kitchen, and basement bathroom, surrounded by an emerald mosaic swimming pool, arched footbridge, sunken stone seating, and lush green lawns.',
        architectureNotes:
          'Our unique residence combines hand-laid stone walls, a breathable thatched roof, a carved heritage doorway, and a cool basement living suite with bedroom, kitchen, and bathroom—paired with illuminated pebble stepping-stone pathways outside.',
        experienceNotes:
          'Book the entire private house exclusively for your group of 5 to 10 members—ideal for family gatherings, quiet weekends, celebrations, or rejuvenating overnight stays.',
        timezone: 'Asia/Kolkata',
        contactPhone: '',
        contactEmail: '',
        ownerNotificationEmail: adminEmail,
        whatsappNumber: '',
        address: '',
        googleMapsUrl: '',
        googleMapsEmbedUrl: '',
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
        isDemoPricing: true,
        advancePaymentType: 'PERCENTAGE',
        advancePaymentValue: 30,
        taxPercentage: 0,
        cleaningOrServiceFee: 0,
        termsAndConditions:
          'All bookings at Koorakottai are subject to availability and confirmation. Guests are requested to respect the natural surroundings, maintain peaceful ambiance, and follow resort safety guidelines around water features and the swimming pool. Configure official terms from the Admin Panel.',
        privacyPolicy:
          'We collect only the contact details necessary to process and confirm your reservation and communicate booking updates. Customer information is never sold to third parties. Configure your official privacy policy from the Admin Panel.',
        cancellationPolicy:
          'Cancellations requested 72 hours or more before the scheduled booking date may be eligible for a full refund or reschedule. Please contact the resort directly for modifications. Configure your official cancellation policy from the Admin Panel.',
        bookingRules:
          'Valid government ID is required at check-in. Outside loud music systems are restricted to preserve the serene resort atmosphere.',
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

  // 4. Facilities & Amenities (Real property details: bedroom, kitchen & bathroom in basement + pool & garden)
  const facilitiesData = [
    {
      name: 'Swimming Pool & Bridge',
      description: 'Curved emerald mosaic swimming pool with an arched footbridge and warm night lighting.',
      icon: 'Waves',
      category: 'Water',
      isHighlight: true,
      sortOrder: 1,
    },
    {
      name: 'Basement Bedroom',
      description: 'Cool, private stone-finished bedroom located on the basement level for comfortable rest.',
      icon: 'Home',
      category: 'House',
      isHighlight: true,
      sortOrder: 2,
    },
    {
      name: 'Private Kitchen',
      description: 'Dedicated basement kitchen area convenient for preparing meals and refreshments for your group.',
      icon: 'Utensils',
      category: 'House',
      isHighlight: true,
      sortOrder: 3,
    },
    {
      name: 'Basement Bathroom',
      description: 'Clean, private bathroom located alongside the bedroom and kitchen in the basement.',
      icon: 'Droplets',
      category: 'House',
      isHighlight: true,
      sortOrder: 4,
    },
    {
      name: 'Sunken Stone Lounge',
      description: 'Intimate circular sunken stone seating area framed by lush lawn beside the house.',
      icon: 'Armchair',
      category: 'Comfort',
      isHighlight: true,
      sortOrder: 5,
    },
    {
      name: 'Garden & Pebble Pathways',
      description: 'Manicured lawn and white-pebble slate stepping-stone walkways surrounding the house.',
      icon: 'Trees',
      category: 'Nature',
      isHighlight: false,
      sortOrder: 6,
    },
    {
      name: 'Ambient Night Lighting',
      description: 'Warm palm sconces, glowing pebble lamps, and underwater pool lights for evenings.',
      icon: 'Lamp',
      category: 'Atmosphere',
      isHighlight: false,
      sortOrder: 7,
    },
    {
      name: 'Private Group Stay (5–10 Guests)',
      description: 'Exclusive single-house access tailored comfortably for groups of 5 to 10 members.',
      icon: 'Heart',
      category: 'Privacy',
      isHighlight: false,
      sortOrder: 8,
    },
  ];
  await prisma.facility.deleteMany({});
  await prisma.facility.createMany({ data: facilitiesData });
  console.log('Facilities updated for private house (bedroom, kitchen, bathroom in basement).');

  // 5. Booking Slots (Private house capacity: 5 to 10 guests max; sample/demo pricing)
  const slotsData = [
    {
      name: 'Morning Retreat',
      code: 'MORNING_SESSION',
      description: 'Private house access (basement bedroom, kitchen & bathroom), pool, bridge & lawn for 5–10 guests.',
      bookingModel: 'TIME_SLOT',
      startTime: '09:00',
      endTime: '13:00',
      durationMinutes: 240,
      maxGuests: 10,
      includedGuests: 5,
      basePrice: 3500.0,
      extraAdultPrice: 500.0,
      extraChildPrice: 250.0,
      weekendPrice: 4500.0,
      holidayPrice: 5000.0,
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      isActive: true,
      sortOrder: 1,
    },
    {
      name: 'Evening Twilight Session',
      code: 'EVENING_SESSION',
      description: 'Private house access with ambient night lights, pool, bridge & sunken lounge for 5–10 guests.',
      bookingModel: 'TIME_SLOT',
      startTime: '15:00',
      endTime: '21:00',
      durationMinutes: 360,
      maxGuests: 10,
      includedGuests: 5,
      basePrice: 4500.0,
      extraAdultPrice: 600.0,
      extraChildPrice: 300.0,
      weekendPrice: 5500.0,
      holidayPrice: 6500.0,
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      isActive: true,
      sortOrder: 2,
    },
    {
      name: 'Full-Day Private Escape',
      code: 'FULL_DAY',
      description: 'Full-day exclusive use of the house, basement bedroom, kitchen, bathroom & pool for 5–10 guests.',
      bookingModel: 'FULL_DAY',
      startTime: '09:00',
      endTime: '18:00',
      durationMinutes: 540,
      maxGuests: 10,
      includedGuests: 5,
      basePrice: 8500.0,
      extraAdultPrice: 700.0,
      extraChildPrice: 350.0,
      weekendPrice: 10500.0,
      holidayPrice: 12000.0,
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      isActive: true,
      sortOrder: 3,
    },
    {
      name: 'Overnight Heritage Stay',
      code: 'OVERNIGHT',
      description: 'Overnight private stay including basement bedroom, kitchen, bathroom, pool & night garden (5–10 guests).',
      bookingModel: 'OVERNIGHT',
      startTime: '14:00',
      endTime: '11:00',
      durationMinutes: 1260,
      maxGuests: 10,
      includedGuests: 5,
      basePrice: 12000.0,
      extraAdultPrice: 1000.0,
      extraChildPrice: 500.0,
      weekendPrice: 14500.0,
      holidayPrice: 16500.0,
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      isActive: true,
      sortOrder: 4,
    },
  ];

  for (const s of slotsData) {
    await prisma.bookingSlot.upsert({
      where: { code: s.code },
      update: {
        description: s.description,
        maxGuests: s.maxGuests,
        includedGuests: s.includedGuests,
      },
      create: s,
    });
  }
  console.log('Booking slots updated (5–10 guests max, sample/demo pricing).');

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
