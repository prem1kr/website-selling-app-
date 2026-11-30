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

    const [sellerActivity, activeSellerCount] = await Promise.all([
      Order.aggregate([
        { $match: { sellerId: { $ne: null } } },
        {
          $group: {
            _id: '$sellerId',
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
            localField: '_id',
            foreignField: '_id',
            as: 'seller',
          },
        },
        { $unwind: '$seller' },
        { $match: { 'seller.role': 'seller' } },
        {
          $project: {
            sellerId: { $toString: '$_id' },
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
        { $sort: { paidSales: -1, sellerName: 1 } },
      ]),
      User.countDocuments({ role: 'seller', isActive: true }),
    ]);

    const summary = sellerActivity.reduce((total, seller) => ({
      paidSales: total.paidSales + seller.paidSales,
      paidOrders: total.paidOrders + seller.paidOrders,
      pendingCheckout: total.pendingCheckout + seller.pendingCheckout,
      pendingOrders: total.pendingOrders + seller.pendingOrders,
      sellersWithPaidSales: total.sellersWithPaidSales + (seller.paidOrders > 0 ? 1 : 0),
    }), {
      paidSales: 0,
      paidOrders: 0,
      pendingCheckout: 0,
      pendingOrders: 0,
      sellersWithPaidSales: 0,
    });

    return NextResponse.json({ data: { summary: { ...summary, activeSellerCount }, sellers: sellerActivity } });
  } catch (error) {
    console.error('Admin payout overview failed:', error);
    return NextResponse.json({ error: 'Unable to load seller payment activity.' }, { status: 500 });
  }
}
