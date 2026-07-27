import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

// Indian universities for the onboarding registry — the original 20, plus a
// broader spread across states (extra depth in Karnataka) added later.
const universities: {
  name: string
  shortName: string
  city: string
  state: string
  type: string
}[] = [
  {
    name: "Indian Institute of Technology Bombay",
    shortName: "IIT Bombay",
    city: "Mumbai",
    state: "Maharashtra",
    type: "IIT",
  },
  {
    name: "Indian Institute of Technology Delhi",
    shortName: "IIT Delhi",
    city: "New Delhi",
    state: "Delhi",
    type: "IIT",
  },
  {
    name: "Indian Institute of Technology Madras",
    shortName: "IIT Madras",
    city: "Chennai",
    state: "Tamil Nadu",
    type: "IIT",
  },
  {
    name: "Indian Institute of Technology Kanpur",
    shortName: "IIT Kanpur",
    city: "Kanpur",
    state: "Uttar Pradesh",
    type: "IIT",
  },
  {
    name: "Indian Institute of Science",
    shortName: "IISc",
    city: "Bengaluru",
    state: "Karnataka",
    type: "Deemed",
  },
  {
    name: "University of Delhi",
    shortName: "DU",
    city: "New Delhi",
    state: "Delhi",
    type: "Central",
  },
  {
    name: "Jawaharlal Nehru University",
    shortName: "JNU",
    city: "New Delhi",
    state: "Delhi",
    type: "Central",
  },
  {
    name: "Banaras Hindu University",
    shortName: "BHU",
    city: "Varanasi",
    state: "Uttar Pradesh",
    type: "Central",
  },
  {
    name: "Jamia Millia Islamia",
    shortName: "JMI",
    city: "New Delhi",
    state: "Delhi",
    type: "Central",
  },
  {
    name: "University of Hyderabad",
    shortName: "UoH",
    city: "Hyderabad",
    state: "Telangana",
    type: "Central",
  },
  {
    name: "Anna University",
    shortName: "Anna Univ",
    city: "Chennai",
    state: "Tamil Nadu",
    type: "State",
  },
  {
    name: "Savitribai Phule Pune University",
    shortName: "SPPU",
    city: "Pune",
    state: "Maharashtra",
    type: "State",
  },
  {
    name: "University of Mumbai",
    shortName: "MU",
    city: "Mumbai",
    state: "Maharashtra",
    type: "State",
  },
  {
    name: "Jadavpur University",
    shortName: "JU",
    city: "Kolkata",
    state: "West Bengal",
    type: "State",
  },
  {
    name: "Birla Institute of Technology and Science Pilani",
    shortName: "BITS Pilani",
    city: "Pilani",
    state: "Rajasthan",
    type: "Deemed",
  },
  {
    name: "Vellore Institute of Technology",
    shortName: "VIT",
    city: "Vellore",
    state: "Tamil Nadu",
    type: "Deemed",
  },
  {
    name: "Manipal Academy of Higher Education",
    shortName: "MAHE",
    city: "Manipal",
    state: "Karnataka",
    type: "Deemed",
  },
  {
    name: "SRM Institute of Science and Technology",
    shortName: "SRMIST",
    city: "Chennai",
    state: "Tamil Nadu",
    type: "Deemed",
  },
  {
    name: "Amity University",
    shortName: "Amity",
    city: "Noida",
    state: "Uttar Pradesh",
    type: "Private",
  },
  {
    name: "National Institute of Technology Tiruchirappalli",
    shortName: "NIT Trichy",
    city: "Tiruchirappalli",
    state: "Tamil Nadu",
    type: "NIT",
  },

  // Karnataka — deeper coverage beyond IISc/Manipal.
  {
    name: "R V College of Engineering",
    shortName: "RVCE",
    city: "Bengaluru",
    state: "Karnataka",
    type: "Private",
  },
  {
    name: "PES University",
    shortName: "PES University",
    city: "Bengaluru",
    state: "Karnataka",
    type: "Private",
  },
  {
    name: "BMS College of Engineering",
    shortName: "BMSCE",
    city: "Bengaluru",
    state: "Karnataka",
    type: "Private",
  },
  {
    name: "M S Ramaiah Institute of Technology",
    shortName: "MSRIT",
    city: "Bengaluru",
    state: "Karnataka",
    type: "Private",
  },
  {
    name: "National Institute of Technology Karnataka",
    shortName: "NITK Surathkal",
    city: "Surathkal",
    state: "Karnataka",
    type: "NIT",
  },
  {
    name: "International Institute of Information Technology Bangalore",
    shortName: "IIIT Bangalore",
    city: "Bengaluru",
    state: "Karnataka",
    type: "Deemed",
  },
  {
    name: "Visvesvaraya Technological University",
    shortName: "VTU",
    city: "Belagavi",
    state: "Karnataka",
    type: "State",
  },
  {
    name: "Bangalore University",
    shortName: "Bangalore Univ",
    city: "Bengaluru",
    state: "Karnataka",
    type: "State",
  },
  {
    name: "Christ University",
    shortName: "Christ",
    city: "Bengaluru",
    state: "Karnataka",
    type: "Deemed",
  },
  {
    name: "Jain (Deemed-to-be University)",
    shortName: "Jain University",
    city: "Bengaluru",
    state: "Karnataka",
    type: "Deemed",
  },
  {
    name: "Mangalore University",
    shortName: "Mangalore Univ",
    city: "Mangaluru",
    state: "Karnataka",
    type: "State",
  },
  {
    name: "Yenepoya (Deemed to be University)",
    shortName: "Yenepoya",
    city: "Mangaluru",
    state: "Karnataka",
    type: "Deemed",
  },
  {
    name: "Mangalore Institute of Technology and Engineering",
    shortName: "MITE",
    city: "Moodabidri",
    state: "Karnataka",
    type: "Private",
  },

  // Rest of India — filling in states that had no representation yet.
  {
    name: "Indian Institute of Technology Kharagpur",
    shortName: "IIT Kharagpur",
    city: "Kharagpur",
    state: "West Bengal",
    type: "IIT",
  },
  {
    name: "Indian Institute of Technology Roorkee",
    shortName: "IIT Roorkee",
    city: "Roorkee",
    state: "Uttarakhand",
    type: "IIT",
  },
  {
    name: "Indian Institute of Technology Guwahati",
    shortName: "IIT Guwahati",
    city: "Guwahati",
    state: "Assam",
    type: "IIT",
  },
  {
    name: "Indian Institute of Technology (BHU) Varanasi",
    shortName: "IIT BHU",
    city: "Varanasi",
    state: "Uttar Pradesh",
    type: "IIT",
  },
  {
    name: "Indian Institute of Technology Hyderabad",
    shortName: "IIT Hyderabad",
    city: "Hyderabad",
    state: "Telangana",
    type: "IIT",
  },
  {
    name: "Indian Institute of Technology Patna",
    shortName: "IIT Patna",
    city: "Patna",
    state: "Bihar",
    type: "IIT",
  },
  {
    name: "National Institute of Technology Warangal",
    shortName: "NIT Warangal",
    city: "Warangal",
    state: "Telangana",
    type: "NIT",
  },
  {
    name: "National Institute of Technology Rourkela",
    shortName: "NIT Rourkela",
    city: "Rourkela",
    state: "Odisha",
    type: "NIT",
  },
  {
    name: "National Institute of Technology Calicut",
    shortName: "NIT Calicut",
    city: "Kozhikode",
    state: "Kerala",
    type: "NIT",
  },
  {
    name: "Malaviya National Institute of Technology Jaipur",
    shortName: "MNIT Jaipur",
    city: "Jaipur",
    state: "Rajasthan",
    type: "NIT",
  },
  {
    name: "Delhi Technological University",
    shortName: "DTU",
    city: "New Delhi",
    state: "Delhi",
    type: "State",
  },
  {
    name: "Netaji Subhas University of Technology",
    shortName: "NSUT",
    city: "New Delhi",
    state: "Delhi",
    type: "State",
  },
  {
    name: "Panjab University",
    shortName: "Panjab Univ",
    city: "Chandigarh",
    state: "Chandigarh",
    type: "Central",
  },
  {
    name: "Punjab Engineering College",
    shortName: "PEC Chandigarh",
    city: "Chandigarh",
    state: "Chandigarh",
    type: "Deemed",
  },
  {
    name: "Thapar Institute of Engineering and Technology",
    shortName: "Thapar",
    city: "Patiala",
    state: "Punjab",
    type: "Deemed",
  },
  {
    name: "Lovely Professional University",
    shortName: "LPU",
    city: "Phagwara",
    state: "Punjab",
    type: "Private",
  },
  {
    name: "Chandigarh University",
    shortName: "CU",
    city: "Mohali",
    state: "Punjab",
    type: "Private",
  },
  {
    name: "Nirma University",
    shortName: "Nirma",
    city: "Ahmedabad",
    state: "Gujarat",
    type: "Private",
  },
  {
    name: "Gujarat Technological University",
    shortName: "GTU",
    city: "Ahmedabad",
    state: "Gujarat",
    type: "State",
  },
  {
    name: "Maulana Azad National Institute of Technology Bhopal",
    shortName: "MANIT Bhopal",
    city: "Bhopal",
    state: "Madhya Pradesh",
    type: "NIT",
  },
  {
    name: "Cochin University of Science and Technology",
    shortName: "CUSAT",
    city: "Kochi",
    state: "Kerala",
    type: "State",
  },
  {
    name: "University of Kerala",
    shortName: "Kerala Univ",
    city: "Thiruvananthapuram",
    state: "Kerala",
    type: "State",
  },
  {
    name: "Kalinga Institute of Industrial Technology",
    shortName: "KIIT",
    city: "Bhubaneswar",
    state: "Odisha",
    type: "Deemed",
  },
  {
    name: "Birla Institute of Technology Mesra",
    shortName: "BIT Mesra",
    city: "Ranchi",
    state: "Jharkhand",
    type: "Deemed",
  },
  {
    name: "Gauhati University",
    shortName: "Gauhati Univ",
    city: "Guwahati",
    state: "Assam",
    type: "State",
  },
  {
    name: "Osmania University",
    shortName: "OU",
    city: "Hyderabad",
    state: "Telangana",
    type: "State",
  },
  {
    name: "Jawaharlal Nehru Technological University Hyderabad",
    shortName: "JNTUH",
    city: "Hyderabad",
    state: "Telangana",
    type: "State",
  },
  {
    name: "Andhra University",
    shortName: "AU",
    city: "Visakhapatnam",
    state: "Andhra Pradesh",
    type: "State",
  },
  {
    name: "Symbiosis International (Deemed University)",
    shortName: "Symbiosis",
    city: "Pune",
    state: "Maharashtra",
    type: "Deemed",
  },
  {
    name: "Goa University",
    shortName: "Goa Univ",
    city: "Panaji",
    state: "Goa",
    type: "State",
  },
  {
    name: "Chhattisgarh Swami Vivekanand Technical University",
    shortName: "CSVTU",
    city: "Bhilai",
    state: "Chhattisgarh",
    type: "State",
  },
  {
    name: "University of Jammu",
    shortName: "Jammu Univ",
    city: "Jammu",
    state: "Jammu and Kashmir",
    type: "State",
  },
]

// System grading scales. Grading is per-user data, never hardcoded — an app
// that assumes a 10-point scale only works in one country. `key` is a stable
// slug so the seed is re-runnable and the frontend can reference a scale
// without knowing its cuid.
//
// `minPercent`/`maxPercent` bands are only used to *suggest* a letter from a
// raw mark; scales without published bands leave them null and simply offer no
// suggestion. Bands are half-open in practice: each max equals the next band's
// min, and `suggestGrade` returns the first match with entries ordered
// best-first, so a boundary mark lands in the higher band.
const gradeScales: {
  key: string
  name: string
  kind: "POINTS" | "GPA" | "PERCENTAGE" | "CLASSIFICATION"
  maxValue: number
  regionHint: string | null
  inverted?: boolean
  entries: {
    letter: string
    value: number
    minPercent?: number
    maxPercent?: number
    isFailing?: boolean
  }[]
}[] = [
  {
    key: "10-point",
    name: "10-point (India)",
    kind: "POINTS",
    maxValue: 10,
    regionHint: "IN",
    entries: [
      { letter: "O", value: 10, minPercent: 90, maxPercent: 100 },
      { letter: "A+", value: 9, minPercent: 80, maxPercent: 90 },
      { letter: "A", value: 8, minPercent: 70, maxPercent: 80 },
      { letter: "B+", value: 7, minPercent: 60, maxPercent: 70 },
      { letter: "B", value: 6, minPercent: 55, maxPercent: 60 },
      { letter: "C", value: 5, minPercent: 50, maxPercent: 55 },
      { letter: "P", value: 4, minPercent: 40, maxPercent: 50 },
      { letter: "F", value: 0, minPercent: 0, maxPercent: 40, isFailing: true },
    ],
  },
  {
    key: "gpa-4",
    name: "4.0 GPA (US)",
    kind: "GPA",
    maxValue: 4,
    regionHint: "US",
    entries: [
      { letter: "A", value: 4.0, minPercent: 93, maxPercent: 100 },
      { letter: "A-", value: 3.7, minPercent: 90, maxPercent: 93 },
      { letter: "B+", value: 3.3, minPercent: 87, maxPercent: 90 },
      { letter: "B", value: 3.0, minPercent: 83, maxPercent: 87 },
      { letter: "B-", value: 2.7, minPercent: 80, maxPercent: 83 },
      { letter: "C+", value: 2.3, minPercent: 77, maxPercent: 80 },
      { letter: "C", value: 2.0, minPercent: 73, maxPercent: 77 },
      { letter: "C-", value: 1.7, minPercent: 70, maxPercent: 73 },
      { letter: "D+", value: 1.3, minPercent: 67, maxPercent: 70 },
      { letter: "D", value: 1.0, minPercent: 60, maxPercent: 67 },
      { letter: "F", value: 0, minPercent: 0, maxPercent: 60, isFailing: true },
    ],
  },
  {
    // No nationally published percentage bands — each institution sets its own,
    // so this scale suggests nothing and the student picks the letter.
    key: "gpa-43",
    name: "4.3 GPA (Canada)",
    kind: "GPA",
    maxValue: 4.3,
    regionHint: "CA",
    entries: [
      { letter: "A+", value: 4.3 },
      { letter: "A", value: 4.0 },
      { letter: "A-", value: 3.7 },
      { letter: "B+", value: 3.3 },
      { letter: "B", value: 3.0 },
      { letter: "B-", value: 2.7 },
      { letter: "C+", value: 2.3 },
      { letter: "C", value: 2.0 },
      { letter: "C-", value: 1.7 },
      { letter: "D", value: 1.0 },
      { letter: "F", value: 0, isFailing: true },
    ],
  },
  {
    // Inverted: 1.0 is the best grade and 5.0 is a fail. Only presentation
    // changes — the credit-weighted average works the same either way.
    key: "german",
    name: "5-point (Germany)",
    kind: "POINTS",
    maxValue: 5,
    regionHint: "DE",
    inverted: true,
    entries: [
      { letter: "1.0", value: 1.0 },
      { letter: "1.3", value: 1.3 },
      { letter: "1.7", value: 1.7 },
      { letter: "2.0", value: 2.0 },
      { letter: "2.3", value: 2.3 },
      { letter: "2.7", value: 2.7 },
      { letter: "3.0", value: 3.0 },
      { letter: "3.3", value: 3.3 },
      { letter: "3.7", value: 3.7 },
      { letter: "4.0", value: 4.0 },
      { letter: "5.0", value: 5.0, isFailing: true },
    ],
  },
  {
    key: "uk",
    name: "Honours classification (UK)",
    kind: "CLASSIFICATION",
    maxValue: 100,
    regionHint: "GB",
    entries: [
      { letter: "First", value: 75 },
      { letter: "2:1", value: 65 },
      { letter: "2:2", value: 55 },
      { letter: "Third", value: 45 },
      { letter: "Fail", value: 20, isFailing: true },
    ],
  },
  {
    // The escape hatch: the grade *is* the percentage, no letters involved.
    key: "percentage",
    name: "Percentage",
    kind: "PERCENTAGE",
    maxValue: 100,
    regionHint: null,
    entries: [],
  },
]

async function main() {
  console.log("🌱 Seeding universities…")
  for (const u of universities) {
    await prisma.university.upsert({
      where: { name: u.name },
      update: {
        shortName: u.shortName,
        city: u.city,
        state: u.state,
        type: u.type,
      },
      create: u,
    })
  }
  const count = await prisma.university.count()
  console.log(`✅ Universities in DB: ${count}`)

  console.log("🌱 Seeding grade scales…")
  for (const s of gradeScales) {
    const scale = await prisma.gradeScale.upsert({
      where: { key: s.key },
      update: {
        name: s.name,
        kind: s.kind,
        maxValue: s.maxValue,
        regionHint: s.regionHint,
        inverted: s.inverted ?? false,
        isSystem: true,
      },
      create: {
        key: s.key,
        name: s.name,
        kind: s.kind,
        maxValue: s.maxValue,
        regionHint: s.regionHint,
        inverted: s.inverted ?? false,
        isSystem: true,
      },
    })

    // Entries are replaced wholesale rather than merged: a letter removed from
    // the definition above must disappear from the database too, and results
    // already recorded keep their own snapshotted gradeValue regardless.
    await prisma.gradeScaleEntry.deleteMany({ where: { scaleId: scale.id } })
    if (s.entries.length > 0) {
      await prisma.gradeScaleEntry.createMany({
        data: s.entries.map((e, i) => ({
          scaleId: scale.id,
          letter: e.letter,
          value: e.value,
          minPercent: e.minPercent ?? null,
          maxPercent: e.maxPercent ?? null,
          isFailing: e.isFailing ?? false,
          sort: i,
        })),
      })
    }
  }
  const scaleCount = await prisma.gradeScale.count({
    where: { isSystem: true },
  })
  console.log(`✅ System grade scales in DB: ${scaleCount}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
