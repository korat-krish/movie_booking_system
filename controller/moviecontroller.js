const mongoose = require('mongoose');
const Movie = require('../model/moviemodel');

const getAdminMovies = async (req, res) => {
  try {
    const movies = await Movie.find().sort({ createdAt: -1 });
    res.render('admin/manage-movie', { movies, user: req.session.user });
  } catch (error) {
    console.error('Error fetching admin movies:', error);
    res.status(500).send('Unable to load movies.');
  }
};

const deleteMovie = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send('Invalid movie ID');
    }

    await Movie.findByIdAndDelete(id);
    res.redirect('/admin/manage-movies');
  } catch (error) {
    console.error('Error deleting movie:', error);
    res.status(500).send('Unable to delete movie.');
  }
};

const getEditMoviePage = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send('Invalid movie ID');
    }

    const movie = await Movie.findById(id);
    if (!movie) {
      return res.status(404).send('Movie not found.');
    }

    res.render('admin/edit-movie', { movie, user: req.session.user });
  } catch (error) {
    console.error('Error loading edit movie page:', error);
    res.status(500).send('Unable to load edit page.');
  }
};

const updateMovie = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send('Invalid movie ID');
    }

    const updated = await Movie.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    if (!updated) {
      return res.status(404).send('Movie not found.');
    }

    res.redirect('/admin/manage-movies');
  } catch (error) {
    console.error('Error updating movie:', error);
    res.status(500).send('Unable to update movie.');
  }
};

module.exports = { getAdminMovies, deleteMovie, getEditMoviePage, updateMovie };
