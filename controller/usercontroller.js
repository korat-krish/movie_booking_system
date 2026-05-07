// Models
const usermodel = require('../model/usermodel');
const movie = require('../model/moviemodel');
const bcrypt = require('bcrypt');
const userloginpage = (req, res) => {
    res.render("pages/userlogin");
}

const userregisterpage = (req, res) => {
    res.render("pages/userregister");
}

const userpage = async (req, res) => {
    const movies = await movie.find();
    res.render("pages/userpage", { movies, user: req.session.user });
};

const moviedetails = (req, res) => {
    res.render("pages/moviedetails");
}

const userregister = async (req, res) => {
    try {
        const { username, useremail, userpassword, confirmPassword } = req.body;

        // Validate input
        if (!username || !useremail || !userpassword || !confirmPassword) {
            return res.status(400).send("All fields are required");
        }

        // Check if passwords match
        if (userpassword !== confirmPassword) {
            return res.status(400).send("Passwords do not match");
        }

        // Check if user already exists
        const existingUser = await usermodel.findOne({ useremail: useremail });
        if (existingUser) {
            return res.status(400).send("User already exists with this email");
        }

        // Create new user
        const hashedpassword = await bcrypt.hash(userpassword, 10);
        const newUser = new usermodel({
            username: username,
            useremail: useremail,
            password: hashedpassword // Note: In production, password should be hashed
        });

        await newUser.save();

        // Redirect to login page on success
        res.redirect('/');
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).send("Registration failed");
    }
}

const userlogin = async (req, res) => {
    try {
        const { useremail, userpassword } = req.body;

        const user = await usermodel.findOne({ useremail });
        if (!user) {
            return res.status(400).send("User not found");
        }

        const isPasswordValid = await bcrypt.compare(userpassword, user.password);
        if (!isPasswordValid) {
            return res.status(400).send("Invalid password");
        }
        req.session.user = {
            id: user._id,
            role: user.role,
            name: user.username
        };

        if (user.role === 'admin') {
            return res.redirect('/admin/dashboard');
        }

        res.redirect('/userpage');

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).send("Login failed");
    }


}

module.exports = { userloginpage, userlogin, userregisterpage, userregister, userpage, moviedetails };