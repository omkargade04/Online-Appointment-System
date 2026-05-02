import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { useDispatch } from 'react-redux';
import { showLoading, hideLoading } from '../../redux/alertsSlice';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Checkbox, InputNumber, TimePicker, Row, Col, Card, Divider } from 'antd';
import moment from 'moment';

const DAYS = [
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
    { key: 'saturday', label: 'Saturday' },
    { key: 'sunday', label: 'Sunday' },
];

function DoctorSchedule() {
    const params = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [doctor, setDoctor] = useState(null);
    const [schedule, setSchedule] = useState(null);
    const [weeklySchedule, setWeeklySchedule] = useState([]);
    const [slotDuration, setSlotDuration] = useState(30);

    const getDoctorData = async () => {
        try {
            dispatch(showLoading());
            const response = await axios.get(
                `${process.env.REACT_APP_BASE_URL}/api/doctor/get-doctor-info-by-id/${params.doctorId}`,
                {
                    headers: {
                        Authorization: 'Bearer ' + localStorage.getItem('token'),
                    },
                }
            );
            dispatch(hideLoading());
            if (response.data.success) {
                setDoctor(response.data.data);
            }
        } catch (error) {
            dispatch(hideLoading());
            toast.error('Error fetching doctor data');
        }
    };

    const getScheduleData = async () => {
        try {
            dispatch(showLoading());
            const response = await axios.get(
                `${process.env.REACT_APP_BASE_URL}/api/admin/get-doctor-schedule/${params.doctorId}`,
                {
                    headers: {
                        Authorization: 'Bearer ' + localStorage.getItem('token'),
                    },
                }
            );
            dispatch(hideLoading());
            if (response.data.success) {
                const data = response.data.data;
                setSchedule(data);
                setWeeklySchedule(JSON.parse(JSON.stringify(data.weeklySchedule)));
                setSlotDuration(data.slotDuration);
            }
        } catch (error) {
            dispatch(hideLoading());
            toast.error('Error fetching schedule');
        }
    };

    const toggleDayAvailability = (dayKey) => {
        setWeeklySchedule(prev => prev.map(day => {
            if (day.day === dayKey) {
                const newIsAvailable = !day.isAvailable;
                return {
                    ...day,
                    isAvailable: newIsAvailable,
                    slots: newIsAvailable && day.slots.length === 0 
                        ? [{ startTime: '09:00', endTime: '17:00' }] 
                        : day.slots
                };
            }
            return day;
        }));
    };

    const updateTimeSlot = (dayKey, slotIndex, field, value) => {
        setWeeklySchedule(prev => prev.map(day => {
            if (day.day === dayKey) {
                const newSlots = [...day.slots];
                if (value) {
                    newSlots[slotIndex] = {
                        ...newSlots[slotIndex],
                        [field]: value.format('HH:mm')
                    };
                }
                return { ...day, slots: newSlots };
            }
            return day;
        }));
    };

    const addTimeSlot = (dayKey) => {
        setWeeklySchedule(prev => prev.map(day => {
            if (day.day === dayKey) {
                return {
                    ...day,
                    slots: [...day.slots, { startTime: '09:00', endTime: '17:00' }]
                };
            }
            return day;
        }));
    };

    const removeTimeSlot = (dayKey, slotIndex) => {
        setWeeklySchedule(prev => prev.map(day => {
            if (day.day === dayKey) {
                const newSlots = day.slots.filter((_, idx) => idx !== slotIndex);
                return { ...day, slots: newSlots };
            }
            return day;
        }));
    };

    const saveSchedule = async () => {
        try {
            dispatch(showLoading());
            const response = await axios.post(
                `${process.env.REACT_APP_BASE_URL}/api/admin/update-doctor-schedule`,
                {
                    doctorId: params.doctorId,
                    weeklySchedule,
                    slotDuration
                },
                {
                    headers: {
                        Authorization: 'Bearer ' + localStorage.getItem('token'),
                    },
                }
            );
            dispatch(hideLoading());
            if (response.data.success) {
                toast.success('Schedule saved successfully');
                navigate('/admin/doctorslist');
            }
        } catch (error) {
            dispatch(hideLoading());
            toast.error(error.response?.data?.message || 'Error saving schedule');
        }
    };

    useEffect(() => {
        getDoctorData();
        getScheduleData();
    }, []);

    const getDaySchedule = (dayKey) => {
        return weeklySchedule.find(d => d.day === dayKey) || { isAvailable: false, slots: [] };
    };

    return (
        <Layout>
            <div className="page-header d-flex justify-content-between align-items-center">
                <div>
                    <h1 className="page-title">Configure Doctor Schedule</h1>
                    {doctor && (
                        <p className="text-muted">
                            Doctor: {doctor.firstName} {doctor.lastName}
                        </p>
                    )}
                </div>
                <Button onClick={() => navigate('/admin/doctorslist')}>
                    Back to Doctors List
                </Button>
            </div>
            <hr />

            <Row gutter={[16, 16]}>
                <Col span={24}>
                    <Card title="Settings">
                        <div className="d-flex align-items-center">
                            <span className="mr-3">Slot Duration (minutes):</span>
                            <InputNumber
                                min={15}
                                max={120}
                                step={15}
                                value={slotDuration}
                                onChange={(value) => setSlotDuration(value)}
                            />
                            <span className="ml-2 text-muted">(15-120 minutes)</span>
                        </div>
                    </Card>
                </Col>
            </Row>

            <Divider />

            <Row gutter={[16, 16]}>
                {DAYS.map(({ key, label }) => {
                    const daySchedule = getDaySchedule(key);
                    return (
                        <Col xs={24} sm={12} md={8} key={key}>
                            <Card
                                title={
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span>{label}</span>
                                        <Checkbox
                                            checked={daySchedule.isAvailable}
                                            onChange={() => toggleDayAvailability(key)}
                                        >
                                            Available
                                        </Checkbox>
                                    </div>
                                }
                                className={daySchedule.isAvailable ? 'border-primary' : ''}
                            >
                                {daySchedule.isAvailable ? (
                                    <div>
                                        {daySchedule.slots.map((slot, slotIndex) => (
                                            <div key={slotIndex} className="mb-2 d-flex align-items-center">
                                                <TimePicker
                                                    format="HH:mm"
                                                    value={moment(slot.startTime, 'HH:mm')}
                                                    onChange={(time) => updateTimeSlot(key, slotIndex, 'startTime', time)}
                                                    placeholder="Start"
                                                    size="small"
                                                />
                                                <span className="mx-2">to</span>
                                                <TimePicker
                                                    format="HH:mm"
                                                    value={moment(slot.endTime, 'HH:mm')}
                                                    onChange={(time) => updateTimeSlot(key, slotIndex, 'endTime', time)}
                                                    placeholder="End"
                                                    size="small"
                                                />
                                                {daySchedule.slots.length > 1 && (
                                                    <Button
                                                        type="text"
                                                        danger
                                                        size="small"
                                                        className="ml-2"
                                                        onClick={() => removeTimeSlot(key, slotIndex)}
                                                    >
                                                        Remove
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                        <Button
                                            type="dashed"
                                            size="small"
                                            block
                                            onClick={() => addTimeSlot(key)}
                                        >
                                            + Add Time Slot
                                        </Button>
                                    </div>
                                ) : (
                                    <p className="text-muted text-center m-0">
                                        Not available on {label}s
                                    </p>
                                )}
                            </Card>
                        </Col>
                    );
                })}
            </Row>

            <Divider />

            <div className="d-flex justify-content-end">
                <Button
                    type="primary"
                    size="large"
                    onClick={saveSchedule}
                    className="primary-button"
                >
                    Save Schedule
                </Button>
            </div>
        </Layout>
    );
}

export default DoctorSchedule;
