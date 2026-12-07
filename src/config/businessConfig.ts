import heroHighway from '../assets/images/hero_scenic_highway_1796348621727.webp';
import forceCruiser from '../assets/images/fleet_force_cruiser_1796348622210.webp';
import tempoTraveller from '../assets/images/fleet_tempo_traveller_1796348622221.webp';
import pkgHillStation from '../assets/images/pkg_hill_station_1796348624665.webp';
import pkgTempleYatra from '../assets/images/pkg_temple_yatra_1796348624435.webp';
import pkgWeddingCharter from '../assets/images/pkg_wedding_charter_1796348626428.webp';

/**
 * Central Business Configuration
 * Edit values in this file to customize the website for your travel business.
 */
export const businessConfig = {
  businessName: 'MauliToursAndTravels',
  shortBrandName: 'MauliToursAndTravels',
  tagline: 'Reliable Force Cruiser & Group Outstation Travel',
  ownerName: 'Rajesh Deshmukh',
  whatsappNumber: '919876543210', // Country code + 10-digit number, no '+' or spaces
  displayPhone: '+91 98765 43210',
  email: 'bookings@sahyadritravels.in',
  baseCity: 'Pune, Maharashtra',
  serviceRegions: 'Maharashtra, Goa, Karnataka & Gujarat Outstation Routes',
  officeAddress: 'Shop 4, Near Swargate Bus Stand, Pune, Maharashtra 411042',
  operatingHours: 'Open 24/7 for Pickups & Highway Support',
  currencySymbol: '₹',
  fleetExpansionEta: '6 Months',
  images: {
    heroHighway,
    forceCruiser,
    tempoTraveller,
    pkgHillStation,
    pkgTempleYatra,
    pkgWeddingCharter,
  },
} as const;
