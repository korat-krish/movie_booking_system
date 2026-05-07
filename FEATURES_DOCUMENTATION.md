# Movie Booking System - New Features Documentation

## Overview
This document describes the two major features implemented in the Movie Booking System:
1. **Ticket Cancellation with Time-wise Refund**
2. **Discount Management System**

---

## Feature 1: Ticket Cancellation with Time-wise Refund

### Overview
Users can now cancel their booked tickets and receive refunds based on the time remaining before the movie starts.

### Refund Policy
The refund percentage is determined by how long before the movie is scheduled:

| Time Before Movie | Refund Percentage |
|------------------|------------------|
| 72+ hours        | 100% Full Refund |
| 48-72 hours      | 80% Refund       |
| 24-48 hours      | 50% Refund       |
| 6-24 hours       | 25% Refund       |
| Less than 6 hours| 10% Refund       |
| Movie Started    | 0% No Refund     |

### User Features

#### 1. View My Bookings
- **Route:** `/my-bookings`
- **Access:** User login required
- **Features:**
  - View all active and cancelled bookings
  - Display movie details, seats, and booking date
  - Show current booking status
  - Quick cancel button for confirmed bookings

#### 2. Cancel Ticket
- **Route:** `/cancel-booking/:bookingId` (POST)
- **Features:**
  - Calculate refund amount based on movie date
  - Display refund breakdown with reasoning
  - Send cancellation email to user
  - Update booking status to "cancelled"
  - Create cancellation record with refund details

#### 3. Cancel Confirmation Page
- **Route:** `/pages/cancellation-success.ejs`
- **Displays:**
  - Confirmation of cancellation
  - Original booking details
  - Refund percentage and amount
  - Refund timeline (5-7 business days)

### Admin Features

#### 1. View All Bookings
- **Route:** `/admin/bookings`
- **Features:**
  - Manage and track all user bookings
  - Filter by status (confirmed/cancelled)
  - View booking details

#### 2. Booking Details
- **Route:** `/admin/booking/:id`
- **Features:**
  - Complete booking information
  - User details
  - Associated cancellation details if applicable
  - Refund status

#### 3. Manage Refund Requests
- **Route:** `/admin/cancellations`
- **Features:**
  - View all cancellation requests
  - Update refund status (pending → processed → rejected)
  - Track refund timeline
  - Export refund data

### Database Models

#### Booking Model
```javascript
{
  userId: ObjectId,
  movieId: ObjectId,
  seats: String,
  totalAmount: Number,
  discountApplied: Number,
  finalAmount: Number,
  bookingDate: Date,
  status: 'confirmed' | 'cancelled',
  cancellationDate: Date,
  refundAmount: Number,
  refundStatus: 'pending' | 'processed' | 'rejected'
}
```

#### Cancellation Model
```javascript
{
  bookingId: ObjectId,
  userId: ObjectId,
  cancellationDate: Date,
  movieDate: Date,
  cancellationReason: String,
  hoursBeforeMovie: Number,
  refundPercentage: Number,
  originalAmount: Number,
  refundAmount: Number,
  refundStatus: 'pending' | 'processed' | 'rejected',
  processedDate: Date
}
```

### Email Notifications
Users receive email notifications for:
1. **Booking Confirmation** - When ticket is successfully booked
   - Booking details
   - Seats and amount
   - Cancellation policy info

2. **Cancellation Confirmation** - When ticket is cancelled
   - Original booking details
   - Refund percentage and amount
   - Refund processing timeline (5-7 business days)

---

## Feature 2: Discount Management System

### Overview
Admin can create and manage discount codes that users can apply during checkout to reduce ticket prices.

### Discount Types

#### 1. Percentage Discount
- Discount value: 0-100%
- Example: 50% off = Customer pays half the price
- Optional: Set maximum discount amount (cap)

#### 2. Fixed Amount Discount
- Discount value in rupees (₹)
- Example: ₹100 off = Customer saves fixed ₹100
- Applied directly to total amount

### Admin Features

#### 1. Create Discount Code
- **Route:** `/admin/add-discount`
- **Fields:**
  - Code (auto-converted to uppercase, unique)
  - Description
  - Discount Type (Percentage or Fixed)
  - Discount Value
  - Maximum Discount (for percentage discounts)
  - Minimum Order Amount (threshold)
  - Valid Till Date
  - Usage Limit (optional, unlimited if not set)

#### 2. Manage Discounts
- **Route:** `/admin/discounts`
- **Features:**
  - View all discount codes
  - Display active/inactive status
  - Show usage statistics
  - Edit existing discounts
  - Delete discount codes

#### 3. Edit Discount
- **Route:** `/admin/edit-discount/:id`
- **Features:**
  - Modify discount parameters
  - Update validity dates
  - Change usage limits
  - Toggle active/inactive status
  - Code is locked (cannot be changed)

### User Features

#### 1. View Available Discounts
- **Route:** `/available-discounts` (GET)
- **Returns JSON:**
  - List of active discount codes
  - Description and discount value
  - Validity period

#### 2. Apply Discount
- **Route:** `/apply-discount` (POST)
- **Features:**
  - Validate discount code
  - Check validity dates
  - Verify minimum order amount
  - Calculate final price with discount
  - Response includes discount amount and final total

#### 3. Use During Checkout
- **Integration:** Discount code can be applied during payment
- **Validation:**
  - Code must be active
  - Must not be expired
  - Must not exceed usage limit
  - Minimum order amount must be met
- **Result:** Discount is deducted from total, final amount charged

### Database Model

#### Discount Model
```javascript
{
  code: String (unique, uppercase),
  description: String,
  discountType: 'percentage' | 'fixed',
  discountValue: Number,
  maxDiscount: Number (optional, for percentage),
  minOrderAmount: Number,
  validFrom: Date,
  validTill: Date,
  usageLimit: Number (optional, null = unlimited),
  usedCount: Number,
  isActive: Boolean,
  createdBy: ObjectId,
  timestamps
}
```

### Email Notifications
- Discount information is included in booking confirmation email
- Shows discount code used and amount saved

---

## Implementation Files

### Models Created
1. **model/bookingmodel.js** - Stores all ticket bookings
2. **model/discountmodel.js** - Stores discount codes
3. **model/cancellationmodel.js** - Tracks cancellations and refunds

### Utilities Created
1. **utils/refund.js** - Refund calculation logic based on time
2. **utils/email.js** - Email sending (updated)

### Routes Updated
1. **route/userroute.js** - Added 8 new endpoints:
   - `/my-bookings` - View user bookings
   - `/apply-discount` - Apply discount code
   - `/available-discounts` - Get available discounts
   - `/cancel-booking/:id` - Cancel and refund
   - `/booking/:id/cancellation-details` - Get cancellation info
   - Updated `/payment-success` - Save bookings with discount

2. **route/adminroute.js** - Added 10 new endpoints:
   - `/discounts` - Manage discounts
   - `/add-discount` - Create discount
   - `/edit-discount/:id` - Edit discount
   - `/update-discount/:id` - Update discount
   - `/delete-discount/:id` - Delete discount
   - `/bookings` - View all bookings
   - `/booking/:id` - View booking details
   - `/cancellations` - Manage refund requests
   - `/update-refund-status/:id` - Update refund status

### Views Created
**User Views:**
1. **pages/my-bookings.ejs** - Display user bookings
2. **pages/cancellation-success.ejs** - Cancellation confirmation

**Admin Views:**
1. **admin/add-discount.ejs** - Create discount form
2. **admin/manage-discounts.ejs** - List all discounts
3. **admin/edit-discount.ejs** - Edit discount form
4. **admin/manage-bookings.ejs** - List all bookings
5. **admin/booking-details.ejs** - View booking with cancellation info
6. **admin/manage-cancellations.ejs** - Manage refund requests

### Views Updated
1. **pages/userpage.ejs** - Added "My Bookings" link
2. **admin/dashboard.ejs** - Added Discounts and Bookings sections

---

## Usage Examples

### Example 1: User Cancels a Ticket (24 hours before movie)
1. User navigates to "My Bookings"
2. Selects a confirmed booking
3. Clicks "Cancel Booking"
4. System calculates: 24 hours before = 50% refund
5. System creates cancellation record
6. User receives email with refund details
7. Refund status shows "Processed"

### Example 2: Admin Creates Discount (Diwali Sale)
1. Admin goes to Admin Panel → Discounts → Add Discount
2. Creates discount:
   - Code: DIWALI50
   - Type: Percentage
   - Value: 50%
   - Max Discount: ₹500
   - Min Order: ₹500
   - Valid Till: 2024-12-31
   - Usage Limit: 1000
3. Discount becomes active immediately
4. Users can now use code "DIWALI50" at checkout

### Example 3: User Applies Discount
1. User books tickets (amount: ₹600)
2. Clicks "Apply Discount"
3. Enters code: "DIWALI50"
4. System validates and calculates: 50% off = ₹300 discount (capped at ₹500)
5. Final amount: ₹300 (₹600 - ₹300)
6. Payment proceeds with final amount

---

## API Endpoints Summary

### User Endpoints
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/my-bookings` | View user bookings |
| POST | `/apply-discount` | Apply discount code |
| GET | `/available-discounts` | Get active discounts |
| POST | `/cancel-booking/:id` | Cancel ticket |
| GET | `/booking/:id/cancellation-details` | Get refund details |
| POST | `/payment-success` | Complete booking (updated) |

### Admin Endpoints
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/admin/discounts` | List all discounts |
| GET | `/admin/add-discount` | Add discount form |
| POST | `/admin/add-discount` | Create discount |
| GET | `/admin/edit-discount/:id` | Edit discount form |
| POST | `/admin/update-discount/:id` | Update discount |
| POST | `/admin/delete-discount/:id` | Delete discount |
| GET | `/admin/bookings` | List all bookings |
| GET | `/admin/booking/:id` | View booking details |
| GET | `/admin/cancellations` | Manage refunds |
| POST | `/admin/update-refund-status/:id` | Update refund status |

---

## Configuration & Testing

### Environment Variables
Ensure these are set in .env file:
```
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
SESSION_SECRET=your-secret-key
NODE_ENV=development
PORT=3003
```

### Testing Cancellations
1. Book a ticket with a future movie date
2. Navigate to My Bookings
3. Click Cancel
4. Check email for cancellation notification
5. Admin can verify in Manage Cancellations

### Testing Discounts
1. Create a discount code as admin
2. Try booking a movie
3. Use discount code at payment
4. Verify final amount reflects discount
5. Check booking details for discount applied

---

## Security Considerations

1. **Discount Code Validation:**
   - Check validity dates on every use
   - Verify usage limits
   - Validate minimum order amount

2. **Refund Processing:**
   - Only authorized admins can approve refunds
   - Refund audit trail maintained
   - Email notifications for transparency

3. **Booking Authorization:**
   - Users can only cancel their own bookings
   - Movies must exist before booking
   - Session validation required

---

## Future Enhancements

1. **SMS Notifications** - Send SMS for bookings and cancellations
2. **Referral Discounts** - Generate discount codes for referrals
3. **Seasonal Offers** - Auto-apply discounts based on events
4. **Analytics Dashboard** - Track booking and refund trends
5. **Multi-currency Support** - Support different currencies
6. **Group Discounts** - Special rates for bulk bookings

---

## Troubleshooting

### Issue: Discount not applying
- Check if discount code is active
- Verify current date is within validity period
- Ensure minimum order amount is met
- Check usage limit hasn't been exceeded

### Issue: Refund email not sent
- Verify email credentials in .env
- Check user email address is correct
- Review email logs in console
- Verify email service is not blocked

### Issue: Cancellation shows wrong refund
- Verify movie date is set correctly
- Check system time is accurate
- Ensure booking is in "confirmed" status
- Verify cancellation logic in utils/refund.js

---

## Support
For issues or questions, contact the development team or create an issue in the repository.
