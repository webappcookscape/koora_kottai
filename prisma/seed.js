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
        aboutTitle: 'A Private Sanctuary Crafted by Nature',
        aboutDescription:
          'Koorakottai is a thoughtfully designed private resort retreat created for those seeking quiet luxury amidst lush tropical greenery. Built with natural stone pathways, warm timber accents, and traditional thatched roofs, every corner invites you to slow down and reconnect with the rhythm of nature.',
        architectureNotes:
          'Our structures honor timeless regional craftsmanship—hand-dressed stone walls, breathable thatched roofing, carved wooden pillars, and open-air pavilions that allow cool breezes and dappled sunlight to flow naturally throughout the day.',
        experienceNotes:
          'Whether you are planning a peaceful family day outing, an intimate celebration, or a rejuvenating overnight stay, Koorakottai offers exclusive privacy, calm water features, a sparkling pool, and warm ambient lighting as evening settles in.',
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

  // 3. Resort Gallery (6 photographs matching uploads/)
  const galleryCount = await prisma.resortGallery.count();
  if (galleryCount === 0) {
    await prisma.resortGallery.createMany({
      data: [
        {
          title: 'Twilight Pool & Thatched Cottage',
          caption: 'Natural stone-edged swimming pool reflecting our heritage thatched cottage under warm evening lanterns.',
          category: 'Pool',
          imageUrl: '/uploads/koorakottai-hero-pool.jpg',
          isHero: true,
          isFeatured: true,
          sortOrder: 1,
        },
        {
          title: 'Traditional Heritage Cottage',
          caption: 'Handcrafted stone and teak cottage with breathable thatched roof nestled in dense tropical greenery.',
          category: 'Cottage',
          imageUrl: '/uploads/koorakottai-cottage.jpg',
          isHero: false,
          isFeatured: true,
          sortOrder: 2,
        },
        {
          title: 'Landscaped Tropical Garden',
          caption: 'Curved stone walkways weaving through lush ferns, frangipani trees, and sunlit lawns.',
          category: 'Garden',
          imageUrl: '/uploads/koorakottai-garden.jpg',
          isHero: false,
          isFeatured: true,
          sortOrder: 3,
        },
        {
          title: 'Courtyard Water Feature',
          caption: 'Peaceful lotus pond and mossy stone cascades designed for quiet reflection.',
          category: 'Water Feature',
          imageUrl: '/uploads/koorakottai-water-feature.jpg',
          isHero: false,
          isFeatured: true,
          sortOrder: 4,
        },
        {
          title: 'Open-Air Relaxation Pavilion',
          caption: 'Breezy thatched lounge with earthy linen seating overlooking the garden and water.',
          category: 'Lounge',
          imageUrl: '/uploads/koorakottai-lounge.jpg',
          isHero: false,
          isFeatured: true,
          sortOrder: 5,
        },
        {
          title: 'Illuminated Stone Pathways',
          caption: 'Warm golden ambient lighting guiding your evening stroll across the resort grounds.',
          category: 'Pathway',
          imageUrl: '/uploads/koorakottai-night-pathway.jpg',
          isHero: false,
          isFeatured: true,
          sortOrder: 6,
        },
      ],
    });
    console.log('6 gallery photographs seeded.');
  }

  // 4. Facilities & Amenities
  const facilityCount = await prisma.facility.count();
  if (facilityCount === 0) {
    await prisma.facility.createMany({
      data: [
        {
          name: 'Swimming Pool',
          description: 'Natural stone-bordered swimming pool surrounded by tropical palms for a refreshing dip.',
          icon: 'Waves',
          category: 'Water',
          isHighlight: true,
          sortOrder: 1,
        },
        {
          name: 'Traditional Cottage',
          description: 'Thatched-roof stone and timber cottage offering authentic rustic elegance and cool interiors.',
          icon: 'Home',
          category: 'Stay',
          isHighlight: true,
          sortOrder: 2,
        },
        {
          name: 'Landscaped Garden',
          description: 'Expansive manicured lawns, tropical foliage, and quiet corners ideal for morning walks and gatherings.',
          icon: 'Trees',
          category: 'Nature',
          isHighlight: true,
          sortOrder: 3,
        },
        {
          name: 'Water Features',
          description: 'Serene courtyard lotus ponds and gentle cascading stone fountains that fill the air with calm.',
          icon: 'Droplets',
          category: 'Nature',
          isHighlight: true,
          sortOrder: 4,
        },
        {
          name: 'Relaxation Areas',
          description: 'Open-air shaded pavilions and linen-draped lounge seating overlooking greenery and water.',
          icon: 'Armchair',
          category: 'Comfort',
          isHighlight: true,
          sortOrder: 5,
        },
        {
          name: 'Warm Ambient Lighting',
          description: 'Thoughtfully placed golden pathway lights and lanterns creating a magical twilight ambiance.',
          icon: 'Lamp',
          category: 'Atmosphere',
          isHighlight: false,
          sortOrder: 6,
        },
        {
          name: 'Private Parking',
          description: 'Dedicated on-site parking area for comfortable and hassle-free guest arrivals.',
          icon: 'Car',
          category: 'Convenience',
          isHighlight: false,
          sortOrder: 7,
        },
        {
          name: 'Event-Friendly Lawns',
          description: 'Intimate private outdoor spaces suitable for family celebrations, retreats, and get-togethers.',
          icon: 'Sparkles',
          category: 'Events',
          isHighlight: false,
          sortOrder: 8,
        },
      ],
    });
    console.log('Facilities seeded.');
  }

  // 5. Booking Slots (Clearly marked sample/demo pricing until owner updates)
  const slotsData = [
    {
      name: 'Morning Retreat',
      code: 'MORNING_SESSION',
      description: 'Enjoy calm morning light, garden walks, and the swimming pool from morning to midday.',
      bookingModel: 'TIME_SLOT',
      startTime: '09:00',
      endTime: '13:00',
      durationMinutes: 240,
      maxGuests: 12,
      includedGuests: 4,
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
      description: 'Experience golden hour, ambient lantern lighting, pool relaxation, and peaceful evenings.',
      bookingModel: 'TIME_SLOT',
      startTime: '15:00',
      endTime: '21:00',
      durationMinutes: 360,
      maxGuests: 12,
      includedGuests: 4,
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
      description: 'Exclusive daytime access to Koorakottai—pool, cottage veranda, lawns, and relaxation pavilion.',
      bookingModel: 'FULL_DAY',
      startTime: '09:00',
      endTime: '18:00',
      durationMinutes: 540,
      maxGuests: 20,
      includedGuests: 6,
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
      description: 'Check in to our traditional thatched cottage for a serene night surrounded by nature and lights.',
      bookingModel: 'OVERNIGHT',
      startTime: '14:00',
      endTime: '11:00',
      durationMinutes: 1260,
      maxGuests: 10,
      includedGuests: 4,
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
      update: {},
      create: s,
    });
  }
  console.log('Booking slots seeded (with sample/demo pricing).');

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
