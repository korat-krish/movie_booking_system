# Quick Start Guide - New Features

## Installation & Setup

### 1. Update Dependencies
The following packages are already in package.json:
- `mongoose` - Database models
- `nodemailer` - Email notifications
- `bcrypt` - Password hashing

No additional packages need to be installed!

### 2. Database Setup
Make sure MongoDB is running and the connection is configured in `db/connect.js`.

The new models will be created automatically when the app starts:
- `Booking` - For ticket bookings
- `Discount` - For discount codes
- `Cancellation` - For refund tracking

### 3. Environment Variables
Ensure your `.env` file has:
```
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=your-gmail-app-password
SESSION_SECRET=your-secret-key
NODE_ENV=development
PORT=3003
```

### 4. Restart Server
```bash
npm run dev
```

---

## Feature 1: Ticket Cancellation

### For Users

#### Step 1: View Your Bookings
- Log in to your account
- Click **"My Bookings"** in the navigation bar
- All your confirmed bookings will be displayed

#### Step 2: Cancel a Booking
- Click the **"Cancel"** button on any confirmed booking
- Confirm the cancellation when prompted
- You'll be redirected to a confirmation page

#### Step 3: Check Refund Amount
- The confirmation page shows:
  - Original booking amount
  - Refund percentage (based on time before movie)
  - Refund amount you'll receive
  - Expected processing time (5-7 business days)

#### Step 4: Receive Email
- Check your registered email for cancellation confirmation
- Email includes all refund details

**Refund Formula Based on Time Before Movie:**
```
72+ hours    → 100% Refund
48-72 hours  → 80% Refund
24-48 hours  → 50% Refund
6-24 hours   → 25% Refund
<6 hours     → 10% Refund
Movie started → 0% Refund
```

### For Admins

#### Step 1: Access Refund Dashboard
- Go to Admin Panel
- Click **Bookings → Refund Requests**
- All cancellation requests are listed

#### Step 2: Review Refund Requests
- View customer details and booking information
- Check refund amount and reason
- See current refund status

#### Step 3: Update Refund Status
- Select status from dropdown (Mark Processed / Reject Refund)
- Status changes reflect in the system
- Customer can track status

#### Step 4: Monitor Refunds
- Track which refunds are pending, processed, or rejected
- Export data for accounting purposes

---

## Feature 2: Discount Codes

### For Admins

#### Step 1: Create a Discount Code
1. Go to Admin Panel
2. Click **Discounts → Add Discount**
3. Fill in the form:

**Example 1: Percentage Discount**
```
Code: SUMMER50
Type: Percentage
Value: 50%
Max Discount: ₹500 (customers don't save more than ₹500)
Min Order: ₹400 (minimum ticket price to use)
Valid Till: 2024-12-31 23:59
Usage Limit: 1000 (customers can use 1000 times)
```

**Example 2: Fixed Amount Discount**
```
Code: FLAT100
Type: Fixed Amount
Value: ₹100 (flat ₹100 off)
Min Order: ₹300
Valid Till: 2024-12-31 23:59
Usage Limit: 500
```

4. Click **Create Discount**

#### Step 2: Manage Active Discounts
1. Go to **Discounts → Manage Discounts**
2. View all codes with:
   - Type (Percentage/Fixed)
   - Value
   - Expiry date
   - Usage count
   - Active/Inactive status

#### Step 3: Edit Discount
1. Click **Edit** on any discount
2. Modify parameters (except code)
3. Update validity dates if needed
4. Toggle active/inactive
5. Save changes

#### Step 4: Delete Discount
1. Click **Delete** on any discount
2. Confirm deletion
3. Code is removed and cannot be used

### For Users

#### Step 1: Book Tickets as Normal
1. Select movie and seats
2. Proceed to payment
3. You'll see a discount code input field

#### Step 2: Apply Discount Code
1. If you have a discount code, enter it
2. Click **Apply Discount**
3. System validates the code and calculates savings
4. See updated price with discount applied

#### Step 3: Complete Payment
1. Pay the discounted amount
2. Booking confirmation includes discount info
3. Email receipt shows amount saved

#### Step 4: View Available Discounts
- Users can check `/available-discounts` endpoint
- Returns list of all active discount codes
- Includes discount descriptions

---

## Real-World Examples

### Example 1: Holiday Sale Scenario

**Admin Setup:**
```
Creating "INDEPENDENCE2024" discount for Independence Day sale
- Code: INDEPENDENCE2024
- Type: Percentage
- Value: 60% off
- Max Discount: ₹600
- Valid: July 15 - July 31, 2024
- Limit: 2000 uses
```

**Result:**
- Ticket price: ₹400
- Discount: 60% = ₹240
- Final price: ₹160
- **Customers save ₹240 each!**

### Example 2: Last-Minute Cancellation

**User Scenario:**
- User books tickets for movie tomorrow (18 hours before)
- User needs to cancel urgently
- Falls in "6-24 hours" bracket = 25% refund
- Original amount: ₹600
- Refund: ₹150
- **User gets ₹150 back in 5-7 business days**

### Example 3: Early Cancellation

**User Scenario:**
- User books tickets for movie in 4 days
- Decides to cancel 3 days before (72+ hours)
- Falls in "72+ hours" bracket = 100% refund
- Original amount: ₹600
- Refund: ₹600
- **User gets full refund!**

---

## Dashboard Navigation

### User Dashboard
```
Home Page (userpage)
├── My Bookings
│   ├── View all bookings
│   ├── Cancel button for each booking
│   └── View refund details
└── Movie Selection
    └── Book new tickets
```

### Admin Dashboard
```
Admin Panel (dashboard)
├── Movies
│   ├── Add Movie
│   └── Manage Movies
├── Discounts
│   ├── Add Discount
│   └── Manage Discounts
└── Bookings
    ├── All Bookings
    └── Refund Requests
```

---

## Troubleshooting

### Q: Discount code not working
**A:** Check if:
- Code is active (status = Active)
- Current date is within validity period
- Booking amount meets minimum order amount
- Usage limit hasn't been exceeded
- Code is typed correctly (case-insensitive)

### Q: Refund not showing in My Bookings
**A:** 
- Refresh the page
- Ensure booking status changed to "cancelled"
- Check admin panel for refund status

### Q: Email not received after cancellation
**A:**
- Check spam/promotional folder
- Verify email address in profile
- Ensure email credentials are correct in .env
- Check server logs for email sending errors

### Q: Discount amount seems wrong
**A:**
- For percentage: Check if max discount is applied
- For fixed: Ensure discount doesn't exceed total amount
- Verify min order amount requirement met

---

## Database Tables Reference

### Bookings Collection
Stores all ticket bookings with pricing and status

### Discounts Collection
Stores all active and inactive discount codes

### Cancellations Collection
Stores refund records with amounts and status

---

## API Testing (For Developers)

### Test Discount Application
```bash
curl -X POST http://localhost:3003/apply-discount \
  -H "Content-Type: application/json" \
  -d '{"discountCode":"SUMMER50","amount":500}'
```

### Test Available Discounts
```bash
curl http://localhost:3003/available-discounts
```

### Test Cancellation Details
```bash
curl http://localhost:3003/booking/[BOOKING_ID]/cancellation-details
```

---

## Performance Tips

1. **Add Database Indexes** on frequently searched fields:
   ```javascript
   // In your database setup
   Booking.collection.createIndex({ userId: 1, bookingDate: -1 });
   Discount.collection.createIndex({ code: 1 });
   Cancellation.collection.createIndex({ userId: 1 });
   ```

2. **Cache Popular Discounts** to reduce database queries

3. **Schedule Refund Processing** for batch updates

---

## Security Reminders

✅ Always validate discount codes server-side
✅ Check user authorization before allowing cancellations
✅ Don't expose internal calculations to frontend
✅ Keep email credentials secure in .env
✅ Implement rate limiting for cancellation requests
✅ Log all refund transactions for audit trail

---

## Next Steps

1. ✅ Create test discount codes
2. ✅ Book some test tickets
3. ✅ Test cancellation and refund
4. ✅ Monitor admin dashboard
5. ✅ Configure email notifications
6. ✅ Train admin users on new features

Happy booking! 🎬🎟️
