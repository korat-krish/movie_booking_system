const calculateRefundPercentage = (movieDate) => {
    const now = new Date();
    const date = movieDate ? new Date(movieDate) : null;

    if (!date || isNaN(date.getTime())) {
        return {
            refundPercentage: 0,
            hoursBeforeMovie: 0,
            minutesBeforeMovie: 0,
            mode: 'invalid',
            reason: 'Invalid movie date - No refund'
        };
    }

    const testMode = process.env.REFUND_TEST_MODE === 'true';
    const timeDiffMs = date - now;
    const hoursBeforeMovie = timeDiffMs / (1000 * 60 * 60);
    const minutesBeforeMovie = timeDiffMs / (1000 * 60);
    const threshold = testMode ? minutesBeforeMovie : hoursBeforeMovie;

    let refundPercentage = 0;

    if (testMode) {
        if (threshold >= 120) {
            refundPercentage = 100;
        } else if (threshold >= 90) {
            refundPercentage = 80;
        } else if (threshold >= 60) {
            refundPercentage = 50;
        } else if (threshold >= 2) {
            refundPercentage = 25;
        } else if (threshold > 0) {
            refundPercentage = 10;
        } else {
            refundPercentage = 0;
        }
    } else {
        if (threshold >= 72) {
            refundPercentage = 100;
        } else if (threshold >= 48) {
            refundPercentage = 80;
        } else if (threshold >= 24) {
            refundPercentage = 50;
        } else if (threshold >= 6) {
            refundPercentage = 25;
        } else if (threshold > 0) {
            refundPercentage = 10;
        } else {
            refundPercentage = 0;
        }
    }

    return {
        refundPercentage,
        hoursBeforeMovie: Math.round(hoursBeforeMovie * 100) / 100,
        minutesBeforeMovie: Math.round(minutesBeforeMovie * 100) / 100,
        mode: testMode ? 'test' : 'production',
        reason: getRefundReason(refundPercentage, threshold, testMode)
    };
};

const getRefundReason = (percentage, threshold, testMode) => {
    if (threshold < 0) {
        return 'Movie already started - No refund';
    }
    if (testMode) {
        if (percentage === 100) {
            return '120+ minutes before movie - Full refund (test mode)';
        }
        if (percentage === 80) {
            return '90-120 minutes before movie - 80% refund (test mode)';
        }
        if (percentage === 50) {
            return '60-90 minutes before movie - 50% refund (test mode)';
        }
        if (percentage === 25) {
            return '30-60 minutes before movie - 25% refund (test mode)';
        }
        if (percentage === 10) {
            return 'Less than 30 minutes before movie - 10% refund (test mode)';
        }
        return 'No refund';
    }
    if (percentage === 100) {
        return '72+ hours before movie - Full refund';
    }
    if (percentage === 80) {
        return '48-72 hours before movie - 80% refund';
    }
    if (percentage === 50) {
        return '24-48 hours before movie - 50% refund';
    }
    if (percentage === 25) {
        return '6-24 hours before movie - 25% refund';
    }
    if (percentage === 10) {
        return 'Less than 6 hours before movie - 10% refund';
    }
    return 'No refund';
};

const applyDiscount = (amount, discountCode, discount) => {
    if (!discount || !discount.isActive) {
        return { finalAmount: amount, discountAmount: 0 };
    }

    let discountAmount = 0;

    if (discount.discountType === 'percentage') {
        discountAmount = (amount * discount.discountValue) / 100;
        if (discount.maxDiscount) {
            discountAmount = Math.min(discountAmount, discount.maxDiscount);
        }
    } else if (discount.discountType === 'fixed') {
        discountAmount = discount.discountValue;
    }

    const finalAmount = Math.max(0, amount - discountAmount);
    return { finalAmount, discountAmount };
};

module.exports = {
    calculateRefundPercentage,
    getRefundReason,
    applyDiscount
};
