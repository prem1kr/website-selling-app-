import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import Order from '../../../../lib/db/models/Order';
import Payout from '../../../../lib/db/models/Payout';
import User from '../../../../lib/db/models/User';
import { razorpayRequest } from '../../../../lib/razorpay';

async function requireAdministrator(request) {
  const user = await getCurrentUser(request);
  return hasRole(user, ['admin'])
    ? { user }
    : { response: NextResponse.json(
      { error: 'Administrator access required.' },
      { status: user ? 403 : 401 },
    ) };
}

export async function GET(request) {
  try {
    await connectToDatabase();
    const auth = await requireAdministrator(request);
    if (auth.response) return auth.response;

    const [activityByCurrency, sellerUsers, activeSellerCount, payoutRecords] = await Promise.all([
      Order.aggregate([
        { $match: { sellerId: { $ne: null } } },
        {
          $group: {
            _id: {
              sellerId: '$sellerId',
              currency: { $toUpper: { $ifNull: ['$currency', 'USD'] } },
            },
            paidSales: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0] } },
            paidOrders: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] } },
            pendingCheckout: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] } },
            pendingOrders: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
          },
        },
        {
          $lookup: {
            from: User.collection.name,
            localField: '_id.sellerId',
            foreignField: '_id',
            as: 'seller',
          },
        },
        { $unwind: '$seller' },
        { $match: { 'seller.role': 'seller' } },
        {
          $project: {
            sellerId: { $toString: '$_id.sellerId' },
            currency: '$_id.currency',
            sellerName: {
              $cond: [
                { $eq: [{ $ifNull: ['$seller.displayName', ''] }, ''] },
                '$seller.name',
                '$seller.displayName',
              ],
            },
            email: '$seller.email',
            isActive: '$seller.isActive',
            paidSales: 1,
            paidOrders: 1,
            pendingCheckout: 1,
            pendingOrders: 1,
          },
        },
        { $sort: { sellerName: 1, currency: 1 } },
      ]),
      User.find({ role: 'seller' })
        .sort({ displayName: 1, name: 1 })
        .select('name displayName email isActive razorpayLinkedAccountId razorpayLinkedAccountStatus razorpayLinkedAccountApprovalStatus')
        .lean(),
      User.countDocuments({ role: 'seller', isActive: true }),
      Payout.find({})
        .sort({ requestedAt: -1 })
        .limit(200)
        .populate('sellerId', 'name displayName email')
        .lean(),
    ]);

    const sellersById = new Map(sellerUsers.map((seller) => {
      const sellerId = String(seller._id);
      return [sellerId, {
        sellerId,
        sellerName: seller.displayName || seller.name,
        email: seller.email,
        isActive: seller.isActive,
        linkedAccountStatus: seller.razorpayLinkedAccountStatus || '',
        linkedAccountApprovalStatus: seller.razorpayLinkedAccountApprovalStatus || 'approved',
        linkedAccountMasked: seller.razorpayLinkedAccountId
          ? `...${seller.razorpayLinkedAccountId.slice(-4)}`
          : '',
        paidSalesByCurrency: [],
        pendingCheckoutByCurrency: [],
        paidOrders: 0,
        pendingOrders: 0,
      }];
    }));

    for (const activity of activityByCurrency) {
      const seller = sellersById.get(activity.sellerId);
      if (!seller) continue;
      seller.paidSalesByCurrency.push({ currency: activity.currency, amount: activity.paidSales });
      seller.pendingCheckoutByCurrency.push({ currency: activity.currency, amount: activity.pendingCheckout });
      seller.paidOrders += activity.paidOrders;
      seller.pendingOrders += activity.pendingOrders;
    }

    const sellers = Array.from(sellersById.values());
    const paidSalesByCurrency = activityByCurrency.map((activity) => ({
      currency: activity.currency,
      amount: activity.paidSales,
    }));
    const pendingCheckoutByCurrency = activityByCurrency.map((activity) => ({
      currency: activity.currency,
      amount: activity.pendingCheckout,
    }));
    const summary = {
      paidSalesByCurrency,
      pendingCheckoutByCurrency,
      paidOrders: activityByCurrency.reduce((total, seller) => total + seller.paidOrders, 0),
      pendingOrders: activityByCurrency.reduce((total, seller) => total + seller.pendingOrders, 0),
      sellersWithPaidSales: sellers.filter((seller) => seller.paidOrders > 0).length,
      activeSellerCount,
    };

    return NextResponse.json({
      data: {
        summary,
        sellers,
        payouts: payoutRecords.map((payout) => ({
          id: String(payout._id),
          sellerName: payout.sellerId?.displayName || payout.sellerId?.name || 'Seller',
          email: payout.sellerId?.email || '',
          productTitle: payout.productTitle,
          grossAmount: payout.grossAmount,
          commissionRate: payout.commissionRate,
          commissionAmount: payout.commissionAmount,
          estimatedAmount: payout.estimatedAmount,
          amount: payout.amount,
          feeAmount: payout.feeAmount,
          taxAmount: payout.taxAmount,
          currency: payout.currency,
          status: payout.status,
          error: payout.error,
          requestedAt: payout.requestedAt,
          processedAt: payout.processedAt,
          transferId: payout.razorpayTransferId,
        })),
      },
    });
  } catch (error) {
    console.error('Admin payout overview failed:', error);
    return NextResponse.json({ error: 'Unable to load seller payouts.' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await connectToDatabase();
    const auth = await requireAdministrator(request);
    if (auth.response) return auth.response;

    const { sellerId } = await request.json();
    if (!mongoose.Types.ObjectId.isValid(sellerId)) {
      return NextResponse.json({ error: 'Select a valid seller account to verify.' }, { status: 400 });
    }

    const seller = await User.findOne({ _id: sellerId, role: 'seller' });
    if (!seller) return NextResponse.json({ error: 'Seller account not found.' }, { status: 404 });
    if (!seller.razorpayLinkedAccountId || seller.razorpayLinkedAccountApprovalStatus !== 'pending') {
      return NextResponse.json({ error: 'This seller has no payout account awaiting verification.' }, { status: 409 });
    }

    const account = await razorpayRequest(`v2/accounts/${seller.razorpayLinkedAccountId}`);
    if (account.type !== 'route') {
      return NextResponse.json({ error: 'The Razorpay account is not a Route linked account.' }, { status: 400 });
    }
    if (account.id !== seller.razorpayLinkedAccountId) {
      return NextResponse.json({ error: 'Razorpay returned a different linked-account ID.' }, { status: 400 });
    }
    if (String(account.email || '').trim().toLowerCase() !== seller.email.toLowerCase()) {
      return NextResponse.json({ error: 'The linked account email must match the seller’s marketplace email.' }, { status: 400 });
    }
    if (account.status !== 'activated') {
      return NextResponse.json({ error: 'The Razorpay Route account must be activated before it can be approved.' }, { status: 409 });
    }

    const updatedSeller = await User.findOneAndUpdate(
      {
        _id: seller._id,
        razorpayLinkedAccountId: seller.razorpayLinkedAccountId,
        razorpayLinkedAccountApprovalStatus: 'pending',
      },
      {
        $set: {
          razorpayLinkedAccountStatus: account.status,
          razorpayLinkedAccountApprovalStatus: 'approved',
        },
      },
      { new: true },
    );
    if (!updatedSeller) {
      return NextResponse.json({ error: 'The seller’s payout account changed during verification. Reload and verify the latest account.' }, { status: 409 });
    }
    return NextResponse.json({
      data: {
        sellerId: String(updatedSeller._id),
        linkedAccountStatus: updatedSeller.razorpayLinkedAccountStatus,
        linkedAccountApprovalStatus: updatedSeller.razorpayLinkedAccountApprovalStatus,
        linkedAccountMasked: `...${account.id.slice(-4)}`,
      },
    });
  } catch (error) {
    console.error('Razorpay linked-account association failed:', error);
    const status = error.statusCode === 404 ? 404 : error.statusCode && error.statusCode < 500 ? 400 : 502;
    return NextResponse.json({ error: error.message || 'Unable to verify this Razorpay linked account.' }, { status });
  }
}
