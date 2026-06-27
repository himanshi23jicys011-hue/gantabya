import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

// Seeds a test bus "sleeper-test" running Siwan -> Kathmandu with BOTH kinds of
// sleeper couples so the new per-pair merge/separate behaviour can be tested:
//   - Seats 1 & 2  : a MERGED couple  -> shown as one wide seat, costs 2 sleepers
//   - Seats 3 & 4  : a SEPARATE couple -> two single sleepers, each bookable alone
//   - Seats 5 & 6  : plain single sleepers (no adjacent partner)
async function main() {
  console.log("🌱 Seeding sleeper-test bus...");

  // 1) Admin owner (email still required for admins).
  const adminEmail = "sleeper-test-admin@gantabya.test";
  const hashedPassword = await bcrypt.hash("Test@1234", 10);
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Sleeper Test Admin",
      email: adminEmail,
      password: hashedPassword,
      phone: "+9779800000111",
      country: "NP",
      role: "ADMIN",
      verified: true,
      adminVerified: true,
      adminVerificationAt: new Date(),
      busServiceName: "Sleeper Test Travels",
    },
  });
  console.log("✅ Admin ready:", adminEmail, "/ Test@1234");

  // 2) Fresh bus (delete + recreate so re-running resets seats/stops/trips).
  const busNumber = "SLEEP-TEST-01";
  await prisma.bus.deleteMany({ where: { busNumber } });

  const bus = await prisma.bus.create({
    data: {
      adminId: admin.id,
      busNumber,
      name: "sleeper-test",
      type: "SLEEPER",
      layoutType: "TWO_TWO",
      gridRows: 6,
      gridColumns: 4,
      totalSeats: 6,
      managerPhone: "+9779800000111",
    },
  });
  console.log("✅ Bus created:", bus.name);

  // 3) Seats — all LOWER deck vertical sleepers (rowSpan 2, columnSpan 1).
  const seats = [
    // Merged couple (sold together)
    { seatNumber: "1", row: 0, column: 0, coupleMerged: true },
    { seatNumber: "2", row: 0, column: 1, coupleMerged: true },
    // Separate couple (sold individually)
    { seatNumber: "3", row: 0, column: 2, coupleMerged: false },
    { seatNumber: "4", row: 0, column: 3, coupleMerged: false },
    // Plain single sleepers (no adjacent vertical partner)
    { seatNumber: "5", row: 2, column: 0, coupleMerged: true },
    { seatNumber: "6", row: 2, column: 3, coupleMerged: true },
  ];
  await prisma.seat.createMany({
    data: seats.map((s) => ({
      busId: bus.id,
      seatNumber: s.seatNumber,
      row: s.row,
      column: s.column,
      rowSpan: 2,
      columnSpan: 1,
      type: "SLEEPER" as const,
      level: "LOWER" as const,
      isActive: true,
      isFemale: false,
      coupleMerged: s.coupleMerged,
    })),
  });
  console.log("✅ 6 sleeper seats created (1+2 merged, 3+4 separate, 5/6 single)");

  // 4) Stops: Siwan (origin) -> Kathmandu (destination).
  //    Single sleeper = Rs 1000; couple (2 sleepers) = Rs 2000.
  const siwan = await prisma.stop.create({
    data: {
      busId: bus.id,
      name: "Siwan",
      city: "Siwan",
      state: "Bihar",
      stopIndex: 0,
      departureTime: "16:00",
      dayOffset: 0,
      distanceFromOrigin: 0,
      priceFromOrigin: 0,
      lowerSeaterPrice: 0,
      lowerSleeperPrice: 0,
      upperSleeperPrice: 0,
      lowerCouplePrice: 0,
      upperCouplePrice: 0,
    },
  });
  const kathmandu = await prisma.stop.create({
    data: {
      busId: bus.id,
      name: "Kathmandu",
      city: "Kathmandu",
      state: "Bagmati",
      stopIndex: 1,
      arrivalTime: "06:00",
      dayOffset: 1,
      distanceFromOrigin: 350,
      priceFromOrigin: 1000,
      lowerSeaterPrice: 800,
      lowerSleeperPrice: 1000,
      upperSleeperPrice: 1000,
      lowerCouplePrice: 2000,
      upperCouplePrice: 2000,
    },
  });

  // Boarding at origin, dropping at destination.
  await prisma.stopPoint.create({
    data: {
      stopId: siwan.id,
      type: "BOARDING",
      name: "Siwan Bus Park",
      landmark: "Near Railway Station",
      time: "16:00",
      pointOrder: 0,
    },
  });
  await prisma.stopPoint.create({
    data: {
      stopId: kathmandu.id,
      type: "DROPPING",
      name: "Kathmandu New Bus Park",
      landmark: "Gongabu",
      time: "06:00",
      pointOrder: 0,
    },
  });
  console.log("✅ Stops + points created: Siwan -> Kathmandu");

  // 5) Scheduled trips for the next 7 days so it shows up in search today.
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const tripDate = new Date(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
    );
    await prisma.trip.upsert({
      where: { busId_tripDate: { busId: bus.id, tripDate } },
      update: { status: "SCHEDULED" },
      create: { busId: bus.id, tripDate, status: "SCHEDULED" },
    });
  }
  console.log("✅ 7 scheduled trips created (today + next 6 days)");

  console.log("\n🎉 Done. Search Siwan -> Kathmandu for any of the next 7 days.");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding sleeper-test:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
