const express = require("express");
const router = express.Router();
const User = require("../models/userModel");
const Doctor = require("../models/doctorModel");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middlewares/authMiddleware");
const Appointment = require("../models/appointmentModel");
const DoctorSchedule = require("../models/doctorScheduleModel");
const moment = require('moment');

router.post("/register", async(req, res) => {
    try{
        const userExists = await User.findOne({email: req.body.email});
        if(userExists){
           return res.status(200).send({ message: "User already exists", success: false});
        }
        const password = req.body.password;
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        req.body.password = hashedPassword;
        const newuser = new User(req.body);
        await newuser.save();
        res.status(200).send({ message: "User created successfully", success: true});
    }catch(error){
        console.log(error);
        res
        .status(500)
        .send({ message: "Error creating user", success: false});
    }
});

router.post("/login", async(req, res) => {
    try{
        const user = await User.findOne({email: req.body.email});
        if(!user){
            return res
                .status(200)
                .send({message: "User does not exist", success: false});
        }
        const isMatch = await bcrypt.compare(req.body.password, user.password);
        if(!isMatch){
            return res
                .status(200)
                .send({message: "Password is incorrect", success: false});
        }else{
            const token = jwt.sign({id: user._id}, process.env.JWT_SECRET, 
                {expiresIn: "1d"});
            return res.status(200).send({message: "Login successful", success: true, data: token});
        }
    }catch(error){
        console.log(error);
        res
        .status(500)
        .send({message: "Error Logging In", success: false, error});
    }
    
});

router.post('/get-user-info-by-id', authMiddleware, async(req, res) => {

    try{
        const user = await User.findOne({_id: req.body.userId});

        console.log(user);

        user.password = undefined;
        if(!user){
            return res
                .status(200)
                .send({message: "User does not exist", sucess: false});
        }else{
            res.status(200).send({success: true, data: user});
        }
    }catch (error){
        return res
        .status(500)
        .send({message: "Error getting user info", success: false, error});
    }
})

router.post("/apply-doctor-account", authMiddleware, async(req, res) => {
    try{
        const newdoctor = new Doctor({...req.body, status: "pending"});
        await newdoctor.save();
        const adminUser = await User.findOne({isAdmin: true});

        const unseenNotifications = adminUser.unseenNotifications;
        unseenNotifications.push({
            type: "new-doctor-request",
            message: `${newdoctor.firstName} ${newdoctor.lastName} has applied for a doctor account`,
            data: {
                doctorId: newdoctor._id,
                name: newdoctor.firstName + " " + newdoctor.lastName
            },
            onClickPath: "/admin/doctorslist"
        })
        console.log(unseenNotifications);
        await User.findByIdAndUpdate(adminUser._id, {unseenNotifications});
        res.status(200).send({
            success: true,
            message: "Doctor account applied successfully",
        })
    }catch(error){
        console.log(error);
        res
        .status(500)
        .send({ message: "Error applying doctor account", success: false});
    }
});

router.post("/mark-all-notifications-as-seen", authMiddleware, async(req, res) => {
    try{
        const user = await User.findOne({_id: req.body.userId});
        const unseenNotifications = user.unseenNotifications;
        const seenNotifications = user.seenNotifications;
        //Marking all notifications as seen 
        seenNotifications.push(...unseenNotifications);
        //Emptying the notifications 
        user.unseenNotifications = [];
        user.seenNotifications = seenNotifications;
        const updatedUser = await user.save();
        updatedUser.password = undefined;
        res.status(200).send({
            success: true,
            message: "All notifications marked as seen",
            data: updatedUser,
        });
    }catch(error){
        console.log(error);
        res
        .status(500)
        .send({ message: "Error applying doctor account", success: false, error});
    }
});

router.post("/delete-all-notifications", authMiddleware, async(req, res) => {
    try{
        const user = await User.findOne({_id: req.body.userId});
        console.log(user);
        //deleting all user notifications
        user.seenNotifications = [];
        user.unseenNotifications = [];
        const updatedUser = await user.save();
        updatedUser.password = undefined;
        res.status(200).send({
            success: true,
            message: "All notifications deleted",
            data: updatedUser,
        });
    }catch(error){
        console.log(error);
        res
        .status(500)
        .send({ message: "Error deleting notifications", success: false});
    }
});

router.get("/get-all-approved-doctors", authMiddleware, async(req, res) => {
    try{
        const doctors = await Doctor.find({status: "approved"});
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

router.post("/book-appointment", authMiddleware, async(req, res) => {
    try{
        const { doctorId, date, time, userId } = req.body;
        
        if (!doctorId || !date || !time) {
            return res.status(400).send({
                message: "Missing required fields: doctorId, date, and time are required",
                success: false,
            });
        }
        
        const dateObj = moment(date, "DD-MM-YYYY");
        if (!dateObj.isValid()) {
            return res.status(400).send({
                message: "Invalid date format. Use DD-MM-YYYY",
                success: false,
            });
        }
        
        if (dateObj.isBefore(moment().startOf('day'))) {
            return res.status(400).send({
                message: "Cannot book appointments for past dates",
                success: false,
            });
        }
        
        const timeObj = moment(time, "HH:mm");
        if (!timeObj.isValid()) {
            return res.status(400).send({
                message: "Invalid time format. Use HH:mm",
                success: false,
            });
        }
        
        const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const dayName = days[dateObj.day()];
        
        let schedule = await DoctorSchedule.findOne({ doctorId });
        if (schedule) {
            const daySchedule = schedule.weeklySchedule.find(d => d.day === dayName);
            
            if (!daySchedule || !daySchedule.isAvailable || daySchedule.slots.length === 0) {
                return res.status(400).send({
                    message: `Doctor is not available on ${dayName}s`,
                    success: false,
                    errorType: 'NOT_AVAILABLE',
                });
            }
            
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
            
            const isTimeInSlot = (time, slot) => {
                const t = moment(time, "HH:mm");
                const start = moment(slot.startTime, "HH:mm");
                const end = moment(slot.endTime, "HH:mm");
                return t.isSameOrAfter(start) && t.isBefore(end);
            };
            
            let allSlots = [];
            for (const slot of daySchedule.slots) {
                const generatedSlots = generateTimeSlots(slot.startTime, slot.endTime, schedule.slotDuration);
                allSlots = [...allSlots, ...generatedSlots];
            }
            
            const isInWorkingHours = allSlots.some(slot => isTimeInSlot(time, slot));
            
            if (!isInWorkingHours) {
                return res.status(400).send({
                    message: `Selected time ${time} is outside doctor's working hours for ${dayName}`,
                    success: false,
                    errorType: 'OUTSIDE_HOURS',
                    availableSlots: allSlots,
                });
            }
        }
        
        const dateISO = dateObj.toISOString();
        
        const existingAppointments = await Appointment.find({
            doctorId,
            date: dateISO,
            status: { $in: ['pending', 'approved'] }
        });
        
        const requestTime = moment(time, "HH:mm");
        const slotDuration = schedule?.slotDuration || 30;
        
        for (const apt of existingAppointments) {
            const aptTime = moment(apt.time);
            const aptTimeStr = aptTime.format("HH:mm");
            
            const aptStart = moment(aptTimeStr, "HH:mm");
            const aptEnd = moment(aptTimeStr, "HH:mm").add(slotDuration, 'minutes');
            const reqStart = requestTime;
            const reqEnd = moment(time, "HH:mm").add(slotDuration, 'minutes');
            
            if (reqStart.isBefore(aptEnd) && reqEnd.isAfter(aptStart)) {
                return res.status(400).send({
                    message: `Time slot ${time} conflicts with an existing appointment at ${aptTimeStr}`,
                    success: false,
                    errorType: 'CONFLICT',
                    conflictingTime: aptTimeStr,
                });
            }
        }
        
        req.body.status = "pending";
        req.body.date = dateISO;
        req.body.time = moment(time, "HH:mm").toISOString();
        
        const newAppointment = new Appointment(req.body);
        await newAppointment.save();
        
        const user = await User.findOne({_id: req.body.doctorInfo.userId});
        user.unseenNotifications.push({
            type: "new-appointment-request",
            message: `A new appointment request has been made by ${req.body.userInfo.name}`,
            onClickPath: '/doctor/appointments',
        });
        await user.save();
        
        res.status(200).send({
            message: "Appointment booked successfully",
            success: true,
        });
    }catch(error){
        console.log(error);
        res.status(500).send({
            message: "Error booking appointment",
            success: false,
            error,
        });
    }
});

router.post("/check-booking-availability", authMiddleware, async(req, res) => {
    try{
        const { doctorId, date, time } = req.body;
        
        if (!doctorId || !date || !time) {
            return res.status(400).send({
                message: "DoctorId, date, and time are required",
                success: false,
            });
        }
        
        const dateObj = moment(date, "DD-MM-YYYY");
        if (!dateObj.isValid()) {
            return res.status(400).send({
                message: "Invalid date format",
                success: false,
            });
        }
        
        const timeObj = moment(time, "HH:mm");
        if (!timeObj.isValid()) {
            return res.status(400).send({
                message: "Invalid time format",
                success: false,
            });
        }
        
        const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const dayName = days[dateObj.day()];
        
        const schedule = await DoctorSchedule.findOne({ doctorId });
        
        if (schedule) {
            const daySchedule = schedule.weeklySchedule.find(d => d.day === dayName);
            
            if (!daySchedule || !daySchedule.isAvailable || daySchedule.slots.length === 0) {
                return res.status(200).send({
                    message: `Doctor is not available on ${dayName}s`,
                    success: false,
                    errorType: 'NOT_AVAILABLE',
                });
            }
            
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
            
            const isTimeInSlot = (time, slot) => {
                const t = moment(time, "HH:mm");
                const start = moment(slot.startTime, "HH:mm");
                const end = moment(slot.endTime, "HH:mm");
                return t.isSameOrAfter(start) && t.isBefore(end);
            };
            
            let allSlots = [];
            for (const slot of daySchedule.slots) {
                const generatedSlots = generateTimeSlots(slot.startTime, slot.endTime, schedule.slotDuration);
                allSlots = [...allSlots, ...generatedSlots];
            }
            
            const isInWorkingHours = allSlots.some(slot => isTimeInSlot(time, slot));
            
            if (!isInWorkingHours) {
                return res.status(200).send({
                    message: `Selected time ${time} is outside doctor's working hours`,
                    success: false,
                    errorType: 'OUTSIDE_HOURS',
                    availableSlots: allSlots,
                });
            }
        }
        
        const dateISO = dateObj.toISOString();
        const slotDuration = schedule?.slotDuration || 30;
        
        const existingAppointments = await Appointment.find({
            doctorId,
            date: dateISO,
            status: { $in: ['pending', 'approved'] }
        });
        
        const requestTime = moment(time, "HH:mm");
        
        for (const apt of existingAppointments) {
            const aptTime = moment(apt.time);
            const aptTimeStr = aptTime.format("HH:mm");
            
            const aptStart = moment(aptTimeStr, "HH:mm");
            const aptEnd = moment(aptTimeStr, "HH:mm").add(slotDuration, 'minutes');
            const reqStart = requestTime;
            const reqEnd = moment(time, "HH:mm").add(slotDuration, 'minutes');
            
            if (reqStart.isBefore(aptEnd) && reqEnd.isAfter(aptStart)) {
                return res.status(200).send({
                    message: `Time slot conflicts with an existing appointment at ${aptTimeStr}`,
                    success: false,
                    errorType: 'CONFLICT',
                    conflictingTime: aptTimeStr,
                });
            }
        }
        
        return res.status(200).send({
            message: "Appointment available",
            success: true,
        });
        
    }catch(error){
        console.log(error);
        res.status(500).send({
            message: "Error checking appointment availability",
            success: false,
            error,
        });
    }
});

router.get("/get-appointments-by-user-id", authMiddleware, async(req, res) => {
    try{
        const appointments = await Appointment.find({userId: req.body.userId});
        res.status(200).send({
            message: "Appointments fetched successfully",
            success: true,
            data: appointments,
        });
    }catch(error){
        console.log(error);
        res.status(500).send({
            message: "Error getting appointments",
            success: false,
            error,
        });
    }
});

module.exports = router;
