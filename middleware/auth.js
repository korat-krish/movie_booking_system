const isUser = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/userloginpage');
    }

    if (req.session.user.role !== 'user') {
        return res.redirect('/');
    }

    next();
};

const isAdmin = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/userloginpage');
    }

    if (req.session.user.role !== 'admin') {
        return res.status(403).send('Access denied. Admin privileges required.');
    }

    next();
};

// Middleware to redirect authenticated users away from login/register pages
const isGuest = (req, res, next) => {
    if (req.session.user) {
        // Redirect based on role
        if (req.session.user.role === 'admin') {
            return res.redirect('/admin/dashboard');
        }
        return res.redirect('/userpage');
    }
    next();
};

// Middleware to check if user is authenticated (any role)
const isAuthenticated = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/userloginpage');
    }
    next();
};

module.exports = { isUser, isAdmin, isGuest, isAuthenticated };
