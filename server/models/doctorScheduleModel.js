const mongoose = require('mongoose');

const timeSlotSchema = new mongoose.Schema({
    startTime: {
        type: String,
        required: true,
    },
    endTime: {
        type: String,
        required: true,
    }
}, {
    _id: false
});

const dayScheduleSchema = new mongoose.Schema({
    day: {
        type: String,
        required: true,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
    },
    isAvailable: {
        type: Boolean,
        default: false,
    },
    slots: {
        type: [timeSlotSchema],
        default: [],
    }
}, {
    _id: false
});

const doctorScheduleSchema = new mongoose.Schema({
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'doctors',
        required: true,
        unique: true,
    },
    weeklySchedule: {
        type: [dayScheduleSchema],
        default: [
            { day: 'monday', isAvailable: false, slots: [] },
            { day: 'tuesday', isAvailable: false, slots: [] },
            { day: 'wednesday', isAvailable: false, slots: [] },
            { day: 'thursday', isAvailable: false, slots: [] },
            { day: 'friday', isAvailable: false, slots: [] },
            { day: 'saturday', isAvailable: false, slots: [] },
            { day: 'sunday', isAvailable: false, slots: [] },
        ],
    },
    slotDuration: {
        type: Number,
        default: 30,
        required: true,
    }
}, {
    timestamps: true,
});

const DoctorSchedule = mongoose.model('DoctorSchedule', doctorScheduleSchema);
module.exports = DoctorSchedule;
