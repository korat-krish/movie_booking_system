require('dotenv').config();
const express = require('express');
const app = express();
const db = require('./db/connect');
const session = require('express-session');
const port = process.env.PORT || 3003;

db();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET || 'cinenova-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60, // 1 hour
        httpOnly: true, // Prevents client-side JavaScript from accessing the cookie
        secure: process.env.NODE_ENV === 'production', // Only send over HTTPS in production
        sameSite: 'strict' // CSRF protection
    }
}));
app.set("view engine","ejs");
app.use(express.urlencoded({ extended: true }));

app.use(express.static('public'));
app.use(express.static('css'));

// Routes
const userRoute = require('./route/userroute');
const adminRoute = require('./route/adminroute');
app.use('/', userRoute);
app.use('/admin',adminRoute);

app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
});

app.get('/',(req,res)=>{
    res.render("index");
})