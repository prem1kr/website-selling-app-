export function hasVerifiedPayoutAccount(user) {
  return Boolean(
    user?.razorpayLinkedAccountId
    && user.razorpayLinkedAccountStatus === 'activated'
    && (
      user.razorpayLinkedAccountApprovalStatus === 'approved'
      || !user.razorpayLinkedAccountApprovalStatus
    ),
  );
}

export function calculateCommission(amount, commissionRate) {
  const grossPaise = Math.round(amount * 100);
  const commissionPaise = Math.round(grossPaise * commissionRate / 100);
  return {
    commissionAmount: commissionPaise / 100,
    sellerShareBeforeFees: (grossPaise - commissionPaise) / 100,
  };
}

export function calculateTransferAmountPaise(grossAmount, commissionAmount, feePaise, taxPaise) {
  if (
    !Number.isFinite(grossAmount)
    || grossAmount <= 0
    || !Number.isFinite(commissionAmount)
    || commissionAmount < 0
    || !Number.isSafeInteger(feePaise)
    || feePaise < 0
    || !Number.isSafeInteger(taxPaise)
    || taxPaise < 0
  ) {
    throw new Error('Valid gross amount, commission, settled fee and settled tax are required.');
  }
  return Math.round(grossAmount * 100)
    - Math.round(commissionAmount * 100)
    - feePaise
    - taxPaise;
}

export function getPayoutAvailabilityDate(paidAt, schedule) {
  const availableAt = new Date(paidAt);
  if (schedule === 'Weekly') availableAt.setUTCDate(availableAt.getUTCDate() + 7);
  else if (schedule === 'Every 2 weeks') availableAt.setUTCDate(availableAt.getUTCDate() + 14);
  else if (schedule === 'Monthly') {
    const day = availableAt.getUTCDate();
    availableAt.setUTCDate(1);
    availableAt.setUTCMonth(availableAt.getUTCMonth() + 1);
    const lastDay = new Date(Date.UTC(
      availableAt.getUTCFullYear(),
      availableAt.getUTCMonth() + 1,
      0,
    )).getUTCDate();
    availableAt.setUTCDate(Math.min(day, lastDay));
  }
  else throw new Error('Unsupported payout schedule.');
  return availableAt;
}
