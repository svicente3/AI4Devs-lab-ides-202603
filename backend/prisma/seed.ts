/**
 * Prisma seed script for development and testing
 * Usage: npx prisma db seed
 */

import { PrismaClient, CandidateStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clear existing data (for development only)
  await prisma.education.deleteMany({});
  await prisma.experience.deleteMany({});
  await prisma.candidate.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('🗑️  Cleared existing data');

  // Create test users
  const recruiter = await prisma.user.create({
    data: {
      email: 'recruiter@ats.com',
      name: 'John Recruiter',
    },
  });

  console.log('✅ Created test recruiter:', recruiter.email);

  // Create test candidates with education and experience
  const candidate1 = await prisma.candidate.create({
    data: {
      firstName: 'Alice',
      lastName: 'Johnson',
      email: 'alice.johnson@example.com',
      phone: '+1-555-0101',
      address: '123 Main St, San Francisco, CA 94105',
      status: CandidateStatus.PENDING,
      cvFilePath: '/uploads/alice_johnson_cv.pdf',
      education: {
        create: [
          {
            institution: 'Stanford University',
            degree: 'Bachelor of Science',
            fieldOfStudy: 'Computer Science',
            startDate: new Date('2016-09-01'),
            endDate: new Date('2020-05-31'),
            description: 'Graduated with honors, GPA 3.8',
          },
        ],
      },
      experience: {
        create: [
          {
            companyName: 'Tech Innovations Inc',
            jobTitle: 'Senior Software Engineer',
            startDate: new Date('2022-03-01'),
            description: 'Led backend development team, improved system performance by 40%',
            isCurrent: true,
          },
          {
            companyName: 'Digital Solutions Ltd',
            jobTitle: 'Software Engineer',
            startDate: new Date('2020-06-15'),
            endDate: new Date('2022-02-28'),
            description: 'Full-stack development, API design and implementation',
            isCurrent: false,
          },
        ],
      },
    },
    include: {
      education: true,
      experience: true,
    },
  });

  console.log('✅ Created candidate:', candidate1.email);

  const candidate2 = await prisma.candidate.create({
    data: {
      firstName: 'Bob',
      lastName: 'Smith',
      email: 'bob.smith@example.com',
      phone: '+1-555-0102',
      status: CandidateStatus.REVIEWED,
      cvFilePath: '/uploads/bob_smith_cv.docx',
      education: {
        create: [
          {
            institution: 'MIT',
            degree: 'Master of Science',
            fieldOfStudy: 'Data Science',
            startDate: new Date('2018-09-01'),
            endDate: new Date('2020-05-31'),
          },
          {
            institution: 'UC Berkeley',
            degree: 'Bachelor of Science',
            fieldOfStudy: 'Mathematics',
            startDate: new Date('2014-09-01'),
            endDate: new Date('2018-05-31'),
          },
        ],
      },
      experience: {
        create: [
          {
            companyName: 'Data Analytics Corp',
            jobTitle: 'Data Scientist',
            startDate: new Date('2020-06-01'),
            description: 'Machine learning models, data pipeline optimization',
            isCurrent: true,
          },
        ],
      },
    },
    include: {
      education: true,
      experience: true,
    },
  });

  console.log('✅ Created candidate:', candidate2.email);

  const candidate3 = await prisma.candidate.create({
    data: {
      firstName: 'Carol',
      lastName: 'Williams',
      email: 'carol.williams@example.com',
      status: CandidateStatus.REJECTED,
    },
  });

  console.log('✅ Created candidate:', candidate3.email);

  console.log('\n✨ Database seed completed successfully!');
  console.log('\n📊 Seeded data summary:');
  console.log(`   - Users: 1`);
  console.log(`   - Candidates: 3`);
  console.log(`   - Education records: 3`);
  console.log(`   - Experience records: 3`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
