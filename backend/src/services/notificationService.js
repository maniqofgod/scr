const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const createNotification = async (userId, type, message, relatedEntityId = null, relatedEntityType = null) => {
    try {
        const notification = await prisma.notification.create({
            data: {
                userId,
                type,
                message,
                relatedEntityId,
                relatedEntityType,
            },
        });
        return notification;
    } catch (error) {
        console.error('Error creating notification:', error);
        throw new Error('Could not create notification');
    }
};

const getNotifications = async (userId, isRead = undefined) => {
    try {
        const where = { userId };
        if (isRead !== undefined) {
            where.isRead = isRead;
        }
        const notifications = await prisma.notification.findMany({
            where,
            orderBy: {
                createdAt: 'desc',
            },
        });
        return notifications;
    } catch (error) {
        console.error('Error fetching notifications:', error);
        throw new Error('Could not fetch notifications');
    }
};

const markNotificationAsRead = async (notificationId) => {
    try {
        const notification = await prisma.notification.update({
            where: { id: notificationId },
            data: { isRead: true },
        });
        return notification;
    } catch (error) {
        console.error('Error marking notification as read:', error);
        throw new Error('Could not mark notification as read');
    }
};

module.exports = {
    createNotification,
    getNotifications,
    markNotificationAsRead,
};