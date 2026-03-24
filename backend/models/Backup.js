import mongoose from 'mongoose';

const backupSchema = new mongoose.Schema({
    filename: {
        type: String,
        required: true
    },
    size: {
        type: Number,
        default: 0
    },
    includes: {
        type: [String],
        default: []
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'completed', 'failed'],
        default: 'pending'
    },
    error: String,
    path: String
}, {
    timestamps: true
});

const Backup = mongoose.model('Backup', backupSchema);
export default Backup;
