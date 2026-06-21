// Plan rules in one place.
module.exports = {
  FREE: {
    mocksPerDay: 3,     // free users: 3 mock tests per calendar day
    // statistics: unlimited for everyone; free tier shows ads
  },
  // Premium subscription options shown on the Premium screen.
  PLANS: [
    { id: 'monthly',     label: 'Monthly',  amount: 99,  period: 'month',    months: 1 },
    { id: 'half_yearly', label: '6 months', amount: 349, period: '6 months', months: 6,  badge: 'Save 41%' },
    { id: 'yearly',      label: 'Yearly',   amount: 549, period: 'year',     months: 12, badge: 'Best value' },
  ],
  PREMIUM_FEATURES: [
    'Ad-free experience',
    'Unlimited mock tests',
    'Unlimited statistics & history',
    'Previous-year papers & rank predictor',
    'Detailed answer keys & explanations',
  ],
};
