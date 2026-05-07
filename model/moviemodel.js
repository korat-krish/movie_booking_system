// const mongoose = require('mongoose');

// const movieschema = new mongoose.Schema({
//      title: String,
//     description: String,
//     poster: String,
//     genre: String,
//     duration: String,
//     rating: Number
// })

// module.exports = mongoose.model('movie', movieschema);
const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema({
    title: String,
    description: String,
    genre: String,
    duration: Number,
    releaseDate: Date,
    language: String,
    rating: String,
    price: Number,
    poster: String,
    trailer: String,
    director: String,
    cast: String,
}, { timestamps: true });

module.exports = mongoose.model('Movie', movieSchema);
