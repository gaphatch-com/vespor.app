import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

// 20 Indian universities for the onboarding registry.
const universities: {
  name: string
  shortName: string
  city: string
  state: string
  type: string
}[] = [
  { name: "Indian Institute of Technology Bombay", shortName: "IIT Bombay", city: "Mumbai", state: "Maharashtra", type: "IIT" },
  { name: "Indian Institute of Technology Delhi", shortName: "IIT Delhi", city: "New Delhi", state: "Delhi", type: "IIT" },
  { name: "Indian Institute of Technology Madras", shortName: "IIT Madras", city: "Chennai", state: "Tamil Nadu", type: "IIT" },
  { name: "Indian Institute of Technology Kanpur", shortName: "IIT Kanpur", city: "Kanpur", state: "Uttar Pradesh", type: "IIT" },
  { name: "Indian Institute of Science", shortName: "IISc", city: "Bengaluru", state: "Karnataka", type: "Deemed" },
  { name: "University of Delhi", shortName: "DU", city: "New Delhi", state: "Delhi", type: "Central" },
  { name: "Jawaharlal Nehru University", shortName: "JNU", city: "New Delhi", state: "Delhi", type: "Central" },
  { name: "Banaras Hindu University", shortName: "BHU", city: "Varanasi", state: "Uttar Pradesh", type: "Central" },
  { name: "Jamia Millia Islamia", shortName: "JMI", city: "New Delhi", state: "Delhi", type: "Central" },
  { name: "University of Hyderabad", shortName: "UoH", city: "Hyderabad", state: "Telangana", type: "Central" },
  { name: "Anna University", shortName: "Anna Univ", city: "Chennai", state: "Tamil Nadu", type: "State" },
  { name: "Savitribai Phule Pune University", shortName: "SPPU", city: "Pune", state: "Maharashtra", type: "State" },
  { name: "University of Mumbai", shortName: "MU", city: "Mumbai", state: "Maharashtra", type: "State" },
  { name: "Jadavpur University", shortName: "JU", city: "Kolkata", state: "West Bengal", type: "State" },
  { name: "Birla Institute of Technology and Science Pilani", shortName: "BITS Pilani", city: "Pilani", state: "Rajasthan", type: "Deemed" },
  { name: "Vellore Institute of Technology", shortName: "VIT", city: "Vellore", state: "Tamil Nadu", type: "Deemed" },
  { name: "Manipal Academy of Higher Education", shortName: "MAHE", city: "Manipal", state: "Karnataka", type: "Deemed" },
  { name: "SRM Institute of Science and Technology", shortName: "SRMIST", city: "Chennai", state: "Tamil Nadu", type: "Deemed" },
  { name: "Amity University", shortName: "Amity", city: "Noida", state: "Uttar Pradesh", type: "Private" },
  { name: "National Institute of Technology Tiruchirappalli", shortName: "NIT Trichy", city: "Tiruchirappalli", state: "Tamil Nadu", type: "NIT" },
]

async function main() {
  console.log("🌱 Seeding universities…")
  for (const u of universities) {
    await prisma.university.upsert({
      where: { name: u.name },
      update: { shortName: u.shortName, city: u.city, state: u.state, type: u.type },
      create: u,
    })
  }
  const count = await prisma.university.count()
  console.log(`✅ Universities in DB: ${count}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
