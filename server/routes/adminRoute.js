const express = require('express');
const router = express.Router();
const Doctor = require("../models/doctorModel");
const User = require("../models/userModel");
const DoctorSchedule = require("../models/doctorScheduleModel");
const Appointment = require("../models/appointmentModel");
const authMiddleware = require("../middlewares/authMiddleware");
const moment = require('moment');

router.get("/get-all-doctors", authMiddleware, async(req, res) => {
    try{
        const doctors = await Doctor.find({});
        console.log(doctors);
        res.status(200).send({
            message: "Doctors fetched successfully",
            success: true,
            data: doctors,
        });
    }catch(error){
        console.log(error);
        res.status(500).send({
            message: "Error applying doctor account",
            success: false,
            error,
        });
    }
});

router.get("/get-all-users", authMiddleware, async(req, res) => {
    try{
        const users = await User.find({});
        console.log(users);
        res.status(200).send({
            message: "Users fetched successfully",
            success: true,
            data: users,
        });
    }catch(error){
        console.log(error);
        res.status(500).send({
            message: "Error applying doctor account",
            success: false,
            error,
        });
    }
});

router.post("/change-doctor-account-status", authMiddleware, async(req, res) => {
    try{
        const {doctorId, status} = req.body;
        const doctor = await Doctor.findByIdAndUpdate(doctorId, {
            status,
        });

        console.log(doctor);

        const user = await User.findOne({_id: doctor.userId});

        console.log(user);

        const unseenNotifications = user.unseenNotifications;
        unseenNotifications.push({
            type: "new-doctor-request-changed",
            message: `Your doctor account has been ${status}`,
            onClickPath: "/notifications",
        })
        user.isDoctor = status === "approved" ? true : false;
        await user.save();

        res.status(200).send({
            message: "Doctor status updated successfully",
            success: true,
            data: doctor,
        });
    }catch(error){
        console.log(error);
        res.status(500).send({
            message: "Error applying doctor account",
            success: false,
            error,
        });
    }
});

router.get("/get-doctor-schedule/:doctorId", authMiddleware, async(req, res) => {
    try {
        const { doctorId } = req.params;
        let schedule = await DoctorSchedule.findOne({ doctorId });
        
        if (!schedule) {
            schedule = new DoctorSchedule({ doctorId });
            await schedule.save();
        }
        
        res.status(200).send({
            success: true,
            message: "Doctor schedule fetched successfully",
            data: schedule,
        });
    } catch(error) {
        console.log(error);
        res.status(500).send({
            message: "Error fetching doctor schedule",
            success: false,
            error,
        });
    }
});

router.post("/update-doctor-schedule", authMiddleware, async(req, res) => {
    try {
        const { doctorId, weeklySchedule, slotDuration } = req.body;
        
        const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        
        if (weeklySchedule) {
            for (const daySchedule of weeklySchedule) {
                if (!validDays.includes(daySchedule.day)) {
                    return res.status(400).send({
                        message: "Invalid day in schedule",
                        success: false,
                    });
                }
                
                if (daySchedule.slots) {
                    for (const slot of daySchedule.slots) {
                        const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
                        if (!timeRegex.test(slot.startTime) || !timeRegex.test(slot.endTime)) {
                            return res.status(400).send({
                                message: "Invalid time format. Use HH:mm",
                                success: false,
                            });
                        }
                        
                        if (moment(slot.startTime, "HH:mm").isSameOrAfter(moment(slot.endTime, "HH:mm"))) {
                            return res.status(400).send({
                                message: "End time must be after start time",
                                success: false,
                            });
                        }
                    }
                }
            }
        }
        
        const updateData = {};
        if (weeklySchedule) updateData.weeklySchedule = weeklySchedule;
        if (slotDuration !== undefined) updateData.slotDuration = slotDuration;
        
        const schedule = await DoctorSchedule.findOneAndUpdate(
            { doctorId },
            updateData,
            { new: true, upsert: true }
        );
        
        res.status(200).send({
            success: true,
            message: "Doctor schedule updated successfully",
            data: schedule,
        });
    } catch(error) {
        console.log(error);
        res.status(500).send({
            message: "Error updating doctor schedule",
            success: false,
            error,
        });
    }
});

const generateTimeSlots = (startTime, endTime, durationMinutes) => {
    const slots = [];
    let current = moment(startTime, "HH:mm");
    const end = moment(endTime, "HH:mm");
    
    while (current.isBefore(end)) {
        const next = moment(current).add(durationMinutes, 'minutes');
        if (next.isAfter(end)) break;
        
        slots.push({
            startTime: current.format("HH:mm"),
            endTime: next.format("HH:mm"),
        });
        
        current = next;
    }
    
    return slots;
};

const getDayName = (date) => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[moment(date, "DD-MM-YYYY").day()];
};

const isTimeInSlot = (time, slot) => {
    const t = moment(time, "HH:mm");
    const start = moment(slot.startTime, "HH:mm");
    const end = moment(slot.endTime, "HH:mm");
    return t.isSameOrAfter(start) && t.isBefore(end);
};

router.post("/get-available-slots", authMiddleware, async(req, res) => {
    try {
        const { doctorId, date } = req.body;
        
        if (!doctorId || !date) {
            return res.status(400).send({
                message: "DoctorId and date are required",
                success: false,
            });
        }
        
        const dayName = getDayName(date);
        
        let schedule = await DoctorSchedule.findOne({ doctorId });
        
        if (!schedule) {
            schedule = new DoctorSchedule({ doctorId });
            await schedule.save();
        }
        
        const daySchedule = schedule.weeklySchedule.find(d => d.day === dayName);
        
        if (!daySchedule || !daySchedule.isAvailable || daySchedule.slots.length === 0) {
            return res.status(200).send({
                success: true,
                message: "Doctor is not available on this day",
                data: {
                    availableSlots: [],
                    bookedSlots: [],
                    isAvailable: false,
                },
            });
        }
        
        let allSlots = [];
        for (const slot of daySchedule.slots) {
            const generatedSlots = generateTimeSlots(slot.startTime, slot.endTime, schedule.slotDuration);
            allSlots = [...allSlots, ...generatedSlots];
        }
        
        const dateISO = moment(date, "DD-MM-YYYY").toISOString();
        const existingAppointments = await Appointment.find({
            doctorId,
            date: dateISO,
            status: { $in: ['pending', 'approved'] }
        });
        
        const bookedSlots = existingAppointments.map(apt => ({
            time: moment(apt.time).format("HH:mm"),
            patient: apt.userInfo?.name || 'Unknown',
        }));
        
        const bookedTimes = bookedSlots.map(b => b.time);
        
        const availableSlots = allSlots.filter(slot => {
            return !bookedTimes.some(bookedTime => isTimeInSlot(bookedTime, slot));
        });
        
        res.status(200).send({
            success: true,
            message: "Available slots fetched successfully",
            data: {
                availableSlots,
                bookedSlots,
                allSlots,
                isAvailable: true,
                slotDuration: schedule.slotDuration,
            },
        });
    } catch(error) {
        console.log(error);
        res.status(500).send({
            message: "Error fetching available slots",
            success: false,
            error,
        });
    }
});

module.exports = router;