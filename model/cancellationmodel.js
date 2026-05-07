const mongoose = require('mongoose');

const cancellationSchema = new mongoose.Schema({
    bookingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking',
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    cancellationDate: {
        type: Date,
        default: Date.now
    },
    movieDate: {
        type: Date,
        required: true
    },
    cancellationReason: String,
    hoursBeforeMovie: Number,
    refundPercentage: {
        type: Number,
        required: true
    },
    originalAmount: {
        type: Number,
        required: true
    },
    refundAmount: {
        type: Number,
        required: true
    },
    refundStatus: {
        type: String,
        enum: ['pending', 'processed', 'rejected'],
        default: 'pending'
    },
    processedDate: Date
}, { timestamps: true });

module.exports = mongoose.model('Cancellation', cancellationSchema);
