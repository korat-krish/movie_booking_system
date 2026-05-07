const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: { 
        type: String,
        required: true
    },
    useremail: {
        type: String,
        required: true, 
        unique: true
    },
    password: { 
        type: String,
        required: true
    },
     role: {
        type: String,
        enum: ['user', 'admin'], 
        default: 'user'
    }
});

const usermodel = mongoose.model('User', userSchema);
module.exports = usermodel;