import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import Backup from './backend/models/Backup.js';
import Player from './backend/models/Player.js';
import Admin from './backend/models/Admin.js';
import Game from './backend/models/Game.js';
import Tournament from './backend/models/Tournament.js';
import SystemSetting from './backend/models/SystemSetting.js';
import ApiKey from './backend/models/ApiKey.js';
import ScheduledTask from './backend/models/ScheduledTask.js';
import Notification from './backend/models/Notification.js';
import AuditLog from './backend/models/AuditLog.js';
import * as backupController from './backend/controllers/backupController.js';

console.log('✅ All imports successful');
process.exit(0);
