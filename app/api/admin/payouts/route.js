import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import Order from '../../../../lib/db/models/Order';
import User from '../../../../lib/db/models/User';

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) {
      return NextResponse.json(
        { error: 'Administrator access required.' },
        { status: user ? 403 : 401 },
      );
    }

    const [activityByCurrency, activeSellerCount] = await Promise.all([
      Order.aggregate([
        { $match: { sellerId: { $ne: null } } },
        {
          $group: {
            _id: {
              sellerId: '$sellerId',
              currency: { $toUpper: { $ifNull: ['$currency', 'USD'] } },
            },
            paidSales: {
              $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0] },
            },
            paidOrders: {
              $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] },
            },
            pendingCheckout: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] },
            },
            pendingOrders: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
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
      User.countDocuments({ role: 'seller', isActive: true }),
    ]);

    const sellersById = new Map();
    for (const activity of activityByCurrency) {
      const seller = sellersById.get(activity.sellerId) || {
        sellerId: activity.sellerId,
        sellerName: activity.sellerName,
        email: activity.email,
        isActive: activity.isActive,
        paidSalesByCurrency: [],
        pendingCheckoutByCurrency: [],
        paidOrders: 0,
        pendingOrders: 0,
      };
      seller.paidSalesByCurrency.push({ currency: activity.currency, amount: activity.paidSales });
      seller.pendingCheckoutByCurrency.push({ currency: activity.currency, amount: activity.pendingCheckout });
      seller.paidOrders += activity.paidOrders;
      seller.pendingOrders += activity.pendingOrders;
      sellersById.set(activity.sellerId, seller);
    }
    const sellerActivity = Array.from(sellersById.values());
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
      sellersWithPaidSales: sellerActivity.filter((seller) => seller.paidOrders > 0).length,
    };

    return NextResponse.json({ data: { summary: { ...summary, activeSellerCount }, sellers: sellerActivity } });
  } catch (error) {
    console.error('Admin payout overview failed:', error);
    return NextResponse.json({ error: 'Unable to load seller payment activity.' }, { status: 500 });
  }
}
