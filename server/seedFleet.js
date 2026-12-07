import { Vehicle } from './models/Vehicle.js';

export const fleetTemplates = [
      {
        id: 'force-cruiser',
        name: 'Force Cruiser',
        shortName: 'Force Cruiser (12+1)',
        seatingLabel: '12 + 1 Seater',
        maxPassengers: 12,
        ratePerKm: 18,
        minKmPerDay: 300,
        driverAllowancePerDay: 500,
        status: 'available',
      },
      {
        id: 'tempo-traveller',
        name: 'Force Tempo Traveller Bus',
        shortName: 'Tempo Traveller (17/20)',
        seatingLabel: '17 / 20 Seater Luxury Bus',
        maxPassengers: 20,
        ratePerKm: 26,
        minKmPerDay: 300,
        driverAllowancePerDay: 700,
        status: 'coming_soon',
      },
    ];

export async function seedInitialData() {
  if (await Vehicle.countDocuments() === 0) await Vehicle.insertMany(fleetTemplates);
}
