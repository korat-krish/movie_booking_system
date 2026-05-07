const mongoose = require('mongoose');

const db = () =>
{
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/moviebooking';
    mongoose.connect(mongoUri).then(()=>{
        console.log("Database connected successfully");
    }).catch((err)=>{
        console.log("Database connection failed: ", err);
    });
}

module.exports = db;