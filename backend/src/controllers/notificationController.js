const notificationService = require('../services/notificationService');

const getUserNotifications = async (req, res) => {
    try {
        const userId = req.user.id; // Asumsi userId tersedia dari middleware otentikasi
        const isRead = req.query.isRead ? req.query.isRead === 'true' : undefined;
        const notifications = await notificationService.getNotifications(userId, isRead);
        res.status(200).json(notifications);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const notification = await notificationService.markNotificationAsRead(parseInt(id));
        res.status(200).json(notification);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getUserNotifications,
    markAsRead,
};