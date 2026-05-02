const assert = require('assert');
const { 
    isSlotWithinWorkingHours, 
    doSlotsOverlap, 
    generateTimeSlots,
    getDayName,
    isTimeInSlot
} = require('../utils/timeSlotUtils');

console.log('Running timeSlotUtils tests...\n');

// Test generateTimeSlots
console.log('Testing generateTimeSlots:');
try {
    const slots = generateTimeSlots('09:00', '10:00', 30);
    assert.strictEqual(slots.length, 2, 'Should generate 2 slots for 1 hour with 30 min duration');
    assert.deepStrictEqual(slots[0], { startTime: '09:00', endTime: '09:30' }, 'First slot should be 09:00-09:30');
    assert.deepStrictEqual(slots[1], { startTime: '09:30', endTime: '10:00' }, 'Second slot should be 09:30-10:00');
    console.log('  ✓ generateTimeSlots works correctly');
} catch (error) {
    console.log('  ✗ generateTimeSlots test failed:', error.message);
    process.exit(1);
}

// Test isSlotWithinWorkingHours
console.log('\nTesting isSlotWithinWorkingHours:');
try {
    const workingSlots = [
        { startTime: '09:00', endTime: '12:00' },
        { startTime: '14:00', endTime: '17:00' }
    ];
    
    // Test case 1: Slot completely within working hours
    let result = isSlotWithinWorkingHours(
        { startTime: '09:30', endTime: '10:00' },
        workingSlots
    );
    assert.strictEqual(result, true, '09:30-10:00 should be within 09:00-12:00');
    console.log('  ✓ Slot within working hours returns true');
    
    // Test case 2: Slot starts before working hours
    result = isSlotWithinWorkingHours(
        { startTime: '08:30', endTime: '09:30' },
        workingSlots
    );
    assert.strictEqual(result, false, '08:30-09:30 should not be within working hours');
    console.log('  ✓ Slot starting before working hours returns false');
    
    // Test case 3: Slot ends after working hours
    result = isSlotWithinWorkingHours(
        { startTime: '11:30', endTime: '12:30' },
        workingSlots
    );
    assert.strictEqual(result, false, '11:30-12:30 should not be within working hours');
    console.log('  ✓ Slot ending after working hours returns false');
    
    // Test case 4: Slot exactly matches working hours
    result = isSlotWithinWorkingHours(
        { startTime: '09:00', endTime: '12:00' },
        workingSlots
    );
    assert.strictEqual(result, true, '09:00-12:00 should be within working hours');
    console.log('  ✓ Slot exactly matching working hours returns true');
    
    // Test case 5: Slot in afternoon working hours
    result = isSlotWithinWorkingHours(
        { startTime: '15:00', endTime: '15:30' },
        workingSlots
    );
    assert.strictEqual(result, true, '15:00-15:30 should be within 14:00-17:00');
    console.log('  ✓ Slot in afternoon working hours returns true');
    
} catch (error) {
    console.log('  ✗ isSlotWithinWorkingHours test failed:', error.message);
    process.exit(1);
}

// Test doSlotsOverlap
console.log('\nTesting doSlotsOverlap:');
try {
    // Test case 1: Slots do not overlap (slot1 before slot2)
    let result = doSlotsOverlap(
        { startTime: '09:00', endTime: '09:30' },
        { startTime: '10:00', endTime: '10:30' }
    );
    assert.strictEqual(result, false, '09:00-09:30 and 10:00-10:30 should not overlap');
    console.log('  ✓ Non-overlapping slots (slot1 before slot2) return false');
    
    // Test case 2: Slots do not overlap (slot2 before slot1)
    result = doSlotsOverlap(
        { startTime: '10:00', endTime: '10:30' },
        { startTime: '09:00', endTime: '09:30' }
    );
    assert.strictEqual(result, false, '10:00-10:30 and 09:00-09:30 should not overlap');
    console.log('  ✓ Non-overlapping slots (slot2 before slot1) return false');
    
    // Test case 3: Slots touch at boundary (no overlap)
    result = doSlotsOverlap(
        { startTime: '09:00', endTime: '09:30' },
        { startTime: '09:30', endTime: '10:00' }
    );
    assert.strictEqual(result, false, '09:00-09:30 and 09:30-10:00 should not overlap (touch at boundary)');
    console.log('  ✓ Slots touching at boundary return false');
    
    // Test case 4: Slots partially overlap
    result = doSlotsOverlap(
        { startTime: '09:00', endTime: '10:00' },
        { startTime: '09:30', endTime: '10:30' }
    );
    assert.strictEqual(result, true, '09:00-10:00 and 09:30-10:30 should overlap');
    console.log('  ✓ Partially overlapping slots return true');
    
    // Test case 5: One slot completely contained within another
    result = doSlotsOverlap(
        { startTime: '09:00', endTime: '11:00' },
        { startTime: '09:30', endTime: '10:30' }
    );
    assert.strictEqual(result, true, '09:30-10:30 should overlap with 09:00-11:00');
    console.log('  ✓ Slot contained within another returns true');
    
    // Test case 6: Slots are identical
    result = doSlotsOverlap(
        { startTime: '09:00', endTime: '09:30' },
        { startTime: '09:00', endTime: '09:30' }
    );
    assert.strictEqual(result, true, 'Identical slots should overlap');
    console.log('  ✓ Identical slots return true');
    
} catch (error) {
    console.log('  ✗ doSlotsOverlap test failed:', error.message);
    process.exit(1);
}

// Test getDayName
console.log('\nTesting getDayName:');
try {
    // Using dates that we know for sure
    // May 5, 2026 is a Tuesday
    // May 6, 2026 is a Wednesday
    // May 7, 2026 is a Thursday
    // May 8, 2026 is a Friday
    // May 9, 2026 is a Saturday
    // May 10, 2026 is a Sunday
    // May 11, 2026 is a Monday
    
    assert.strictEqual(getDayName('05-05-2026'), 'tuesday', '05-05-2026 should be Tuesday');
    assert.strictEqual(getDayName('06-05-2026'), 'wednesday', '06-05-2026 should be Wednesday');
    assert.strictEqual(getDayName('08-05-2026'), 'friday', '08-05-2026 should be Friday');
    assert.strictEqual(getDayName('09-05-2026'), 'saturday', '09-05-2026 should be Saturday');
    assert.strictEqual(getDayName('10-05-2026'), 'sunday', '10-05-2026 should be Sunday');
    assert.strictEqual(getDayName('11-05-2026'), 'monday', '11-05-2026 should be Monday');
    console.log('  ✓ getDayName works correctly');
} catch (error) {
    console.log('  ✗ getDayName test failed:', error.message);
    process.exit(1);
}

// Test isTimeInSlot
console.log('\nTesting isTimeInSlot:');
try {
    const slot = { startTime: '09:00', endTime: '10:00' };
    
    assert.strictEqual(isTimeInSlot('09:00', slot), true, '09:00 should be in 09:00-10:00');
    assert.strictEqual(isTimeInSlot('09:30', slot), true, '09:30 should be in 09:00-10:00');
    assert.strictEqual(isTimeInSlot('09:59', slot), true, '09:59 should be in 09:00-10:00');
    assert.strictEqual(isTimeInSlot('10:00', slot), false, '10:00 should NOT be in 09:00-10:00 (exclusive end)');
    assert.strictEqual(isTimeInSlot('08:59', slot), false, '08:59 should NOT be in 09:00-10:00');
    console.log('  ✓ isTimeInSlot works correctly');
} catch (error) {
    console.log('  ✗ isTimeInSlot test failed:', error.message);
    process.exit(1);
}

console.log('\n========================================');
console.log('All timeSlotUtils tests passed! ✓');
console.log('========================================\n');
