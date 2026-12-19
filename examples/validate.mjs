import { PayRail } from '../src/index.js';

const payrail = new PayRail();

// An IFSC with an amount: the recommendation becomes amount-aware, because
// RTGS has a floor and IMPS has a ceiling.
const verdict = await payrail.validate({
  ifsc: 'HDFC0000001',
  currency: 'INR',
  amount_minor: 250000,
});

console.log(verdict.institution?.name, '—', verdict.institution?.branch);
console.log('valid:', verdict.valid, '| recommended rail:', verdict.recommended_rail);
console.log('data as of', verdict.data_as_of, `(${verdict.data_age_days} days old)`);
for (const [rail, flag] of Object.entries(verdict.supported_rails)) {
  console.log(` ${rail}: ${flag.supported} (basis: ${flag.basis})`);
}
