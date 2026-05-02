/* eslint-disable react-hooks/exhaustive-deps */
import Layout from "../components/Layout";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { showLoading, hideLoading } from "../redux/alertsSlice";
import moment from "moment";
import { Button, Col, DatePicker, Row, Card, Tag, Alert, Divider, Typography } from "antd";

const { Title, Text } = Typography;

const DAYS_MAP = {
    sunday: 'Sunday',
    monday: 'Monday',
    tuesday: 'Tuesday',
    wednesday: 'Wednesday',
    thursday: 'Thursday',
    friday: 'Friday',
    saturday: 'Saturday'
};

function BookAppointment() {
    const [isAvailable, setIsAvailable] = useState(false);
    const [date, setDate] = useState(null);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [slotsData, setSlotsData] = useState(null);
    const [schedule, setSchedule] = useState(null);
    const [errorMessage, setErrorMessage] = useState(null);
    const [errorType, setErrorType] = useState(null);
    
    const params = useParams();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.user);
    const [doctor, setDoctor] = useState();
    const dispatch = useDispatch();
    
    const getDoctorData = async () => {
        setIsAvailable(false);
        try {
            dispatch(showLoading());
            
            const response = await axios.get(
                `${process.env.REACT_APP_BASE_URL}/api/doctor/get-doctor-info-by-id/${params.doctorId}`,
                {
                    headers: {
                        Authorization: "Bearer " + localStorage.getItem("token"),
                    },
                }
            );
            dispatch(hideLoading());
            if (response.data.success) {
                setDoctor(response.data.data);
            }
        } catch (error) {
            dispatch(hideLoading());
        }
    };

    const getDoctorSchedule = async () => {
        try {
            const response = await axios.get(
                `${process.env.REACT_APP_BASE_URL}/api/admin/get-doctor-schedule/${params.doctorId}`,
                {
                    headers: {
                        Authorization: "Bearer " + localStorage.getItem("token"),
                    },
                }
            );
            if (response.data.success) {
                setSchedule(response.data.data);
            }
        } catch (error) {
            console.log("Error fetching schedule");
        }
    };

    const getAvailableSlots = async (selectedDate) => {
        if (!selectedDate) {
            setSlotsData(null);
            return;
        }
        
        setErrorMessage(null);
        setErrorType(null);
        setSelectedSlot(null);
        setIsAvailable(false);
        
        try {
            dispatch(showLoading());
            const response = await axios.post(
                `${process.env.REACT_APP_BASE_URL}/api/admin/get-available-slots`,
                {
                    doctorId: params.doctorId,
                    date: selectedDate,
                },
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                }
            );
            dispatch(hideLoading());
            
            if (response.data.success) {
                setSlotsData(response.data.data);
            }
        } catch (error) {
            dispatch(hideLoading());
            toast.error("Error fetching available slots");
        }
    };

    const bookNow = async () => {
        if (!date || !selectedSlot) {
            toast.error("Please select date and time");
            return;
        }
        
        try {
            dispatch(showLoading());
            const response = await axios.post(
                `${process.env.REACT_APP_BASE_URL}/api/user/book-appointment`,
                {
                    doctorId: params.doctorId,
                    userId: user._id,
                    doctorInfo: doctor,
                    userInfo: user,
                    date: date,
                    startTime: selectedSlot.startTime,
                    endTime: selectedSlot.endTime,
                },
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                }
            );
            dispatch(hideLoading());
            if (response.data.success) {
                toast.success(response.data.message);
                navigate('/appointments');
            }
        } catch (error) {
            dispatch(hideLoading());
            const errorData = error.response?.data;
            if (errorData) {
                setErrorMessage(errorData.message);
                setErrorType(errorData.errorType);
                toast.error(errorData.message);
            } else {
                toast.error("Error booking appointment");
            }
        }
    };

    const selectTimeSlot = (slot) => {
        setSelectedSlot(slot);
        setIsAvailable(true);
        setErrorMessage(null);
        setErrorType(null);
    };

    const disabledDate = (current) => {
        return current && current < moment().startOf('day');
    };

    const renderWeeklySchedule = () => {
        if (!schedule) return null;
        
        const availableDays = schedule.weeklySchedule.filter(d => d.isAvailable && d.slots.length > 0);
        
        if (availableDays.length === 0) {
            return (
                <Alert
                    message="Doctor has no available schedule configured"
                    description="Please contact the administrator or check back later."
                    type="warning"
                    showIcon
                />
            );
        }
        
        return (
            <div className="mt-3">
                <Title level={5}>Weekly Availability</Title>
                <Row gutter={[8, 8]}>
                    {schedule.weeklySchedule.map(day => {
                        const isAvailable = day.isAvailable && day.slots.length > 0;
                        return (
                            <Col xs={24} sm={12} md={8} key={day.day}>
                                <Card 
                                    size="small"
                                    title={DAYS_MAP[day.day]}
                                    className={isAvailable ? 'border-left-primary' : 'bg-gray-50'}
                                >
                                    {isAvailable ? (
                                        <div>
                                            {day.slots.map((slot, idx) => (
                                                <Tag key={idx} color="green">
                                                    {slot.startTime} - {slot.endTime}
                                                </Tag>
                                            ))}
                                        </div>
                                    ) : (
                                        <Text type="secondary">Not available</Text>
                                    )}
                                </Card>
                            </Col>
                        );
                    })}
                </Row>
            </div>
        );
    };

    const renderAvailableSlots = () => {
        if (!slotsData) return null;
        
        if (!slotsData.isAvailable) {
            return (
                <Alert
                    message="Doctor is not available on this day"
                    description="Please select another date."
                    type="info"
                    showIcon
                />
            );
        }
        
        const { availableSlots, bookedSlots, allSlots } = slotsData;
        
        return (
            <div className="mt-4">
                <Divider />
                
                {errorMessage && (
                    <Alert
                        message={errorMessage}
                        type="error"
                        showIcon
                        className="mb-3"
                    />
                )}
                
                <Title level={5}>Available Time Slots ({availableSlots.length} slots)</Title>
                
                {availableSlots.length === 0 ? (
                    <Alert
                        message="No available slots for this date"
                        description="All time slots have been booked. Please try another date."
                        type="warning"
                        showIcon
                    />
                ) : (
                    <Row gutter={[8, 8]} className="mt-2">
                        {availableSlots.map((slot, idx) => {
                            const isSelected = selectedSlot && selectedSlot.startTime === slot.startTime && selectedSlot.endTime === slot.endTime;
                            return (
                                <Col key={idx}>
                                    <Button
                                        type={isSelected ? "primary" : "default"}
                                        onClick={() => selectTimeSlot(slot)}
                                        className={isSelected ? 'bg-primary' : ''}
                                        size="large"
                                    >
                                        {slot.startTime} - {slot.endTime}
                                    </Button>
                                </Col>
                            );
                        })}
                    </Row>
                )}
                
                {bookedSlots.length > 0 && (
                    <div className="mt-4">
                        <Title level={5}>Already Booked ({bookedSlots.length} slots)</Title>
                        <Row gutter={[8, 8]} className="mt-2">
                            {bookedSlots.map((slot, idx) => (
                                <Col key={idx}>
                                    <Button disabled>
                                        {slot.startTime} - {slot.endTime} (Booked)
                                    </Button>
                                </Col>
                            ))}
                        </Row>
                    </div>
                )}
                
                {isAvailable && selectedSlot && (
                    <div className="mt-4">
                        <Alert
                            message={`Selected: ${selectedSlot.startTime} - ${selectedSlot.endTime}`}
                            description="Click 'Book Now' to confirm your appointment."
                            type="success"
                            showIcon
                        />
                        <Button
                            type="primary"
                            size="large"
                            onClick={bookNow}
                            className="primary-button mt-3 full-width-button"
                        >
                            Book Now
                        </Button>
                    </div>
                )}
            </div>
        );
    };

    useEffect(() => {
        getDoctorData();
        getDoctorSchedule();
    }, []);
    
    return (
        <Layout>
            {doctor && (
                <div>
                    <h1 className="page-title">
                        {doctor.firstName} {doctor.lastName}
                    </h1>
                    <hr />

                    <Row gutter={20} className="mt-5" align="top">

                        <Col span={8} sm={24} xs={24} lg={8}>
                            <img 
                                src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTEMM12rJXHhV8bIIqSSFq5sL7IU95gFt7C6SY79fA9DWB29egyssVTLWU8yZvRLgOfR64&usqp=CAU" 
                                alt="" 
                                width="100%" 
                                height="400"
                            />
                            
                            <div className="mt-4">
                                <p><b>Phone Number: </b>{doctor.phoneNumber}</p>
                                <p><b>Address: </b>{doctor.address}</p>
                                <p><b>Fee: </b>{doctor.feePerCunsultation}</p>
                                {doctor.timings && doctor.timings.length >= 2 && (
                                    <p>
                                        <b>Timings: </b> 
                                        {doctor.timings[0]} - {doctor.timings[1]}
                                    </p>
                                )}
                            </div>
                        </Col>

                        <Col span={16} sm={24} xs={24} lg={16}>
                            <div className="d-flex flex-column">
                                <Title level={4}>Book Appointment</Title>
                                
                                {renderWeeklySchedule()}
                                
                                <Divider />
                                
                                <div className="mt-3">
                                    <Title level={5}>Select Date</Title>
                                    <DatePicker
                                        format="DD-MM-YYYY"
                                        disabledDate={disabledDate}
                                        onChange={(value) => {
                                            if (value) {
                                                const formattedDate = moment(value.$d).format("DD-MM-YYYY");
                                                setDate(formattedDate);
                                                setSelectedSlot(null);
                                                setIsAvailable(false);
                                                setErrorMessage(null);
                                                setErrorType(null);
                                                getAvailableSlots(formattedDate);
                                            } else {
                                                setDate(null);
                                                setSlotsData(null);
                                                setSelectedSlot(null);
                                                setIsAvailable(false);
                                            }
                                        }}
                                        size="large"
                                    />
                                </div>
                                
                                {renderAvailableSlots()}
                                
                            </div>
                        </Col>
                        
                    </Row>
                </div>
            )}
        </Layout>
    );
}

export default BookAppointment;
