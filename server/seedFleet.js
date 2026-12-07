import { Vehicle } from './models/Vehicle.js';

// Seed initial fleet if DB is empty
export async function seedInitialData() {
  const count = await Vehicle.countDocuments();
  if (count === 0) {
    await Vehicle.insertMany([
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
    ]);
    console.log('Seeded default fleet vehicles.');
  }
}

