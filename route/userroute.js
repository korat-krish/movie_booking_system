// models
const usermodel = require('../model/usermodel');
const Movie = require('../model/moviemodel');
const Booking = require('../model/bookingmodel');
const Cancellation = require('../model/cancellationmodel');
const Discount = require('../model/discountmodel');
const express = require('express');
const router = express.Router();
const sendEmail = require('../utils/email');
const { applyDiscount, calculateRefundPercentage } = require('../utils/refund');
const mongoose = require('mongoose');
// const User = require('../model/usermodel');

// controllers
const { userloginpage ,userregisterpage, userregister,userlogin,userpage,moviedetails} = require('../controller/usercontroller');
const { isUser, isAdmin, isGuest, isAuthenticated } = require('../middleware/auth');

// Public routes - redirect if already logged in
router.get('/userloginpage', isGuest, userloginpage);
router.get('/userregisterpage', isGuest, userregisterpage);

// Protected user routes
router.get('/userpage', isUser, userpage);
router.get('/my-bookings', isUser, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const bookings = await Booking.find({ userId })
            .populate('movieId')
            .sort({ createdAt: -1 });
        res.render('pages/my-bookings', { bookings, user: req.session.user });
    } catch (error) {
        console.error('Error loading user bookings:', error);
        res.status(500).send('Unable to load your bookings.');
    }
});

router.get('/cancellation-policy', isUser, (req, res) => {
    res.render('pages/cancellation-policy', { user: req.session.user });
});

router.post('/cancel-booking/:id', isUser, async (req, res) => {
    try {
        const { id } = req.params;
        const { cancellationReason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send('Invalid booking ID');
        }

        const booking = await Booking.findOne({ _id: id, userId: req.session.user.id });
        if (!booking) {
            return res.status(404).send('Booking not found');
        }

        if (booking.status === 'cancelled') {
            return res.redirect('/my-bookings');
        }

        const refundInfo = calculateRefundPercentage(booking.showTime || new Date());
        const refundAmount = Math.round((booking.finalAmount * refundInfo.refundPercentage) / 100);

        const cancellation = await Cancellation.create({
            bookingId: booking._id,
            userId: booking.userId,
            movieDate: booking.showTime || new Date(),
            cancellationReason: cancellationReason || 'User requested cancellation',
            hoursBeforeMovie: refundInfo.hoursBeforeMovie,
            refundPercentage: refundInfo.refundPercentage,
            originalAmount: booking.finalAmount,
            refundAmount,
            refundStatus: 'pending'
        });

        booking.status = 'cancelled';
        await booking.save();

        // Populate booking data for email
        const populatedBooking = await Booking.findById(booking._id).populate('movieId');

        // Send cancellation confirmation email
        const user = await usermodel.findById(req.session.user.id);
        const html = `
            <h2>🎫 Booking Cancellation Confirmed</h2>
            <p>Hello <b>${user.username}</b>,</p>
            <p>Your booking for <b>${populatedBooking.movieId.title}</b> has been successfully cancelled.</p>
            <p><b>Booking ID:</b> ${populatedBooking._id}</p>
            <p><b>Seats:</b> ${populatedBooking.seats.join(', ')}</p>
            <p><b>Original Amount:</b> ₹${populatedBooking.finalAmount}</p>
            <p><b>Refund Amount:</b> ₹${refundAmount} (${refundInfo.refundPercentage}%)</p>
            <p><b>Refund Status:</b> Processing</p>
            <p>Your refund will be processed within 5-7 business days to your original payment method.</p>
            <p>If you have any questions, please contact our support team.</p>
            <p>Thank you for choosing CineNova!</p>
        `;

        try {
            await sendEmail(
                user.useremail,
                'Your CineNova Booking Cancellation Confirmation',
                html
            );
        } catch (emailError) {
            console.error('Failed to send cancellation email:', emailError);
            // Continue with cancellation even if email fails
        }

        res.render('pages/cancellation-success', {
            booking: populatedBooking,
            cancellation,
            refundInfo,
            user: req.session.user
        });
    } catch (error) {
        console.error('Cancel booking error:', error);
        res.status(500).send('Unable to cancel booking.');
    }
});

router.get('/moviedetails', isUser, moviedetails);

// Public auth routes - redirect if already logged in
router.post('/register', isGuest, userregister);
router.post('/userlogin', isGuest, userlogin);

// Logout route - accessible to all authenticated users
router.get('/logout', isAuthenticated, (req, res) => {
    const sessionCookieName = req.session.cookie.name || 'connect.sid';
    
    // Clear session
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destroying session:', err);
            return res.status(500).send('Error logging out');
        }
        
        // Clear session cookie explicitly with proper options
        res.clearCookie(sessionCookieName, {
            path: '/',
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict'
        });
        
        // Clear any other potential cookie names
        res.clearCookie('connect.sid', {
            path: '/',
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict'
        });
        
        res.redirect('/');
    });
});

router.post('/apply-discount', isUser, async (req, res) => {
    try {
        const { discountCode, amount } = req.body;
        if (!discountCode || typeof amount === 'undefined') {
            return res.json({ success: false, error: 'Discount code and amount are required.' });
        }

        const originalAmount = Number(amount);
        if (Number.isNaN(originalAmount) || originalAmount < 0) {
            return res.json({ success: false, error: 'Invalid amount.' });
        }

        const code = String(discountCode).trim().toUpperCase();
        const now = new Date();

        const discount = await Discount.findOne({
            code,
            isActive: true,
            validFrom: { $lte: now },
            validTill: { $gte: now }
        });

        // Backward compatibility: some existing discounts may not have validFrom set.
        if (!discount) {
            const discountWithMissingValidFrom = await Discount.findOne({
                code,
                isActive: true,
                validTill: { $gte: now },
                $or: [{ validFrom: { $exists: false } }, { validFrom: null } ]
            });

            if (discountWithMissingValidFrom) {
                const { finalAmount, discountAmount } = applyDiscount(originalAmount, code, discountWithMissingValidFrom);
                return res.json({ success: true, finalAmount, discountApplied: discountAmount });
            }

            return res.json({ success: false, error: 'Invalid or expired discount code.' });
        }

        if (discount.minOrderAmount && originalAmount < discount.minOrderAmount) {
            return res.json({ success: false, error: `Discount requires minimum order of ₹${discount.minOrderAmount}.` });
        }

        // Enforce usage limits (preview only)
        if (typeof discount.usageLimit === 'number' && discount.usageLimit !== null) {
            if (discount.usedCount >= discount.usageLimit) {
                return res.json({ success: false, error: 'This discount code usage limit has been reached.' });
            }
        }

        const { finalAmount, discountAmount } = applyDiscount(originalAmount, code, discount);
        return res.json({ success: true, finalAmount, discountApplied: discountAmount });
    } catch (error) {
        console.error('Apply discount error:', error);
        return res.json({ success: false, error: 'Unable to validate discount code.' });
    }
});

router.get('/movie/:id/seats', isUser, async (req, res) => {
    try {
        // Validate ObjectId format
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send('Invalid movie ID format');
        }

        const movie = await Movie.findById(req.params.id);
        if (!movie) {
            return res.status(404).send('Movie not found');
        }
        res.render('pages/seat-selection', { movie, user: req.session.user });
    } catch (error) {
        console.error('Error fetching movie:', error);
        res.status(500).send('Error loading movie details');
    }
});

router.get('/movie/:id', isUser, async (req, res) => {
    try {
        // Validate ObjectId format
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send('Invalid movie ID format');
        }

        const movie = await Movie.findById(req.params.id);
        if (!movie) {
            return res.status(404).send('Movie not found');
        }
        res.render('pages/moviedetails', { movie });
    } catch (error) {
        console.error('Error fetching movie:', error);
        res.status(500).send('Error loading movie details');
    }
});

router.get('/payment', isUser, async (req, res) => {
    try {
        const { seats, movieId } = req.query;
        
        // Validate input
        if (!seats || !movieId) {
            return res.status(400).send('Missing required parameters: seats and movieId');
        }

        // Validate ObjectId format
        if (!mongoose.Types.ObjectId.isValid(movieId)) {
            return res.status(400).send('Invalid movie ID format');
        }

        const movie = await Movie.findById(movieId);
        if (!movie) {
            return res.status(404).send('Movie not found');
        }

        res.render('pages/payment', { seats, movie, user: req.session.user });
    } catch (error) {
        console.error('Error processing payment:', error);
        res.status(500).send('Error processing payment');
    }
});

router.get('/confirmation', isUser, async (req, res) => {
    try {
        const { seats, movieId } = req.query;
        
        // Validate input
        if (!seats || !movieId) {
            return res.status(400).send('Missing required parameters: seats and movieId');
        }

        // Validate ObjectId format
        if (!mongoose.Types.ObjectId.isValid(movieId)) {
            return res.status(400).send('Invalid movie ID format');
        }

        const movie = await Movie.findById(movieId);
        if (!movie) {
            return res.status(404).send('Movie not found');
        }

        res.render('pages/confirmation', { seats, movie, user: req.session.user });
    } catch (error) {
        console.error('Error loading confirmation:', error);
        res.status(500).send('Error loading confirmation page');
    }
});

router.post('/payment-success', isUser, async (req, res) => {
    try {
        const { seats, movieId, discountCode } = req.body;

        // Validate input
        if (!seats || !movieId) {
            return res.status(400).send('Missing required parameters: seats and movieId');
        }

        // Validate ObjectId formats
        if (!mongoose.Types.ObjectId.isValid(movieId)) {
            return res.status(400).send('Invalid movie ID format');
        }

        if (!mongoose.Types.ObjectId.isValid(req.session.user.id)) {
            return res.status(400).send('Invalid user session');
        }

        // Validate movie exists
        const movie = await Movie.findById(movieId);
        if (!movie) {
            return res.status(404).send('Movie not found');
        }

        // Validate user exists
        const user = await usermodel.findById(req.session.user.id);
        if (!user) {
            return res.status(404).send('User not found');
        }

        // Validate seats format (basic validation)
        if (typeof seats !== 'string' || seats.trim() === '') {
            return res.status(400).send('Invalid seats format');
        }

        const seatsArray = seats.split(',').map((seat) => seat.trim()).filter(Boolean);
        const totalAmount = seatsArray.length * 200;
        let discountApplied = 0;
        let finalAmount = totalAmount;

        const code = discountCode ? String(discountCode).trim().toUpperCase() : '';
        if (code) {
            const now = new Date();

            // Fetch discount first to validate min order, type, etc.
            // (Then do atomic usage reservation when it is applicable.)
            let discount = await Discount.findOne({
                code,
                isActive: true,
                validFrom: { $lte: now },
                validTill: { $gte: now }
            });

            // Backward compatibility: some existing discounts may not have validFrom set.
            if (!discount) {
                discount = await Discount.findOne({
                    code,
                    isActive: true,
                    validTill: { $gte: now },
                    $or: [{ validFrom: { $exists: false } }, { validFrom: null }]
                });
            }

            if (discount && (!discount.minOrderAmount || totalAmount >= discount.minOrderAmount)) {
                // Atomic usage increment to avoid oversubscription.
                // Requirement (B): if usage limit is exhausted, still create booking but without discount.
                const discountReserved = await Discount.findOneAndUpdate(
                    {
                        _id: discount._id,
                        $or: [
                            { usageLimit: null },
                            { usageLimit: { $exists: false } },
                            { usageLimit: 0 },
                            { $expr: { $lt: ['$usedCount', '$usageLimit'] } }
                        ]
                    },
                    { $inc: { usedCount: 1 } },
                    { new: true }
                );

                if (discountReserved) {
                    const discountResult = applyDiscount(totalAmount, code, discountReserved);
                    discountApplied = discountResult.discountAmount;
                    finalAmount = discountResult.finalAmount;
                }
            }
        }

        const booking = await Booking.create({
            userId: user._id,
            movieId: movie._id,
            seats: seatsArray,
            amount: totalAmount,
            totalAmount,
            discountApplied,
            finalAmount,
            paymentMethod: 'card',
            bookingDate: new Date(),
            status: 'confirmed',
            showTime: new Date()
        });

        const html = `
            <h2>🎟 CineNova Movie Ticket</h2>
            <p>Hello <b>${user.username}</b>,</p>
            <p>Your ticket for <b>${movie.title}</b> is confirmed.</p>
            <p><b>Seats:</b> ${seats}</p>
            <p><b>Total:</b> ₹${finalAmount}</p>
            <p>Enjoy your movie 🍿</p>
        `;

        try {
            await sendEmail(
                user.useremail,
                `Your CineNova Movie Ticket 🎬${code && discountApplied > 0 ? ' (Discount Applied)' : ''}`,
                html
            );
        } catch (emailError) {
            console.error('Failed to send email:', emailError);
            // Continue with booking even if email fails
        }

        res.render('pages/ticket-success', { movie, seats, user: req.session.user, booking });

    } catch (err) {
        console.error('Payment success error:', err);
        res.status(500).send('Error during booking. Please try again.');
    }
});
module.exports = router;