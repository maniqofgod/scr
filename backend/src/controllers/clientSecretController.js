const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

// Encryption helpers
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key-here'; // Harus 32 karakter
const ALGORITHM = 'aes-256-cbc';

function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY.slice(0, 32)), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return { encryptedData: encrypted, iv: iv.toString('hex') };
}

function decrypt(encryptedData, ivHex) {
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY.slice(0, 32)), iv);
  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Get all client secrets
const getClientSecrets = async (req, res) => {
  try {
    const clientSecrets = await prisma.clientSecret.findMany({
      select: {
        id: true,
        name: true,
        platform: true,
        clientId: true,
        redirectUri: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
        // Jangan return clientSecret yang encrypted
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(clientSecrets);
  } catch (error) {
    console.error('Error fetching client secrets:', error);
    res.status(500).json({ error: 'Failed to fetch client secrets' });
  }
};

// Create new client secret
const createClientSecret = async (req, res) => {
  try {
    const { name, platform, clientId, clientSecret, redirectUri, isActive } = req.body;

    // Validasi input
    if (!name || !platform || !clientId || !clientSecret || !redirectUri) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Encrypt client secret
    const { encryptedData, iv } = encrypt(clientSecret);

    const newClientSecret = await prisma.clientSecret.create({
      data: {
        name,
        platform,
        clientId,
        clientSecret: encryptedData,
        iv,
        redirectUri,
        isActive: isActive !== undefined ? isActive : true
      },
      select: {
        id: true,
        name: true,
        platform: true,
        clientId: true,
        redirectUri: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      }
    });

    res.status(201).json(newClientSecret);
  } catch (error) {
    console.error('Error creating client secret:', error);

    // Handle unique constraint violation
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Client ID already exists for this platform' });
    }

    res.status(500).json({ error: 'Failed to create client secret' });
  }
};

// Update client secret
const updateClientSecret = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, platform, clientId, clientSecret, redirectUri, isActive } = req.body;

    // Validasi input
    if (!name || !platform || !clientId || !redirectUri) {
      return res.status(400).json({ error: 'Required fields are missing' });
    }

    const updateData = {
      name,
      platform,
      clientId,
      redirectUri,
      isActive: isActive !== undefined ? isActive : true
    };

    // Encrypt client secret jika disediakan
    if (clientSecret) {
      const { encryptedData, iv } = encrypt(clientSecret);
      updateData.clientSecret = encryptedData;
      updateData.iv = iv;
    }

    const updatedClientSecret = await prisma.clientSecret.update({
      where: { id: parseInt(id) },
      data: updateData,
      select: {
        id: true,
        name: true,
        platform: true,
        clientId: true,
        redirectUri: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      }
    });

    res.json(updatedClientSecret);
  } catch (error) {
    console.error('Error updating client secret:', error);

    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Client secret not found' });
    }

    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Client ID already exists for this platform' });
    }

    res.status(500).json({ error: 'Failed to update client secret' });
  }
};

// Delete client secret
const deleteClientSecret = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.clientSecret.delete({
      where: { id: parseInt(id) }
    });

    res.json({ message: 'Client secret deleted successfully' });
  } catch (error) {
    console.error('Error deleting client secret:', error);

    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Client secret not found' });
    }

    res.status(500).json({ error: 'Failed to delete client secret' });
  }
};

// Get client secret by platform (untuk internal use)
const getClientSecretByPlatform = async (platform) => {
  try {
    const clientSecret = await prisma.clientSecret.findFirst({
      where: {
        platform,
        isActive: true
      }
    });

    if (!clientSecret) {
      return null;
    }

    // Decrypt client secret
    const decryptedSecret = decrypt(clientSecret.clientSecret, clientSecret.iv);

    return {
      ...clientSecret,
      clientSecret: decryptedSecret
    };
  } catch (error) {
    console.error('Error fetching client secret by platform:', error);
    return null;
  }
};

// Get client secret by ID (untuk internal use)
const getClientSecretById = async (id) => {
  try {
    const clientSecret = await prisma.clientSecret.findFirst({
      where: {
        id: parseInt(id),
        platform: 'youtube',
        isActive: true
      }
    });

    if (!clientSecret) {
      return null;
    }

    // Decrypt client secret
    const decryptedSecret = decrypt(clientSecret.clientSecret, clientSecret.iv);

    return {
      ...clientSecret,
      clientSecret: decryptedSecret
    };
  } catch (error) {
    console.error('Error fetching client secret by ID:', error);
    return null;
  }
};

module.exports = {
  getClientSecrets,
  createClientSecret,
  updateClientSecret,
  deleteClientSecret,
  getClientSecretByPlatform,
  getClientSecretById
};