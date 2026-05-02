const moment = require('moment');

const isSlotWithinWorkingHours = (requestSlot, workingSlots) => {
    const reqStart = moment(requestSlot.startTime, "HH:mm");
    const reqEnd = moment(requestSlot.endTime, "HH:mm");
    
    for (const workingSlot of workingSlots) {
        const workStart = moment(workingSlot.startTime, "HH:mm");
        const workEnd = moment(workingSlot.endTime, "HH:mm");
        
        if (reqStart.isSameOrAfter(workStart) && reqEnd.isSameOrBefore(workEnd)) {
            return true;
        }
    }
    
    return false;
};

const doSlotsOverlap = (slot1, slot2) => {
    const start1 = moment(slot1.startTime, "HH:mm");
    const end1 = moment(slot1.endTime, "HH:mm");
    const start2 = moment(slot2.startTime, "HH:mm");
    const end2 = moment(slot2.endTime, "HH:mm");
    
    return start1.isBefore(end2) && end1.isAfter(start2);
};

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

module.exports = {
    isSlotWithinWorkingHours,
    doSlotsOverlap,
    generateTimeSlots,
    getDayName,
    isTimeInSlot
};
