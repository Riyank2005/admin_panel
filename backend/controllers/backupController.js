import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import Backup from '../models/Backup.js';
import Player from '../models/Player.js';
import Admin from '../models/Admin.js';
import Game from '../models/Game.js';
import Tournament from '../models/Tournament.js';
import SystemSetting from '../models/SystemSetting.js';
import ApiKey from '../models/ApiKey.js';
import ScheduledTask from '../models/ScheduledTask.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';

const BACKUP_DIR = path.join(process.cwd(), 'backups');

// Ensure backup directory exists
if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

export const listBackups = async (req, res) => {
    try {
        const backups = await Backup.find().sort({ createdAt: -1 });
        res.json({ backups });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const createBackup = async (req, res) => {
    const { options } = req.body;
    const timestamp = Date.now();
    const filename = `backup-${timestamp}.json`;
    const filePath = path.join(BACKUP_DIR, filename);

    try {
        const backupData = {
            metadata: {
                createdAt: new Date(),
                options,
                version: '1.0.0'
            },
            data: {}
        };

        const includes = [];

        if (options.users) {
            backupData.data.players = await Player.find().lean();
            backupData.data.admins = await Admin.find().lean();
            includes.push('Users');
        }
        if (options.games) {
            backupData.data.games = await Game.find().lean();
            backupData.data.tournaments = await Tournament.find().lean();
            includes.push('Games');
        }
        if (options.settings) {
            backupData.data.settings = await SystemSetting.find().lean();
            backupData.data.apiKeys = await ApiKey.find().lean();
            backupData.data.tasks = await ScheduledTask.find().lean();
            includes.push('Settings');
        }
        if (options.notifications) {
            backupData.data.notifications = await Notification.find().lean();
            includes.push('Notifications');
        }
        if (options.auditLogs) {
            backupData.data.auditLogs = await AuditLog.find().lean();
            includes.push('Audit Logs');
        }

        fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2));
        const stats = fs.statSync(filePath);

        const backup = await Backup.create({
            filename,
            size: stats.size,
            includes,
            createdBy: req.admin?._id || req.user?._id, // Support both if needed, but usually admin
            status: 'completed',
            path: filePath
        });

        res.json({ message: 'Backup created successfully', backup });
    } catch (error) {
        console.error('Backup creation failed:', error);
        res.status(500).json({ error: 'Backup creation failed: ' + error.message });
    }
};

export const restoreBackup = async (req, res) => {
    const { backupId } = req.body;

    try {
        const backup = await Backup.findById(backupId);
        if (!backup) {
            return res.status(404).json({ error: 'Backup not found' });
        }

        if (!fs.existsSync(backup.path)) {
            return res.status(404).json({ error: 'Backup file missing on disk' });
        }

        const backupData = JSON.parse(fs.readFileSync(backup.path, 'utf8'));
        const { data } = backupData;

        // Restore data based on what's in the backup
        // Note: For simplicity, we are deleting existing data and inserting backup data.
        // In a real scenario, you might want more sophisticated merging.

        if (data.players) {
            await Player.deleteMany({});
            await Player.insertMany(data.players);
        }
        if (data.admins) {
            await Admin.deleteMany({});
            await Admin.insertMany(data.admins);
        }
        if (data.games) {
            await Game.deleteMany({});
            await Game.insertMany(data.games);
        }
        if (data.tournaments) {
            await Tournament.deleteMany({});
            await Tournament.insertMany(data.tournaments);
        }
        if (data.settings) {
            await SystemSetting.deleteMany({});
            await SystemSetting.insertMany(data.settings);
        }
        if (data.apiKeys) {
            await ApiKey.deleteMany({});
            await ApiKey.insertMany(data.apiKeys);
        }
        if (data.tasks) {
            await ScheduledTask.deleteMany({});
            await ScheduledTask.insertMany(data.tasks);
        }
        if (data.notifications) {
            await Notification.deleteMany({});
            await Notification.insertMany(data.notifications);
        }
        if (data.auditLogs) {
            await AuditLog.deleteMany({});
            await AuditLog.insertMany(data.auditLogs);
        }

        res.json({ message: 'Backup restored successfully' });
    } catch (error) {
        console.error('Restore failed:', error);
        res.status(500).json({ error: 'Restore failed: ' + error.message });
    }
};

export const downloadBackup = async (req, res) => {
    const { backupId } = req.params;

    try {
        const backup = await Backup.findById(backupId);
        if (!backup || !fs.existsSync(backup.path)) {
            return res.status(404).json({ error: 'Backup not found' });
        }

        res.download(backup.path, backup.filename);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const deleteBackup = async (req, res) => {
    const { backupId } = req.params;

    try {
        const backup = await Backup.findById(backupId);
        if (backup) {
            if (fs.existsSync(backup.path)) {
                fs.unlinkSync(backup.path);
            }
            await Backup.findByIdAndDelete(backupId);
        }
        res.json({ message: 'Backup deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
