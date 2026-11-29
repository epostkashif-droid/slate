// Payment-app, bank-app and email notifications (the source for UPI spends banks stop texting about)
const P = require('../app/src/main/assets/parser.js');
const GPAY = 'com.google.android.apps.nbu.paisa.user', PHONEPE = 'com.phonepe.app', PAYTM = 'net.one97.paytm', BHIM = 'in.org.npci.upiapp', GMAIL = 'com.google.android.gm';
const C = [
  [GPAY, '₹40 paid to Murugan Tea Stall', 'Paid using HDFC Bank •••• 1234', { kind: 'txn', dir: 'debit', amount: 40, merchant: 'Murugan Tea Stall', category: 'Food & Dining', bank: 'HDFC', last4: '1234', src: 'GPay' }],
  [GPAY, 'Payment to ZOMATO', 'You paid ₹250.00 to Zomato', { kind: 'txn', dir: 'debit', amount: 250, merchant: 'Zomato', acctType: 'unknown' }],
  [GPAY, 'Rahul Kumar sent you ₹500', 'Tap to view', { kind: 'txn', dir: 'credit', amount: 500, merchant: 'Rahul Kumar' }],
  [GPAY, 'Rahul Kumar requested ₹500', 'Pay now', { kind: 'ignore' }],
  [PHONEPE, 'Paid ₹120 to Ola', 'Payment successful from HDFC Bank-1234', { kind: 'txn', dir: 'debit', amount: 120, merchant: 'Ola', category: 'Transport', last4: '1234' }],
  [PHONEPE, 'Received ₹2,000 from Priya S', 'Credited to SBI - 9876', { kind: 'txn', dir: 'credit', amount: 2000, merchant: 'Priya S' }],
  [PHONEPE, 'Cashback of up to ₹100 waiting', 'Scratch now', { kind: 'ignore' }],
  [PAYTM, '₹85 paid successfully to Aavin Milk Booth', 'From Paytm UPI Lite', { kind: 'txn', dir: 'debit', amount: 85, merchant: 'Aavin Milk Booth', category: 'Groceries' }],
  [PAYTM, 'Payment failed', '₹85 to Aavin could not be completed', { kind: 'ignore' }],
  [BHIM, 'Transaction successful', 'Payment of ₹60 to SRI BALAJI STORES was successful', { kind: 'txn', dir: 'debit', amount: 60, merchant: 'Sri Balaji Stores' }],
  [GMAIL, 'HDFC Bank InstaAlerts', '❗ You have done a UPI txn. Check details!\nDear Customer, Rs.250.00 has been debited from account **1234 to VPA zomato.payu@hdfcbank ZOMATO LIMITED on 12-11-26. Your UPI transaction reference number is 431234567890.',
    { kind: 'txn', dir: 'debit', amount: 250, merchant: 'Zomato', bank: 'HDFC', last4: '1234', src: 'Email' }],
  [GMAIL, 'HDFC Bank InstaAlerts', 'Account update for your HDFC Bank A/c\nDear Customer, Rs.1500.00 is successfully credited to your account **1234 by VPA priya@okaxis PRIYA S on 12-11-26.', { kind: 'txn', dir: 'credit', amount: 1500, merchant: 'Priya S' }],
  [GMAIL, 'Swiggy', 'Your order is on the way. Rs 300 paid', { kind: 'ignore' }],
  ['com.example.game', '₹40 paid to X', '', { kind: 'ignore' }]
];
let fail = 0;
C.forEach((c, i) => {
  const r = P.parseNotif({ id: i, pkg: c[0], t: c[1], b: c[2], d: Date.now() }, {}), x = c[3], e = [];
  if (r.kind !== x.kind) e.push('kind ' + r.kind + ' != ' + x.kind);
  else if (r.kind === 'txn') Object.keys(x).forEach(k => { if (k !== 'kind' && r.txn[k] !== x[k]) e.push(k + ': ' + JSON.stringify(r.txn[k]) + ' != ' + JSON.stringify(x[k])); });
  if (e.length) { fail++; console.log('FAIL notif #' + i + ' [' + c[1] + ']\n   ' + e.join('\n   ')); }
});
console.log(`${C.length - fail}/${C.length} notification cases passed`);
process.exit(fail ? 1 : 0);
