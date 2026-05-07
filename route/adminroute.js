const express = require('express');
const router = express.Router();
const Movie = require('../model/moviemodel');
const Discount = require('../model/discountmodel');
const Booking = require('../model/bookingmodel');
const Cancellation = require('../model/cancellationmodel');
const mongoose = require('mongoose');
const { isAdmin } = require('../middleware/auth');
const { getAdminMovies, deleteMovie, getEditMoviePage, updateMovie } = require('../controller/moviecontroller');

// Dashboard - consolidated
router.get('/dashboard', isAdmin, async (req, res) => {
  const movies = await Movie.find().sort({ createdAt: -1 });
  res.render('admin/dashboard', { user: req.session.user, movieCount: movies.length, movies });
});

router.get('/add-movie', isAdmin, (req, res) => {
  res.render('admin/add-movies', { user: req.session.user });
});

router.get('/manage-movies', isAdmin, getAdminMovies);

router.get('/discounts', isAdmin, async (req, res) => {
  try {
    const discounts = await Discount.find().sort({ createdAt: -1 });
    res.render('admin/manage-discounts', { user: req.session.user, discounts });
  } catch (error) {
    console.error('Error loading discounts:', error);
    res.status(500).send('Unable to load discount codes.');
  }
});

router.get('/add-discount', isAdmin, (req, res) => {
  res.render('admin/add-discount', { user: req.session.user });
});

router.post('/add-discount', isAdmin, async (req, res) => {
  try {
    const {
      code,
      discountType,
      discountValue,
      maxDiscount,
      minOrderAmount,
      usageLimit,
      description,
      validTill
    } = req.body;

    await Discount.create({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      maxDiscount: maxDiscount ? Number(maxDiscount) : null,
      minOrderAmount: minOrderAmount ? Number(minOrderAmount) : 0,
      usageLimit: usageLimit ? Number(usageLimit) : null,
      description,
      validTill: new Date(validTill),
      isActive: true
    });
    res.redirect('/admin/discounts');
  } catch (error) {
    console.error('Error creating discount:', error);
    res.status(500).send('Unable to create discount.');
  }
});

router.get('/edit-discount/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send('Invalid discount ID');
    }
    const discount = await Discount.findById(id);
    if (!discount) {
      return res.status(404).send('Discount not found');
    }
    res.render('admin/edit-discount', { user: req.session.user, discount });
  } catch (error) {
    console.error('Error loading discount:', error);
    res.status(500).send('Unable to load discount.');
  }
});

router.post('/update-discount/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      discountType,
      discountValue,
      maxDiscount,
      minOrderAmount,
      usageLimit,
      description,
      validTill,
      isActive
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send('Invalid discount ID');
    }

    await Discount.findByIdAndUpdate(id, {
      discountType,
      discountValue: Number(discountValue),
      maxDiscount: maxDiscount ? Number(maxDiscount) : null,
      minOrderAmount: minOrderAmount ? Number(minOrderAmount) : 0,
      usageLimit: usageLimit ? Number(usageLimit) : null,
      description,
      validTill: new Date(validTill),
      isActive: Boolean(isActive)
    }, { new: true });

    res.redirect('/admin/discounts');
  } catch (error) {
    console.error('Error updating discount:', error);
    res.status(500).send('Unable to update discount.');
  }
});

router.post('/delete-discount/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send('Invalid discount ID');
    }
    await Discount.findByIdAndDelete(id);
    res.redirect('/admin/discounts');
  } catch (error) {
    console.error('Error deleting discount:', error);
    res.status(500).send('Unable to delete discount.');
  }
});

router.get('/bookings', isAdmin, async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('userId')
      .populate('movieId')
      .sort({ createdAt: -1 });
    res.render('admin/manage-bookings', { user: req.session.user, bookings });
  } catch (error) {
    console.error('Error loading bookings:', error);
    res.status(500).send('Unable to load bookings.');
  }
});

router.get('/booking/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send('Invalid booking ID');
    }
    const booking = await Booking.findById(id)
      .populate('userId')
      .populate('movieId');
    if (!booking) {
      return res.status(404).send('Booking not found');
    }
    const cancellation = await Cancellation.findOne({ bookingId: booking._id }).populate('userId');
    res.render('admin/booking-details', { user: req.session.user, booking, cancellation });
  } catch (error) {
    console.error('Error loading booking details:', error);
    res.status(500).send('Unable to load booking details.');
  }
});

router.get('/cancellations', isAdmin, async (req, res) => {
  try {
    const cancellations = await Cancellation.find()
      .populate('userId')
      .sort({ createdAt: -1 });
    res.render('admin/manage-cancellations', { user: req.session.user, cancellations });
  } catch (error) {
    console.error('Error loading cancellations:', error);
    res.status(500).send('Unable to load cancellations.');
  }
});

router.post('/update-refund-status/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { refundStatus } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.json({ success: false, error: 'Invalid cancellation ID.' });
    }
    if (!['pending', 'processed', 'rejected'].includes(refundStatus)) {
      return res.json({ success: false, error: 'Invalid refund status.' });
    }
    await Cancellation.findByIdAndUpdate(id, { refundStatus, processedDate: new Date() });
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating refund status:', error);
    res.json({ success: false, error: 'Unable to update refund status.' });
  }
});

// router.post('/add-movie', isAdmin, async (req, res) => {
//     try {
//         // Basic validation
//         const { title, description, genre, duration, rating, poster } = req.body;

//         if (!title || !description || !genre || !duration) {
//             return res.status(400).send('Missing required fields');
//         }

//         await Movie.create(req.body);
//         res.redirect('/admin/dashboard');
//     } catch (error) {
//         console.error('Error adding movie:', error);
//         res.status(500).send('Error adding movie. Please try again.');
//     }
// });
router.post('/add-movie', isAdmin, async (req, res) => {
  try {
    await Movie.create(req.body);
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error(err);
    res.status(400).send('Movie not added: ' + err.message);
  }
});

// Delete movie (HTML form uses POST)
router.post('/delete-movie/:id', isAdmin, deleteMovie);

router.get('/edit-movie/:id', isAdmin, getEditMoviePage);
router.post('/update-movie/:id', isAdmin, updateMovie);

module.exports = router;