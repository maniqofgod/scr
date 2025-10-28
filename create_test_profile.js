const { PrismaClient } = require('./backend/node_modules/@prisma/client');

const prisma = new PrismaClient();

async function createTestProfile() {
  try {
    console.log('Creating test Facebook profile directly in database...');

    // Check if user exists first
    const users = await prisma.user.findMany();
    console.log('Users found:', users.length);

    let userId = 1; // Default
    if (users.length > 0) {
      userId = users[0].id;
      console.log('Using user ID:', userId);
    } else {
      console.log('No users found, creating admin user first...');

      const bcrypt = require('./backend/node_modules/bcryptjs');
      const hashedPassword = await bcrypt.hash('admin123', 10);

      const adminUser = await prisma.user.create({
        data: {
          username: 'admin',
          email: 'admin@example.com',
          password: hashedPassword,
          role: 'admin'
        }
      });

      userId = adminUser.id;
      console.log('Admin user created with ID:', userId);
    }

    // Create test profile
    const profile = await prisma.facebookProfile.create({
      data: {
        userId: userId,
        name: 'Test Facebook Page',
        pageId: '123456789',
        accessToken: 'test_token_12345',
        isValid: null,
        isActive: true
      },
      select: {
        id: true,
        name: true,
        pageId: true,
        isValid: true,
        createdAt: true
      }
    });

    console.log('✅ Test profile created successfully!');
    console.log('Profile:', profile);

    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Error creating profile:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

createTestProfile();