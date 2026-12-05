/**
 * Central Business Configuration
 * Edit values in this file to customize the website for your travel business.
 */
export const businessConfig = {
  businessName: 'Mauli Krupa - Tours & Travels',
  shortBrandName: 'Mauli Krupa Travels',
  tagline: 'Reliable Force Cruiser & Group Outstation Travel',
  ownerName: 'Abhijit Bharade',
  whatsappNumber: '919307302570', // Country code + 10-digit number, no '+' or spaces
  displayPhone: '+91 93073 02570',
  email: 'bookings@sahyadritravels.in',
  baseCity: 'Darphal, Solapur, Maharashtra',
  serviceRegions: 'Maharashtra, Goa, Karnataka & Gujarat Outstation Routes',
  officeAddress: 'Gavdi Darphal , Dist.Solapur, Maharashtra, India - 413222',
  operatingHours: 'Open 24/7 for Pickups & Highway Support',
  currencySymbol: '₹',
  adminPassword: '8788', // Default Owner Admin PIN
  fleetExpansionEta: '6 Months',
  images: {
    heroHighway: '/src/assets/images/hero_scenic_highway_1796348621727.jpg',
    forceCruiser: '/src/assets/images/fleet_force_cruiser_1796348622210.jpg',
    tempoTraveller: '/src/assets/images/fleet_tempo_traveller_1796348622221.jpg',
    pkgHillStation: '/src/assets/images/pkg_hill_station_1796348624665.jpg',
    pkgTempleYatra: '/src/assets/images/pkg_temple_yatra_1796348624435.jpg',
    pkgWeddingCharter: '/src/assets/images/pkg_wedding_charter_1796348626428.jpg',
  },
} as const;
